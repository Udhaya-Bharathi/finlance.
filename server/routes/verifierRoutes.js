const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');
const { getDB } = require('../db');
const { computeRiskScore } = require('../fraud');
const { verifyToken, requireRole } = require('../utils/authMiddleware');

router.use(verifyToken);
router.use(requireRole(['verifier', 'dual']));

// GET /api/verifier/queue
// Returns records with integrity score < 90 and pending status, sorted by score ascending
router.get('/queue', async (req, res) => {
    try {
        const db = getDB();
        const [pendingRecords, allRecords, verifiedActions] = await Promise.all([
            db.collection('transactions')
                .find({ $or: [{ approvalStatus: { $exists: false } }, { approvalStatus: 'pending' }] })
                .sort({ createdAt: -1 })
                .limit(500)
                .toArray(),
            db.collection('transactions').find({}).limit(5000).toArray(),
            db.collection('actions').find({ actionType: 'verified' }).limit(500).toArray(),
        ]);
        const preloaded = { allRecords, verifiedActions };

        const queue = [];
        for (const record of pendingRecords) {
            const { score, grade, flags } = await computeRiskScore(record, db, preloaded);
            if (score >= 90) continue;
            queue.push({
                _id: record._id,
                txId: record.txId,
                fromAccount: record.fromAccount,
                toAccount: record.toAccount,
                amount: record.amount,
                channel: record.channel,
                merchantCategory: record.merchantCategory,
                deviceId: record.deviceId,
                ipAddress: record.ipAddress,
                geo: record.geo,
                timestamp: record.timestamp,
                issuerUsername: record.issuerUsername,
                issuerInstitution: record.issuerProfile?.institution || record.issuerProfile?.fullName || record.issuerUsername,
                dataHash: record.txHash || record.dataHash || record.fileHash,
                mode: record.mode,
                createdAt: record.createdAt,
                integrityScore: score,
                grade,
                flags,
            });
        }

        queue.sort((a, b) => a.integrityScore - b.integrityScore);
        res.json({ queue, total: queue.length, generatedAt: new Date().toISOString() });
    } catch (err) {
        console.error('[Verifier] queue error:', err);
        res.status(500).json({ error: 'Failed to load verifier queue.' });
    }
});

// PATCH /api/verifier/decision
router.patch('/decision', async (req, res) => {
    try {
        const { recordId, action, reason } = req.body;
        if (!recordId || !action) {
            return res.status(400).json({ error: 'recordId and action are required.' });
        }
        if (!['accepted', 'flagged', 'rejected'].includes(action)) {
            return res.status(400).json({ error: 'Invalid action.' });
        }

        const db = getDB();
        let filter;
        try { filter = { _id: new ObjectId(recordId) }; } catch { filter = { _id: recordId }; }

        const verifiedBy = req.user.username;
        const result = await db.collection('transactions').updateOne(filter, {
            $set: {
                approvalStatus: action,
                verifierNote: reason || '',
                verifiedBy,
                verifiedAt: new Date().toISOString(),
            }
        });

        if (result.matchedCount === 0) return res.status(404).json({ error: 'Record not found.' });

        // Adaptive feedback: adjust source account trustOffset and knownDevices
        const tx = await db.collection('transactions').findOne(filter);
        if (tx?.fromAccount) {
            const profile = await db.collection('account_profiles').findOne({ accountId: tx.fromAccount });
            const currentOffset = profile?.trustOffset || 0;
            const delta = action === 'accepted' ? 5 : action === 'rejected' ? -10 : 0;
            const nextOffset = Math.max(-30, Math.min(20, currentOffset + delta));
            const knownDevices = new Set(profile?.knownDevices || []);
            if (action === 'accepted' && tx.deviceId) knownDevices.add(tx.deviceId);
            await db.collection('account_profiles').updateOne(
                { accountId: tx.fromAccount },
                { $set: { accountId: tx.fromAccount, trustOffset: nextOffset, knownDevices: [...knownDevices] } },
                { upsert: true }
            );
        }

        await db.collection('actions').insertOne({
            username: verifiedBy,
            actionType: 'verifier_decision',
            status: 'success',
            details: { recordId, action, reason: reason || '' },
            timestamp: new Date(),
        });

        res.json({ message: `Record ${action} successfully.` });
    } catch (err) {
        console.error('[Verifier] decision error:', err);
        res.status(500).json({ error: 'Failed to record decision.' });
    }
});

module.exports = router;
