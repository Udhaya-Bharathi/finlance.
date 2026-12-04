import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';

const VerificationPage = lazy(() => import('./components/VerificationPage'));
const CreateRecord = lazy(() => import('./components/CreateRecord'));
const BulkUpload = lazy(() => import('./components/BulkUpload'));
const Profile = lazy(() => import('./pages/Profile'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const AuthGate = lazy(() => import('./pages/AuthGate'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const VerifierDashboard = lazy(() => import('./pages/VerifierDashboard'));

// Guard: redirect logged-in users away from login/register
function GuestOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/profile" replace /> : children;
}

// Guard: show AuthGate to guests on /profile
function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <AuthGate />;
}

const FAQ_ITEMS = [
  {
    q: 'What is FinLance?',
    a: 'FinLance is a real-time behavioral anomaly and connected transaction-graph engine. Instead of checking payments one by one in isolation, it connects accounts, devices, IPs, and merchants to catch coordinated financial fraud before money is lost.',
  },
  {
    q: 'How does FinLance detect coordinated fraud?',
    a: 'Every ingested transaction is scored across 7 behavioral and graph signals plus a pure-JS Isolation Forest model. It catches account takeovers, rapid pass-through mule chains, circular laundering loops, shared-device rings, and fake merchant fan-in.',
  },
  {
    q: 'How do you avoid blocking legitimate transactions?',
    a: 'Transactions are evaluated against each account\'s own rolling behavioral baseline, not just rigid global limits. Clean payments scoring 95 or above go straight through Express Approval, while investigator decisions feed back into account trust scores.',
  },
  {
    q: 'What is Mint Invoice Verification?',
    a: 'For manual or B2B audits, investigators can upload single or bulk (up to 20) invoice PDFs or images. FinLance verifies the cryptographic file hash, extracts the linked transaction ID, and flags any document tampering, amount mismatch, or suspicious network links.',
  },
  {
    q: 'Does it work offline?',
    a: 'Yes. FinLance runs offline-first on a local Node.js server and browser storage so raw ledgers and customer PII stay inside your organization, with optional sync when online.',
  },
];


function FaqAccordion() {
  const [open, setOpen] = React.useState(null);
  return (
    <div className="faq-section">
      <h2>Questions about FinLance</h2>
      <p>Quick answers on how the fraud network operates.</p>
      {FAQ_ITEMS.map((item, i) => (
        <div className="faq-item" key={i}>
          <button className="faq-question" onClick={() => setOpen(open === i ? null : i)}>
            <span>{item.q}</span>
            <svg
              className={`faq-chevron${open === i ? ' open' : ''}`}
              width="18" height="18" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2.5"
              strokeLinecap="round" strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          <div className={`faq-answer${open === i ? ' open' : ''}`}>
            {item.a}
          </div>
        </div>
      ))}
    </div>
  );
}

function AppRoutes() {
  return (
    <div className="app-container">
      <Navbar />

      <main className="container" style={{ paddingTop: '3rem', paddingBottom: '3rem' }}>
        <Suspense fallback={<div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>Loading...</div>}>
        <Routes>
          {/* Home */}
          <Route path="/" element={
            <div className="max-w-4xl mx-auto">
              <header style={{ marginBottom: '4rem' }}>
                <h1 className="hero-h1" style={{ fontSize: 'clamp(2rem, 8vw, 3.5rem)', fontWeight: 900, letterSpacing: '-0.05em' }}>
                  Financial fraud detection, <span style={{ color: 'var(--primary)' }}>connected.</span>
                </h1>
                <p style={{ marginTop: '1.5rem', fontSize: '1.2rem', color: 'var(--text-muted)', maxWidth: '600px', lineHeight: '1.75' }}>
                  FinLance analyzes live transaction graphs and account behavior to catch coordinated fraud before funds are lost.
                </p>
              </header>

              <div className="dashboard-grid">
                <div className="card">
                  <h2 style={{ color: 'var(--primary)' }}>Ingest & Simulate</h2>
                  <p className="card-text" style={{ marginTop: '0.75rem' }}>
                    Submit manual transactions or trigger live coordinated attack scenarios.
                  </p>
                  <Link to="/ingest" className="btn" style={{ textDecoration: 'none', marginTop: '1.5rem', display: 'inline-flex' }}>Open Ingest</Link>
                </div>

                <div className="card">
                  <h2 style={{ color: 'var(--primary)' }}>Lookup & Mint Audit</h2>
                  <p className="card-text" style={{ marginTop: '0.75rem' }}>
                    Inspect any transaction ID or verify single and bulk Mint invoices against the graph.
                  </p>
                  <Link to="/audit" className="btn" style={{ textDecoration: 'none', marginTop: '1.5rem', display: 'inline-flex' }}>Verify Now</Link>
                </div>

                <div className="card">
                  <h2 style={{ color: 'var(--primary)' }}>Batch Processing</h2>
                  <p className="card-text" style={{ marginTop: '0.75rem' }}>
                    Import CSV transaction ledgers and score entire batches in one pass.
                  </p>
                  <Link to="/batch" className="btn" style={{ textDecoration: 'none', marginTop: '1.5rem', display: 'inline-flex' }}>Open Bulk Tool</Link>
                </div>
              </div>

              <FaqAccordion />
            </div>
          } />

          {/* Auth Routes */}
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />

          {/* Protected */}
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />

          {/* Financial Domain Routes */}
          <Route path="/ingest" element={<CreateRecord />} />
          <Route path="/audit" element={<VerificationPage />} />
          <Route path="/audit/:hash" element={<VerificationPage />} />
          <Route path="/batch" element={<BulkUpload />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/risk-queue" element={<VerifierDashboard />} />

          {/* Redirects */}
          <Route path="/create" element={<Navigate to="/ingest" replace />} />
          <Route path="/verify" element={<Navigate to="/audit" replace />} />
          <Route path="/bulk" element={<Navigate to="/batch" replace />} />
          <Route path="/anomalies" element={<Navigate to="/risk-queue" replace />} />
        </Routes>
        </Suspense>
      </main>

      <footer className="footer">
        <div className="container">
          © {new Date().getFullYear()} FinLance Protocol - Offline-First Financial Fraud Intelligence - Built by Team The Joint.
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;

