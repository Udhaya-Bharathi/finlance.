import { useState } from 'react';
import { CheckCircle, AlertCircle, ArrowLeft, Paperclip, Shield, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FraudPanel from './FraudPanel';
import API_BASE from '../config';

const Req = () => <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>;

export default function CreateRecord() {
  const { user, getAuthHeaders } = useAuth();
  const [mode, setMode] = useState('transaction');
  const [formData, setFormData] = useState({
    txId: '',
    fromAccount: '',
    toAccount: '',
    amount: '',
    channel: 'UPI',
    merchantCategory: 'Retail',
    deviceId: '',
    ipAddress: '',
    geo: 'Chennai, IN',
    timestamp: new Date().toISOString().slice(0, 16),
  });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [simLoading, setSimLoading] = useState('');
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const canIssue = user && (user.isMasterAdmin || ['issuer', 'dual'].includes(user.role));

  if (!canIssue) {
    return (
      <div className="container" style={{ paddingTop: '4rem', textAlign: 'center' }}>
        <Shield size={48} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
        <h2>Access Denied</h2>
        <p style={{ color: 'var(--text-muted)' }}>Only Issuers and Dual accounts can ingest transactions or register Mint invoices.</p>
        <Link to="/" className="btn mt-4">Go Home</Link>
      </div>
    );
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const path = mode === 'transaction' ? '/api/transactions/ingest' : '/api/create-record-file';
      let body;
      const headers = getAuthHeaders();

      if (mode === 'transaction') {
        body = JSON.stringify({
          transaction: {
            ...formData,
            timestamp: formData.timestamp ? new Date(formData.timestamp).toISOString() : new Date().toISOString(),
          },
        });
        headers['Content-Type'] = 'application/json';
      } else {
        if (!file) throw new Error('Invoice file is required for Mint mode.');
        body = new FormData();
        body.append('file', file);
        body.append('recordData', JSON.stringify({
          txId: formData.txId,
          amount: formData.amount,
          fromAccount: formData.fromAccount,
          toAccount: formData.toAccount,
        }));
      }

      const res = await fetch(`${API_BASE}${path}`, { method: 'POST', headers, body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const runSimulation = async (scenario) => {
    setSimLoading(scenario);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/demo/simulate`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ scenario }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Simulation failed');
      setResult({ message: data.message, simulated: data.results });
    } catch (err) {
      setError(err.message);
    } finally {
      setSimLoading('');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12">
      <Link to="/" className="nav-link flex items-center gap-2" style={{ width: 'fit-content', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '11px' }}>
        <ArrowLeft size={14} /> Back to Dashboard
      </Link>

      <header>
        <h1>Ingest & Simulate</h1>
        <p style={{ color: 'var(--text-muted)', lineHeight: '1.75' }}>Submit manual transactions, register Mint invoices, or trigger live fraud scenarios.</p>
      </header>

      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Zap size={16} color="var(--primary)" />
            <strong style={{ fontSize: '0.85rem' }}>Live Attack Simulator</strong>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline" disabled={!!simLoading} onClick={() => runSimulation('normal')}>
              {simLoading === 'normal' ? 'Running...' : 'Normal Traffic'}
            </button>
            <button type="button" className="btn btn-outline" disabled={!!simLoading} onClick={() => runSimulation('ato_mule_ring')}>
              {simLoading === 'ato_mule_ring' ? 'Running...' : 'ATO + Mule Ring'}
            </button>
            <button type="button" className="btn btn-outline" disabled={!!simLoading} onClick={() => runSimulation('circular_loop')}>
              {simLoading === 'circular_loop' ? 'Running...' : 'Circular Loop'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex gap-4">
        <button
          type="button"
          className={`btn ${mode === 'transaction' ? '' : 'btn-outline'}`}
          style={{ flex: 1 }}
          onClick={() => { setMode('transaction'); setResult(null); setError(null); }}
        >
          Manual Transaction
        </button>
        <button
          type="button"
          className={`btn ${mode === 'mint' ? '' : 'btn-outline'}`}
          style={{ flex: 1 }}
          onClick={() => { setMode('mint'); setResult(null); setError(null); }}
        >
          Mint Invoice (File)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
        <div className="md:col-span-2 card">
          <form onSubmit={handleSubmit} className="space-y-8">
            {mode === 'mint' && (
              <section style={{ padding: '1.5rem', border: '1px solid var(--border)', borderRadius: '8px', background: 'var(--surface)' }}>
                <h3>Invoice Attachment</h3>
                <input type="file" id="mint-file-input" style={{ display: 'none' }} onChange={(e) => setFile(e.target.files[0])} required />
                <label htmlFor="mint-file-input" className={`file-upload-label${file ? ' has-file' : ''}`}>
                  <Paperclip size={16} />
                  <span>{file ? file.name : 'Click to attach invoice (PDF or Image)'}</span>
                </label>
              </section>
            )}

            <section>
              <h3>Transaction Details</h3>
              <div className="form-group">
                <div>
                  <label htmlFor="tx-id">Transaction ID {mode === 'mint' ? <Req /> : <span style={{ fontSize: '0.8em', color: 'var(--text-muted)' }}>optional</span>}</label>
                  <input id="tx-id" name="txId" placeholder="TXN-9048" value={formData.txId} onChange={handleChange} required={mode === 'mint'} />
                </div>
                <div>
                  <label htmlFor="tx-amount">Amount (INR)<Req /></label>
                  <input id="tx-amount" name="amount" type="number" min="1" step="1" placeholder="e.g. 45000" value={formData.amount} onChange={handleChange} required />
                </div>
                <div>
                  <label htmlFor="tx-from">From Account<Req /></label>
                  <input id="tx-from" name="fromAccount" placeholder="ACC-101" value={formData.fromAccount} onChange={handleChange} required />
                </div>
                <div>
                  <label htmlFor="tx-to">To Account / Merchant<Req /></label>
                  <input id="tx-to" name="toAccount" placeholder="MERCH-889" value={formData.toAccount} onChange={handleChange} required />
                </div>

                {mode === 'transaction' && (
                  <>
                    <div>
                      <label htmlFor="tx-channel">Channel<Req /></label>
                      <select id="tx-channel" name="channel" value={formData.channel} onChange={handleChange}>
                        <option value="UPI">UPI</option>
                        <option value="IMPS">IMPS</option>
                        <option value="NEFT">NEFT</option>
                        <option value="CARD">CARD</option>
                        <option value="WALLET">WALLET</option>
                        <option value="MERCHANT">MERCHANT</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="tx-cat">Merchant Category</label>
                      <select id="tx-cat" name="merchantCategory" value={formData.merchantCategory} onChange={handleChange}>
                        <option value="Retail">Retail</option>
                        <option value="Utilities">Utilities</option>
                        <option value="Travel">Travel</option>
                        <option value="High-Risk">High-Risk</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="tx-dev">Device ID</label>
                      <input id="tx-dev" name="deviceId" placeholder="DEV-X99" value={formData.deviceId} onChange={handleChange} />
                    </div>
                    <div>
                      <label htmlFor="tx-ip">IP Address</label>
                      <input id="tx-ip" name="ipAddress" placeholder="172.16.8.44" value={formData.ipAddress} onChange={handleChange} />
                    </div>
                    <div>
                      <label htmlFor="tx-geo">Location</label>
                      <input id="tx-geo" name="geo" placeholder="Chennai, IN" value={formData.geo} onChange={handleChange} />
                    </div>
                    <div>
                      <label htmlFor="tx-time">Timestamp</label>
                      <input id="tx-time" name="timestamp" type="datetime-local" value={formData.timestamp} onChange={handleChange} />
                    </div>
                  </>
                )}
              </div>
            </section>

            <button type="submit" className="btn w-full" disabled={loading}>
              {loading ? 'Scoring...' : mode === 'mint' ? 'Register Mint Invoice' : 'Ingest & Score Transaction'}
            </button>
          </form>
        </div>

        <div className="space-y-6">
          {error && (
            <div className="card" style={{ borderColor: '#ef4444' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ef4444', fontWeight: 700 }}>
                <AlertCircle size={18} /> {error}
              </div>
            </div>
          )}

          {result && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#22c55e', fontWeight: 700, marginBottom: '0.75rem' }}>
                <CheckCircle size={18} /> {result.message}
              </div>
              {result.txId && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>TXN ID: <strong>{result.txId}</strong></p>}
              {result.fraud && <FraudPanel fraud={result.fraud} />}
              {result.simulated && (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  Open the <strong>Anomalies</strong> dashboard to inspect the flagged queue and Cytoscape fraud map.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
