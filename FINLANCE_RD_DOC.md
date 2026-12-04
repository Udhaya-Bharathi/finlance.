# FinLance - R&D & Pitch Reference Guide

**Track:** FinTech & Business Innovation (PS-FIN-03)
**Tagline:** A real-time fraud network that spots shady transaction chains and account takeovers before money is lost.

---

## 1. The 30-Second Pitch

> "Payment apps, banks, and merchants check transactions one by one. Fraudsters know this, so they split money across mule accounts, use stolen devices, and route payouts through fake merchants. **FinLance** connects accounts, devices, and transactions into a live graph. Every transaction gets an explainable 0-100 risk score in real time: clean payments fast-track through Express Approval, while suspicious chains are flagged, prioritized, and mapped visually so investigators can trace the entire fraud ring in seconds."

---

## 2. The Problem (Why Existing Checks Fail)

- **Siloed Checks:** Checking one payment at a time misses coordinated fraud across multiple accounts and platforms.
- **High False Positives:** Rigid static rules block legitimate users (e.g., a high-value travel purchase) while missing smart fraudsters who stay just under limits.
- **No Explainability:** Black-box ML scores without reasons slow down human investigators.
- **Forged / Reused Invoices:** Even when a payment looks normal, fake or altered invoices are used to claim duplicate reimbursements.

### Official Fraud Statistics (For Slides & Pitch)

- **ACFE Report to the Nations (2026):** Analyzed **2,402 occupational fraud cases** across **143 countries**, with total losses exceeding **$3.4 billion** and organizations losing an estimated **5% of annual revenue** to fraud. Median loss per case is **$104,000** (~12 months before detection).
- **Reserve Bank of India (RBI) Annual Report (FY 2024-25):** Indian banks and financial institutions reported **23,722 total fraud cases** involving **Rs. 32,803 crore**, with **mule accounts** highlighted as a primary channel used to rapidly layer and move stolen digital funds across UPI, IMPS, and NEFT.
- **FBI Internet Crime Complaint Center (IC3, 2025):** Logged **1,008,597 complaints** (crossing 1 million for the first time) and **$20.88 billion** in reported losses (up 26% from $16.6B in 2024).
- **U.S. Federal Trade Commission (FTC, 2025):** Recorded a record **$15.86 billion** in consumer fraud losses (up ~24% from $12.5B in 2024) and over **1.35 million** identity theft reports.

---

## 3. Existing Solutions vs. FinLance

### What Existing Solutions Do
1. **Static Rule Engines (Legacy Banks & Gateways):** Use fixed thresholds (e.g., "flag any transfer > Rs. 50,000"). Easy to bypass via smurfing/splitting, and they cause high false-positive blocks on normal customers.
2. **Black-Box ML Fraud Tools:** Output an opaque probability score (e.g., `0.87`) without explaining the underlying account chain, leaving human investigators guessing why an alert fired.
3. **Manual Audits & Spreadsheets:** Finance and compliance teams check invoices or ledgers after settlement, by which time mule accounts have already drained the funds.
4. **Siloed Payment Monitoring:** Each gateway or app only sees its own leg of a transaction, missing multi-hop laundering chains across accounts.

### How FinLance Differs

| Capability | Existing Tools | FinLance |
|---|---|---|
| **Scope** | Single transaction in isolation | Connected transaction graph (`accounts`, `devices`, `IPs`, `merchants`) |
| **Baselines** | Global static thresholds | Per-account rolling behavioral profiles + channel baselines |
| **Explainability** | Opaque ML score or generic rule code | Plain-English flags (`ATO`, `PASS_THROUGH_CHAIN`, `SHARED_DEVICE_RING`) |
| **False Positives** | Blocks legitimate spikes | Express Approval (`>= 95`) + adaptive trust feedback from investigators |
| **Document Audit** | Separate manual invoice check | Built-in Mint Invoice Verification (single & bulk) linked to `txId` |
| **Deployment** | Cloud-only vendor lock-in | Offline-first local Node/Express engine with optional MongoDB sync |

---

## 3. How FinLance Works (System Flow)

1. **Transaction Ingestion:** Payment gateways, wallets, or our live simulator send transaction events (`txId`, `fromAccount`, `toAccount`, `amount`, `channel`, `deviceId`, `ipAddress`, `geo`, `timestamp`) to `POST /api/transactions/ingest`.
2. **Per-Account Behavioral Profiling:** FinLance maintains a rolling baseline per account (average amount, active hours, usual counterparties, known devices/IPs).
3. **7-Signal Risk & Graph Engine:** Scores every transaction from `0` to `100` (Grade `A` to `D`) using behavioral, velocity, and graph-relationship checks.
4. **Smart Routing (Low False Positives):**
   - **Score >= 95 & within baseline:** Fast-tracked via **Express Approval** (no delay for legitimate users).
   - **Score < 90:** Sent to the **Investigator Queue**, sorted worst-first with plain-English flags.
5. **Interactive Fraud Map:** Investigators click any flagged account or transaction to inspect its connected neighborhood, shared devices, and multi-hop money flow.
6. **Adaptive Feedback Loop:** When an investigator marks an alert as **Accept** (false positive) or **Reject** (confirmed fraud), the account's trust offset and known-device list update automatically.
7. **Mint Invoice Verification (Single & Bulk):** Auditors can upload 1 or up to 20 invoice PDFs/images. FinLance verifies the cryptographic file hash (Stage 1), extracts the `txId` (Stage 2), and cross-checks it against the transaction graph for amount mismatches or duplicate claims.

---

## 4. The 7 Fraud Signals (Quick Reference)

