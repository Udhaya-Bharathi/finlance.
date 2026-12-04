import { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';

export default function FraudGraph({ nodes = [], edges = [] }) {
  const containerRef = useRef(null);
  const [selectedNode, setSelectedNode] = useState(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const elements = [
      ...nodes.map((n) => ({
        data: { id: n.id, label: n.label, type: n.type, flagged: n.flagged ? 'yes' : 'no' },
      })),
      ...edges.map((e) => ({
        data: {
          id: e.id,
          source: e.source,
          target: e.target,
          label: `Rs.${Number(e.amount || 0).toLocaleString('en-IN')}`,
          risky: e.risky ? 'yes' : 'no',
          riskScore: e.riskScore,
        },
      })),
    ];

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': '#2563eb',
            label: 'data(label)',
            color: '#0f172a',
            'font-size': '10px',
            'font-weight': 'bold',
            'text-valign': 'bottom',
            'text-margin-y': 4,
            width: 26,
            height: 26,
          },
        },
        {
          selector: 'node[type = "merchant"]',
          style: { shape: 'round-rectangle', 'background-color': '#7c3aed' },
        },
        {
          selector: 'node[flagged = "yes"]',
          style: { 'background-color': '#ef4444', 'border-width': 2, 'border-color': '#991b1b' },
        },
        {
          selector: 'edge',
          style: {
            width: 2,
            'line-color': '#94a3b8',
            'target-arrow-color': '#94a3b8',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            label: 'data(label)',
            'font-size': '8px',
            color: '#64748b',
          },
        },
        {
          selector: 'edge[risky = "yes"]',
          style: { 'line-color': '#ef4444', 'target-arrow-color': '#ef4444', width: 2.5, color: '#ef4444' },
        },
      ],
      layout: { name: 'cose', animate: false, padding: 24 },
    });

    cy.on('tap', 'node', (evt) => {
      setSelectedNode(evt.target.data());
    });

    return () => cy.destroy();
  }, [nodes, edges]);

  if (!nodes.length) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
        No transaction graph data yet. Ingest or simulate transactions to render the network.
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
          {nodes.length} entities - {edges.length} transfers (click any node to inspect)
        </span>
        {selectedNode && (
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: selectedNode.flagged === 'yes' ? '#ef4444' : 'var(--primary)' }}>
            Selected: {selectedNode.label} ({selectedNode.type}{selectedNode.flagged === 'yes' ? ' - flagged' : ''})
          </span>
        )}
      </div>
      <div
        ref={containerRef}
        aria-label="Interactive Transaction Fraud Network Graph"
        style={{ width: '100%', height: '380px', border: '1px solid var(--border)', borderRadius: 8, background: 'var(--surface)' }}
      />
    </div>
  );
}
