/**
 * isolationForest.js - Lightweight Pure-JS Isolation Forest for FinLance
 * Trains in-memory on normal baseline feature vectors and scores incoming transactions [0..1].
 */

const EULER_MASCHERONI = 0.5772156649;

function cFactor(n) {
    if (n <= 1) return 0;
    if (n === 2) return 1;
    return 2 * (Math.log(n - 1) + EULER_MASCHERONI) - (2 * (n - 1)) / n;
}

function buildTree(data, depth, maxDepth, numFeatures) {
    if (depth >= maxDepth || data.length <= 1) {
        return { size: data.length };
    }

    const feature = Math.floor(Math.random() * numFeatures);
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < data.length; i++) {
        const v = data[i][feature];
        if (v < min) min = v;
        if (v > max) max = v;
    }

    if (min === max) return { size: data.length };

    const split = min + Math.random() * (max - min);
    const left = [];
    const right = [];
    for (let i = 0; i < data.length; i++) {
        if (data[i][feature] < split) left.push(data[i]);
        else right.push(data[i]);
    }

    return {
        feature,
        split,
        left: buildTree(left, depth + 1, maxDepth, numFeatures),
        right: buildTree(right, depth + 1, maxDepth, numFeatures),
    };
}

function pathLength(point, node, depth) {
    if (!node.left && !node.right) {
        return depth + cFactor(node.size);
    }
    if (point[node.feature] < node.split) {
        return pathLength(point, node.left, depth + 1);
    }
    return pathLength(point, node.right, depth + 1);
}

class IsolationForest {
    constructor({ numTrees = 32, sampleSize = 64 } = {}) {
        this.numTrees = numTrees;
        this.sampleSize = sampleSize;
        this.trees = [];
        this.cNorm = cFactor(sampleSize);
    }

    fit(vectors) {
        if (!vectors || vectors.length < 4) {
            this.trees = [];
            return;
        }
        const numFeatures = vectors[0].length;
        const subSize = Math.min(this.sampleSize, vectors.length);
        const maxDepth = Math.ceil(Math.log2(subSize));
        this.cNorm = cFactor(subSize);
        this.trees = [];

        for (let t = 0; t < this.numTrees; t++) {
            const sample = [];
            for (let i = 0; i < subSize; i++) {
                sample.push(vectors[Math.floor(Math.random() * vectors.length)]);
            }
            this.trees.push(buildTree(sample, 0, maxDepth, numFeatures));
        }
    }

    score(point) {
        if (!this.trees.length || !this.cNorm) return 0;
        let totalPath = 0;
        for (let i = 0; i < this.trees.length; i++) {
            totalPath += pathLength(point, this.trees[i], 0);
        }
        const avgPath = totalPath / this.trees.length;
        return Number(Math.pow(2, -avgPath / this.cNorm).toFixed(3));
    }
}

function extractFeatureVector(tx, profile, txVelocity1h = 1, outDegree = 1) {
    const amount = Math.max(0, parseFloat(tx.amount) || 0);
    const ts = tx.timestamp ? new Date(tx.timestamp) : new Date();
    const hourOfDay = Number.isNaN(ts.getTime()) ? 12 : ts.getHours();
    const avg = profile?.avgAmount || amount || 1;
    const amountRatio = avg > 0 ? amount / avg : 1;
    const isNewDevice = profile?.knownDevices?.length && tx.deviceId
        ? (profile.knownDevices.includes(tx.deviceId) ? 0 : 1)
        : 0;

    return [
        Math.log1p(amount),
        hourOfDay,
        txVelocity1h,
        Math.min(amountRatio, 20),
        isNewDevice,
        outDegree,
    ];
}

module.exports = { IsolationForest, extractFeatureVector };