| # | Signal | What It Catches |
|---|---|---|
| 1 | **Account Takeover (ATO)** | Unseen `deviceId` or `ipAddress` + odd hour or sudden spike vs. the account's own history. |
| 2 | **Amount Anomaly** | Amount deviates sharply from both the account's rolling average and channel baseline (`UPI`, `CARD`, `WIRE`, `WALLET`). |
| 3 | **Velocity / Smurfing** | Rapid burst of transfers in a short window or repeated amounts just below reporting thresholds. |
| 4 | **Shared Device / IP Ring** | Multiple distinct accounts transacting from the exact same device or IP. |
| 5 | **Pass-Through Chain** | Rapid multi-hop forwarding (`A -> B -> C`) where most funds move onward within minutes. |
| 6 | **Circular Laundering Loop** | Cycles in the transaction graph (`A -> B -> C -> A`). |
| 7 | **Fake Merchant Fan-In** | Low-history merchant receiving coordinated payouts from multiple flagged or linked accounts. |

---

## 5. Simple 8-Slide PPT Outline

- **Slide 1 - Title:** FinLance | Connecting financial records to uncover fraud before money is lost | PS-FIN-03 | Team: The Joint.
- **Slide 2 - Problem Definition:** Why single-transaction checks fail against ATOs, mule rings, fake merchants, and laundering chains (include ACFE occupational fraud stats).
- **Slide 3 - Proposed Solution:** Real-time behavioral profiling + transaction graph engine + explainable 0-100 risk scoring + Mint Invoice check.
- **Slide 4 - System Architecture:** Simple 4-box flow: `Gateway / Simulator -> Behavioral & Graph Engine (Node/Express + Rules/ML) -> Express Approval vs. Investigator Queue -> Visual Fraud Map`. Mention offline-first local store + optional MongoDB sync.
- **Slide 5 - Feasibility & Scope:**
  - *In scope:* Real-time ingestion, 7-signal graph + behavioral scoring, interactive graph UI, adaptive investigator feedback, single/bulk Mint invoice verification.
  - *Out of scope:* Direct live bank settlement / auto-freezing real bank accounts.
- **Slide 6 - Impact & False-Positive Control:** Express Approval keeps legitimate payments fast; prioritized queue + plain-English flags cut manual triage time (e.g., 60s -> 15s per alert).
- **Slide 7 - Tech Stack & Attribution:** React, Vite, Node.js, Express, JWT + bcrypt, SHA-256 hashing, `sharp`, `pdfjs-dist`, `jsQR`, synthetic transaction dataset.
- **Slide 8 - Live Demo Scenario:** "Account Takeover + Mule Chain":
  1. Normal traffic passes through Express Approval cleanly.
  2. Compromised Account A logs in from a new device at 2 AM and splits Rs. 90,000 to Mule Accounts B & C.
  3. B & C forward the funds to Fake Merchant D within 4 minutes.
  4. FinLance flags the chain (Grade D), shows the exact reasons, and highlights the `A -> B/C -> D` ring on the graph.
  5. Bonus: Upload a tampered/duplicate Mint invoice for that `txId` and show Stage 1 + Stage 2 catching it.

---

## 6. Judge Q&A Cheat Sheet

- **Q: How do you avoid blocking legitimate customers?**
  - *A:* We score against each account's own rolling behavioral baseline (not just global thresholds), fast-track clean traffic (`>= 95`) through Express Approval, and update account trust/devices whenever an investigator marks an alert as a false positive.
- **Q: Why use rules + graph instead of pure deep learning?**
  - *A:* Investigators and compliance teams need to know *why* a payment was flagged. Our engine gives deterministic, human-readable reasons (`ATO`, `PASS_THROUGH_CHAIN`, `SHARED_DEVICE`) alongside anomaly scoring.
- **Q: Does it work without cloud dependency?**
  - *A:* Yes, it runs offline-first on a local Node/Express + JSON store for privacy and speed, with optional MongoDB sync for multi-institution sharing.
- **Q: How does Mint Invoice Verification fit in?**
  - *A:* For manual/B2B audits, investigators can drop single or bulk invoices to verify the file wasn't edited and trace its `txId` directly back to the transaction network.

---

## 7. References & Attribution

### Official Reports & Data Sources
- **ACFE (2026):** *Report to the Nations: 2026 Global Study on Occupational Fraud and Abuse* (acfe.com) - 2,402 cases, $3.4B+ losses, ~5% annual revenue loss.
- **Reserve Bank of India (2025):** *RBI Annual Report FY 2024-25 & Master Directions on Fraud Risk Management (2024)* (rbi.org.in) - 23,722 banking fraud cases (Rs. 32,803 crore) and mule-account typology insights.
- **FBI IC3 (2025):** *Internet Crime Report* (ic3.gov) - 1,008,597 complaints and $20.88B reported losses in 2025.
- **FTC (2025):** *Consumer Sentinel Network Data Book* (ftc.gov) - $15.86B fraud losses and 1.35M+ identity theft reports.

### Standards & Tech Stack Used
- **NIST FIPS 180-4 (2015):** SHA-256 cryptographic hashing standard (`txHash` & Mint file fingerprinting).
- **Frontend:** React 19, Vite 8, React Router, Lucide Icons (`lucide-react`), `pdfjs-dist`, `jsQR`, `papaparse`.
- **Backend & Security:** Node.js, Express 5, `jsonwebtoken` (JWT), `bcryptjs`, `sharp` (image normalization), `multer`.
- **Storage:** Offline-first local JSON store (`local_db.json`) with optional MongoDB (`mongodb` driver) sync.
- **Dataset:** Team-generated synthetic transaction and invoice records for evaluation and live demo simulation.

