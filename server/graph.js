/**
 * graph.js - FinLance Connected Transaction Graph Engine
 * Uses Map-indexed adjacency lists for O(1) entity lookups and BFS/DFS chain/cycle detection.
 */

function buildTransactionGraph(transactions = []) {
    const outEdges = new Map();
    const inEdges = new Map();
    const byDevice = new Map();
    const byIp = new Map();

    for (const tx of transactions) {
        if (tx.fromAccount) {
            if (!outEdges.has(tx.fromAccount)) outEdges.set(tx.fromAccount, []);
            outEdges.get(tx.fromAccount).push(tx);
        }
        if (tx.toAccount) {
            if (!inEdges.has(tx.toAccount)) inEdges.set(tx.toAccount, []);
            inEdges.get(tx.toAccount).push(tx);
        }
        if (tx.deviceId) {
            if (!byDevice.has(tx.deviceId)) byDevice.set(tx.deviceId, new Set());
            if (tx.fromAccount) byDevice.get(tx.deviceId).add(tx.fromAccount);
        }
        if (tx.ipAddress) {
            if (!byIp.has(tx.ipAddress)) byIp.set(tx.ipAddress, new Set());
            if (tx.fromAccount) byIp.get(tx.ipAddress).add(tx.fromAccount);
        }
    }

    return { outEdges, inEdges, byDevice, byIp };
}

function detectCycle(tx, graph, maxDepth = 4) {
    if (!tx.fromAccount || !tx.toAccount) return null;
    const target = tx.fromAccount;
    const queue = [{ node: tx.toAccount, path: [tx.fromAccount, tx.toAccount] }];
    const visited = new Set([tx.toAccount]);

    while (queue.length > 0) {
        const { node, path } = queue.shift();
        if (path.length > maxDepth + 1) continue;

        const neighbors = graph.outEdges.get(node) || [];
        for (const edge of neighbors) {
            if (edge.toAccount === target && path.length >= 2) {
                return [...path, target];
            }
            if (edge.toAccount && !visited.has(edge.toAccount)) {
                visited.add(edge.toAccount);
                queue.push({ node: edge.toAccount, path: [...path, edge.toAccount] });
            }
        }
    }
    return null;
}

function detectPassThrough(tx, graph, windowMs = 30 * 60 * 1000) {
    if (!tx.fromAccount || !tx.amount) return null;
    const txTime = new Date(tx.timestamp || tx.createdAt || Date.now()).getTime();
    const amount = parseFloat(tx.amount) || 0;
    if (amount <= 0) return null;

    const incoming = graph.inEdges.get(tx.fromAccount) || [];
    for (const prev of incoming) {
        if (prev.txId === tx.txId) continue;
        const prevTime = new Date(prev.timestamp || prev.createdAt || 0).getTime();
        const prevAmt = parseFloat(prev.amount) || 0;
        if (txTime >= prevTime && txTime - prevTime <= windowMs && prevAmt > 0) {
            const ratio = amount / prevAmt;
            if (ratio >= 0.7 && ratio <= 1.05) {
                return {
                    upstreamAccount: prev.fromAccount,
                    upstreamTxId: prev.txId,
                    minutesApart: Math.round((txTime - prevTime) / 60000),
                };
            }
        }
    }
    return null;
}

function detectSharedDeviceOrIp(tx, graph) {
    const sharedDevices = tx.deviceId ? [...(graph.byDevice.get(tx.deviceId) || [])] : [];
    const sharedIps = tx.ipAddress ? [...(graph.byIp.get(tx.ipAddress) || [])] : [];
    const linkedAccounts = new Set([...sharedDevices, ...sharedIps]);
    if (tx.fromAccount) linkedAccounts.delete(tx.fromAccount);
    return [...linkedAccounts];
}

function detectFakeMerchantFanIn(tx, graph, windowMs = 60 * 60 * 1000) {
    if (!tx.toAccount) return [];
    const txTime = new Date(tx.timestamp || tx.createdAt || Date.now()).getTime();
    const incoming = graph.inEdges.get(tx.toAccount) || [];
    const recentSenders = new Set();

    for (const edge of incoming) {
        const edgeTime = new Date(edge.timestamp || edge.createdAt || 0).getTime();
        if (Math.abs(txTime - edgeTime) <= windowMs && edge.fromAccount) {
            recentSenders.add(edge.fromAccount);
        }
    }
    if (tx.fromAccount) recentSenders.add(tx.fromAccount);
    return [...recentSenders];
}

module.exports = {
    buildTransactionGraph,
    detectCycle,
    detectPassThrough,
    detectSharedDeviceOrIp,
    detectFakeMerchantFanIn,
};
