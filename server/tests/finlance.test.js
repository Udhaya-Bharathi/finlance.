const test = require('node:test');
const assert = require('node:assert/strict');
const { buildTransactionGraph, detectCycle, detectPassThrough, detectSharedDeviceOrIp } = require('../graph');
const { IsolationForest, extractFeatureVector } = require('../ml/isolationForest');
const { routeDecision } = require('../fraud');

test('graph: detects circular laundering loop', () => {
    const txs = [
        { txId: 'T1', fromAccount: 'A', toAccount: 'B', amount: 10000 },
        { txId: 'T2', fromAccount: 'B', toAccount: 'C', amount: 9800 },
        { txId: 'T3', fromAccount: 'C', toAccount: 'A', amount: 9500 },
    ];
    const graph = buildTransactionGraph(txs);
    const cycle = detectCycle(txs[0], graph);
    assert.ok(Array.isArray(cycle));
    assert.equal(cycle[0], 'A');
    assert.equal(cycle[cycle.length - 1], 'A');
});

test('graph: detects rapid pass-through chain and shared device ring', () => {
    const now = Date.now();
    const txs = [
        { txId: 'T1', fromAccount: 'ACC-1', toAccount: 'MULE-1', amount: 45000, deviceId: 'DEV-9', timestamp: new Date(now - 5 * 60000).toISOString() },
        { txId: 'T2', fromAccount: 'MULE-1', toAccount: 'MERCH-1', amount: 43000, deviceId: 'DEV-9', timestamp: new Date(now).toISOString() },
    ];
    const graph = buildTransactionGraph(txs);
    const pt = detectPassThrough(txs[1], graph);
    assert.ok(pt);
    assert.equal(pt.upstreamAccount, 'ACC-1');

    const shared = detectSharedDeviceOrIp(txs[1], graph);
    assert.ok(shared.includes('ACC-1'));
});

test('ml: IsolationForest scores normal vs outlier transactions', () => {
    const forest = new IsolationForest({ numTrees: 24, sampleSize: 16 });
    const normal = Array.from({ length: 20 }, (_, i) =>
        extractFeatureVector({ amount: 1000 + i * 50, timestamp: '2026-12-04T14:00:00Z', deviceId: 'D1' }, { avgAmount: 1500, knownDevices: ['D1'] }, 1, 1)
    );
    forest.fit(normal);
    const normalScore = forest.score(normal[10]);
    const outlierScore = forest.score(extractFeatureVector({ amount: 250000, timestamp: '2026-12-04T03:00:00Z', deviceId: 'D-NEW' }, { avgAmount: 1500, knownDevices: ['D1'] }, 8, 6));
    assert.ok(outlierScore >= normalScore);
});

test('fraud: contiguous routing covers 95-100, 90-94, and <90', () => {
    assert.equal(routeDecision(98, 1.0), 'EXPRESS_APPROVAL');
    assert.equal(routeDecision(92, 1.0), 'STANDARD_CLEARED');
    assert.equal(routeDecision(97, 2.0), 'STANDARD_CLEARED');
    assert.equal(routeDecision(85, 1.0), 'INVESTIGATOR_QUEUE');
});
