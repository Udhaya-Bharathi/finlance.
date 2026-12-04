# FinLance: Intelligent Financial Fraud & Risk Detection Network

A real-time behavioral anomaly and connected transaction-graph engine built for **PS-FIN-03 (FinTech & Business Innovation)**.

## The Problem
Payment gateways, wallets, banks, and merchants process thousands of transactions every minute. Evaluating payments in isolation misses coordinated fraud: account takeovers, mule rings, fake merchants, circular laundering chains, and duplicate invoice claims.

## What FinLance Does
- **Per-Account Behavioral Profiling:** Learns each account's normal ticket size, active hours, counterparties, and known devices/IPs.
- **Connected Transaction Graph:** Maps accounts, merchants, devices, and IPs as a directed network to detect pass-through chains, circular loops, shared-device rings, and fake merchant fan-in.
- **Pure-JS Isolation Forest + 7-Signal Scoring:** Produces an explainable `0-100` Integrity Index (`A-D` grades) with plain-English flags.
- **False-Positive Control:** Clean transactions (`>= 95`) fast-track via **Express Approval**; risky alerts (`< 90`) route to the **Investigator Queue** with adaptive trust feedback.
- **Interactive Fraud Map:** Visualizes suspicious account connections and money flow.
- **Mint Invoice Verification (Single & Bulk):** Verifies invoice file integrity via SHA-256 and links the extracted `txId` back to the transaction graph.

## Local Offline-First Setup
1. **Server:** `cd server && npm install && npm start` (runs on `http://localhost:3005` using `local_db.json`).
2. **Client:** `cd client && npm install && npm run dev` (runs on `http://localhost:5173`).

See [FinLance_RD_Report.pdf](./FinLance_RD_Report.pdf) for the full technical architecture, industry statistics, and sample evaluation outputs.
