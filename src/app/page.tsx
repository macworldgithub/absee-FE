"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function HomePage() {
  const [dealers, setDealers] = useState<any[]>([]);
  const [apiStatus, setApiStatus] = useState<string>('Checking...');
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    async function checkApi() {
      try {
        const res = await fetch('http://localhost:3001/api/dealers');
        if (res.ok) {
          const list = await res.json();
          setDealers(list);
          setApiStatus('Online (Connected to NestJS Port 3001)');
        } else {
          setApiStatus('API Error');
        }
      } catch (e) {
        setApiStatus('Offline (Please ensure NestJS is running on port 3001)');
      }
    }
    checkApi();
  }, []);

  const triggerSync = async () => {
    try {
      setSyncing(true);
      const res = await fetch('http://localhost:3001/api/reports/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'Neximet / DMS', timestamp: new Date().toISOString() }),
      });
      const json = await res.json();
      setSyncMessage(`✓ Sync Successful: ${json.recordsUpdated} records verified and updated.`);
      setTimeout(() => setSyncMessage(null), 5000);
    } catch (e: any) {
      setSyncMessage('Sync failed: Could not reach backend');
    } finally {
      setSyncing(false);
    }
  };

  const reports = [
    {
      title: 'Tech WIP Hours',
      href: '/service/tech-wip',
      desc: 'Dual-axis combo chart (Close WIP $ vs Close WIP Hrs) and 53-technician expandable hierarchical table.',
      badge: 'Core Report',
      color: '#3fa9f5',
    },
    {
      title: 'Advisor Reports',
      href: '/service/advisor-reports',
      desc: 'Daily Gross Profit tracker, cumulative MTD trends, targets, and department sales performance.',
      badge: 'Financials',
      color: '#27ae60',
    },
    {
      title: 'Technician Performance',
      href: '/service/technician-performance',
      desc: 'Complete 20-column matrix: Productivity, Efficiency, Charge Eff, Attend, Sold, and Clock Hours.',
      badge: 'Productivity',
      color: '#2c5e9e',
    },
    {
      title: 'Open RO Report',
      href: '/service/open-ro',
      desc: 'Open repair order aging analysis, WIP values by age bracket, and active customer job cards.',
      badge: 'Operations',
      color: '#f39c12',
    },
    {
      title: 'Open Warranty Analysis',
      href: '/service/open-wty-analysis',
      desc: 'Warranty pipeline: unsubmitted, pending assessment, queries, and approved credits.',
      badge: 'Warranty',
      color: '#8e44ad',
    },
    {
      title: 'Dept Labour Performance',
      href: '/service/dept-labour',
      desc: 'Effective vs selling labour rates across Customer, Internal, and Warranty categories.',
      badge: 'Rates & GP',
      color: '#16a085',
    },
    {
      title: 'Non-Prod Analysis',
      href: '/service/non-prod-analysis',
      desc: 'Non-productive hours and dollar costs broken down by activity codes (cleaning, training, etc.).',
      badge: 'Time Tracking',
      color: '#e67e22',
    },
  ];

  return (
    <div className="page-container">
      {/* Hero Welcome Header */}
      <div className="report-card" style={{ background: 'linear-gradient(135deg, #1e3f6f 0%, #2c5e9e 100%)', color: '#ffffff', padding: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <span style={{ background: 'rgba(255,255,255,0.15)', padding: '4px 10px', borderRadius: '4px', fontSize: '12px', fontWeight: 600, letterSpacing: '0.5px' }}>
              BOORAN MOTORS REPORTING PORTAL
            </span>
            <h1 style={{ fontSize: '28px', fontWeight: 800, marginTop: '8px', marginBottom: '8px' }}>
              Automotive Performance Reporting
            </h1>
            <p style={{ opacity: 0.9, fontSize: '14px', maxWidth: '650px' }}>
              Modern, decoupled NestJS + Next.js reporting architecture. Zero dependency on legacy PHP server uptime, fully responsive, and auto-updating.
            </p>
          </div>

          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', minWidth: '240px' }}>
            <div style={{ fontSize: '11px', textTransform: 'uppercase', opacity: 0.8, fontWeight: 700 }}>NestJS API Backend</div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#a7f3d0', marginTop: '4px' }}>
              ● {apiStatus}
            </div>
            <button
              onClick={triggerSync}
              disabled={syncing}
              className="btn-primary"
              style={{ marginTop: '12px', width: '100%', justifyContent: 'center' }}
            >
              {syncing ? '🔄 Syncing...' : '🔄 Run Data Sync Now'}
            </button>
            {syncMessage && (
              <div style={{ marginTop: '8px', fontSize: '11px', color: '#a7f3d0', textAlign: 'center' }}>
                {syncMessage}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reports Directory Grid */}
      <div style={{ marginTop: '32px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1a365d', marginBottom: '16px' }}>
          Service Performance Reports
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          {reports.map((r) => (
            <Link key={r.title} href={r.href}>
              <div
                className="report-card"
                style={{
                  height: '100%',
                  borderTop: `4px solid ${r.color}`,
                  cursor: 'pointer',
                  transition: 'transform 0.15s, box-shadow 0.15s',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0,0,0,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#1a365d' }}>{r.title}</h3>
                    <span className="badge" style={{ background: '#e2e8f0', color: '#2d3748' }}>
                      {r.badge}
                    </span>
                  </div>
                  <p style={{ color: '#4a5568', fontSize: '13px', lineHeight: '1.5' }}>
                    {r.desc}
                  </p>
                </div>
                <div style={{ marginTop: '16px', color: '#2c5e9e', fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  Open Report →
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
