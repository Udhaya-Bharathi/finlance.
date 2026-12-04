import { useState } from 'react';
import Papa from 'papaparse';
import { Upload, Download, CheckCircle2, ArrowLeft, Info, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API_BASE from '../config';

const CSV_FIELDS = [
  'txId',
  'fromAccount',
  'toAccount',
  'amount',
  'channel',
  'merchantCategory',
  'deviceId',
  'ipAddress',
  'geo',
  'timestamp',
];

const CSV_PLACEHOLDER_ROW = [
  'TXN-5001',
  'ACC-1001',
  'MERCH-RETAIL-01',
  '2450',
  'UPI',
  'Retail',
  'DEV-HOME-1',
  '10.0.0.12',
  'Chennai, IN',
  '2026-12-04T14:30:00Z',
];

function downloadTemplate() {
  const csv = `${CSV_FIELDS.join(',')}\n${CSV_PLACEHOLDER_ROW.join(',')}\n`;
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'finlance_bulk_template.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export default function BulkUpload() {
  const { user, getAuthHeaders } = useAuth();
  const [csvFile, setCsvFile] = useState(null);
  const [parsedData, setParsedData] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState(null);

  const canIssue = user && (user.isMasterAdmin || ['issuer', 'dual'].includes(user.role));

  if (!canIssue) {
    return (
      <div className="container" style={{ paddingTop: '4rem', textAlign: 'center' }}>
        <Shield size={48} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
        <h2>Access Denied</h2>
        <p style={{ color: 'var(--text-muted)' }}>Only Issuers and Dual accounts can access batch transaction ingestion.</p>
        <Link to="/" className="btn mt-4">Go Home</Link>
      </div>
    );
  }

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCsvFile(file);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        setParsedData(res.data.filter(row => row.fromAccount && row.toAccount));
      },
    });
  };

  const submitBulk = async () => {
    setIsProcessing(true);
    try {
      const res = await fetch(`${API_BASE}/api/transactions/bulk`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ records: parsedData }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Bulk upload failed');
      setResults(data.results);
    } catch (err) {
      alert('Bulk upload failed: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <Link to="/" className="nav-link flex items-center gap-2" style={{ width: 'fit-content', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '11px' }}>
        <ArrowLeft size={14} /> Back to Dashboard
      </Link>
      <header style={{ marginBottom: '2rem' }}>
        <h1>Bulk Transaction Ingestion</h1>
        <p style={{ color: 'var(--text-muted)' }}>Import CSV transaction ledgers and score every transfer against the network graph.</p>
      </header>

      {!results ? (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="info-toast">
            <Info size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>Columns: <strong>{CSV_FIELDS.join(', ')}</strong></span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>Download the sample CSV template to get started.</p>
            <button type="button" className="template-link" onClick={downloadTemplate}>
              <Download size={13} /> Download CSV Template
            </button>
          </div>

          <div>
            <input type="file" id="bulk-csv" accept=".csv" style={{ display: 'none' }} onChange={handleFileUpload} />
            <label htmlFor="bulk-csv" className={`file-upload-label${csvFile ? ' has-file' : ''}`} style={{ justifyContent: 'center', padding: '2rem', flexDirection: 'column', gap: '0.75rem' }}>
              <Upload size={28} />
              <span>{csvFile ? `${csvFile.name} (${parsedData.length} rows)` : 'Click to upload CSV file'}</span>
            </label>
          </div>

          {parsedData.length > 0 && (
            <button type="button" className="btn" onClick={submitBulk} disabled={isProcessing}>
              {isProcessing ? 'Scoring Batch...' : `Ingest & Score ${parsedData.length} Transactions`}
            </button>
          )}
        </div>
      ) : (
        <div className="card space-y-4">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#22c55e', fontWeight: 700 }}>
            <CheckCircle2 size={20} /> Processed {results.length} transactions
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', fontSize: '0.82rem', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.5rem' }}>TXN ID</th>
                  <th style={{ padding: '0.5rem' }}>From - To</th>
                  <th style={{ padding: '0.5rem' }}>Amount</th>
                  <th style={{ padding: '0.5rem' }}>Score</th>
                  <th style={{ padding: '0.5rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.5rem', fontWeight: 600 }}>{r.txId}</td>
                    <td style={{ padding: '0.5rem' }}>{r.fromAccount} -&gt; {r.toAccount}</td>
                    <td style={{ padding: '0.5rem' }}>Rs. {Number(r.amount || 0).toLocaleString('en-IN')}</td>
                    <td style={{ padding: '0.5rem' }}>{r.fraud ? `${r.fraud.score}/100 (${r.fraud.grade})` : '-'}</td>
                    <td style={{ padding: '0.5rem' }}>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn btn-outline" onClick={() => { setResults(null); setCsvFile(null); setParsedData([]); }}>
            Upload Another Batch
          </button>
        </div>
      )}
    </div>
  );
}
