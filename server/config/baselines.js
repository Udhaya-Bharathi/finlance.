/**
 * baselines.js - FinLance Channel & Transaction Benchmarks (INR)
 */

const CHANNEL_BASELINES = {
    UPI:      { avg: 2500,   label: 'UPI Instant Transfer' },
    WALLET:   { avg: 1800,   label: 'Digital Wallet' },
    CARD:     { avg: 8500,   label: 'Card Payment' },
    IMPS:     { avg: 22000,  label: 'IMPS Bank Transfer' },
    NEFT:     { avg: 45000,  label: 'NEFT / RTGS Settlement' },
    MERCHANT: { avg: 5000,   label: 'Merchant Settlement' },
};

module.exports = { CHANNEL_BASELINES, BILLING_BASELINES: CHANNEL_BASELINES };
