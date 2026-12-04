/**
 * fraud.js - FinLance Fraud Intelligence Engine
 * Combines 7 behavioral & graph signals + Pure-JS Isolation Forest + adaptive trustOffset.
 */

const { CHANNEL_BASELINES } = require('./config/baselines');
const {
    buildTransactionGraph,
    detectCycle,
    detectPassThrough,
    detectSharedDeviceOrIp,
    detectFakeMerchantFanIn,
} = require('./graph');
const { IsolationForest, extractFeatureVector } = require('./ml/isolationForest');

function routeDecision(score, billingRatio) {
    if (score >= 95 && (billingRatio === null || billingRatio <= 1.5)) return 'EXPRESS_APPROVAL';
    if (score >= 90) return 'STANDARD_CLEARED';
    return 'INVESTIGATOR_QUEUE';
}

async function computeRiskScore(tx, db, preloaded = null) {
    const flags = [];
    let deduction = 0;

    const allTransactions = preloaded?.allRecords
        || await db.collection('transactions').find({}).limit(5000).toArray();
    const graph = preloaded?.graph || buildTransactionGraph(allTransactions);

    const profile = preloaded?.profileMap?.get(tx.fromAccount)
        || (tx.fromAccount ? await db.collection('account_profiles').findOne({ accountId: tx.fromAccount }) : null);

    // Signal 1: Account Takeover (ATO) - unseen device/IP + odd hour or amount spike
    const isNewDevice = profile?.knownDevices?.length && tx.deviceId && !profile.knownDevices.includes(tx.deviceId);
    const isNewIp = profile?.knownIps?.length && tx.ipAddress && !profile.knownIps.includes(tx.ipAddress);
    const ts = new Date(tx.timestamp || tx.createdAt || Date.now());
    const hour = Number.isNaN(ts.getTime()) ? 12 : ts.getHours();
    const oddHour = hour >= 0 && hour <= 5;
    if ((isNewDevice || isNewIp) && (oddHour || (profile?.avgAmount && parseFloat(tx.amount) > profile.avgAmount * 2))) {
        flags.push({
            type: 'ACCOUNT_TAKEOVER',
            severity: 'critical',
            message: `Unrecognized ${isNewDevice ? 'device' : 'IP'} (${tx.deviceId || tx.ipAddress}) used for ${tx.fromAccount} during anomalous activity.`,
        });
        deduction += 30;
    }

    // Signal 2: Behavioral & Channel Amount Anomaly
    const amount = parseFloat(tx.amount) || 0;
    const channelAvg = CHANNEL_BASELINES[tx.channel]?.avg || 5000;
    const baselineAvg = profile?.avgAmount || channelAvg;
    const billingRatio = baselineAvg > 0 && amount > 0 ? Number((amount / baselineAvg).toFixed(2)) : null;

    if (billingRatio !== null && billingRatio >= 3.0) {
        flags.push({
            type: 'AMOUNT_ANOMALY_CRITICAL',
            severity: 'critical',
            message: `Amount Rs. ${amount.toLocaleString('en-IN')} is ${billingRatio}x the expected baseline (Rs. ${Math.round(baselineAvg).toLocaleString('en-IN')}).`,
        });
        deduction += 25;
    } else if (billingRatio !== null && billingRatio >= 1.8) {
        flags.push({
            type: 'AMOUNT_ANOMALY_MODERATE',
            severity: 'medium',
            message: `Amount Rs. ${amount.toLocaleString('en-IN')} is ${billingRatio}x the typical ${tx.channel || 'channel'} baseline.`,
        });
        deduction += 10;
    }

    // Signal 3: Velocity / Smurfing (burst in last 1 hour)
    const txTime = ts.getTime();
    const oneHourAgo = txTime - 60 * 60 * 1000;
    const senderEdges = graph.outEdges.get(tx.fromAccount) || [];
    const recentOut = senderEdges.filter(e => {
        const t = new Date(e.timestamp || e.createdAt || 0).getTime();
        return t >= oneHourAgo && t <= txTime;
    });
    if (recentOut.length >= 4) {
        flags.push({
            type: 'VELOCITY_SMURFING',
            severity: 'high',
            message: `${recentOut.length} outgoing transactions from ${tx.fromAccount} within 1 hour. Possible structuring/smurfing.`,
        });
        deduction += 20;
    }

    // Signal 4: Shared Device / IP Ring
    const linkedAccounts = detectSharedDeviceOrIp(tx, graph);
    if (linkedAccounts.length >= 1) {
        flags.push({
            type: 'SHARED_DEVICE_RING',
            severity: 'high',
            message: `Device or IP shared across ${linkedAccounts.length + 1} accounts: ${[tx.fromAccount, ...linkedAccounts].slice(0, 4).join(', ')}.`,
        });
        deduction += 25;
    }

    // Signal 5: Rapid Pass-Through Chain (A -> B -> C)
    const passThrough = detectPassThrough(tx, graph);
    if (passThrough) {
        flags.push({
            type: 'PASS_THROUGH_CHAIN',
            severity: 'critical',
            message: `Funds received from ${passThrough.upstreamAccount} (${passThrough.upstreamTxId}) forwarded within ${passThrough.minutesApart} min.`,
        });
        deduction += 35;
    }

    // Signal 6: Circular Laundering Loop (A -> B -> ... -> A)
    const cycle = detectCycle(tx, graph);
    if (cycle) {
        flags.push({
            type: 'CIRCULAR_LAUNDERING_LOOP',
            severity: 'critical',
            message: `Circular transfer loop detected: ${cycle.join(' -> ')}.`,
        });
        deduction += 40;
    }

    // Signal 7: Fake Merchant Fan-In
    const fanInSenders = detectFakeMerchantFanIn(tx, graph);
    if (fanInSenders.length >= 3 && (tx.merchantCategory === 'High-Risk' || tx.channel === 'MERCHANT' || linkedAccounts.length > 0)) {
        flags.push({
            type: 'FAKE_MERCHANT_FAN_IN',
            severity: 'high',
            message: `Destination ${tx.toAccount} received coordinated payouts from ${fanInSenders.length} distinct accounts within 1 hour.`,
        });
        deduction += 25;
    }

    // Pure-JS Isolation Forest ML Anomaly Score
    let mlScore = 0;
    let forest = preloaded?.forest;
    if (!forest && allTransactions.length >= 6) {
        forest = new IsolationForest({ numTrees: 24, sampleSize: 32 });
        const vectors = allTransactions.slice(0, 200).map(r =>
            extractFeatureVector(r, preloaded?.profileMap?.get(r.fromAccount), 1, (graph.outEdges.get(r.fromAccount) || []).length)
        );
        forest.fit(vectors);
    }
    if (forest) {
        const point = extractFeatureVector(tx, profile, Math.max(1, recentOut.length), senderEdges.length);
        mlScore = forest.score(point);
        if (mlScore >= 0.72) {
            flags.push({
                type: 'ML_ISOLATION_ANOMALY',
                severity: 'medium',
                message: `Isolation Forest anomaly score ${mlScore} indicates outlier behavior across amount, timing, and graph degree.`,
            });
            deduction += 10;
        }
    }

    const trustOffset = profile?.trustOffset || 0;
    const score = Math.max(0, Math.min(100, 100 - deduction + trustOffset));
    const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : 'D';
    const route = routeDecision(score, billingRatio);

    return { score, grade, route, mlScore, billingRatio, flags };
}

module.exports = { computeRiskScore, routeDecision };
