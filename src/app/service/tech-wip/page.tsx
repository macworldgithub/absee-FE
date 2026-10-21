"use client";

import React, { useEffect, useState } from 'react';
import ComboChart from '@/components/ComboChart';
import WipTable from '@/components/WipTable';
import { useDealer } from '@/context/DealerContext';

export default function TechWipPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState('Oct 2026');

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await fetch(`http://localhost:3001/api/reports/tech-wip?dealerId=${dealerId}&period=${encodeURIComponent(period)}`);
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const json = await res.json();
        setData(json);
      } catch (err: any) {
        console.error('Failed to load Tech WIP data:', err);
        setError(err.message || 'Error fetching data');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, period]);

  return (
    <div className="page-container">
      {/* Title & Help */}
      <div className="report-header">
        <h1 className="report-title">
          Tech WIP Report
        </h1>

        {/* Period Selector & Rooftop Indicator */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
          <label style={{ fontSize: '13px', fontWeight: 600, color: '#4a5568' }}>Report Period:</label>
          <select
            className="filter-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            style={{ fontWeight: 600, minWidth: '160px' }}
          >
            <option value="Oct 2026">Current Report: Oct 2026</option>
            <option value="Sep 2026">Sep 2026</option>
            <option value="Aug 2026">Aug 2026</option>
            <option value="Jul 2026">Jul 2026</option>
            <option value="Jun 2026">Jun 2026</option>
          </select>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#2b6cb0', backgroundColor: '#ebf8ff', padding: '4px 10px', borderRadius: '4px', border: '1px solid #bee3f8' }}>
            📍 {dealerName}
          </span>
        </div>
      </div>

      {loading && (
        <div style={{ padding: '60px', textAlign: 'center', color: '#2c5e9e', fontSize: '16px', fontWeight: 600 }}>
          ⏳ Loading Tech WIP Hours for {dealerName} from NestJS API...
        </div>
      )}

      {error && (
        <div style={{ padding: '20px', background: '#fdeeee', border: '1px solid #e74c3c', borderRadius: '6px', color: '#c0392b', textAlign: 'center', margin: '20px 0' }}>
          ⚠️ Could not connect to API server: {error}. Please ensure the NestJS backend is running on port 3001.
        </div>
      )}

      {data && !loading && (
        <>
          {/* Dual-Axis Combo Chart */}
          <div className="report-card">
            <ComboChart data={data.chartData || []} height={480} />
          </div>

          {/* Hierarchical Technician Breakdown Table */}
          <WipTable
            technicians={data.technicians || []}
            dealerships={data.dealerships || []}
            totals={data.totals}
          />
        </>
      )}
    </div>
  );
}
