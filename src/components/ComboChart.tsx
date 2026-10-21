"use client";

import React, { useState } from 'react';

export interface ChartPoint {
  techName: string;
  closeWipDollars: number;
  closeWipHours: number;
}

interface ComboChartProps {
  data: ChartPoint[];
  height?: number;
}

export default function ComboChart({ data, height = 480 }: ComboChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#718096' }}>No chart data available</div>;
  }

  // Left Axis: Close WIP $ (Max 10000)
  const maxDollars = 10000;
  // Right Axis: Close WIP Hrs (Max 200)
  const maxHours = 200;

  const chartMargin = { top: 40, right: 60, bottom: 120, left: 70 };
  const totalWidth = Math.max(1200, data.length * 28);
  const chartWidth = totalWidth - chartMargin.left - chartMargin.right;
  const chartHeight = height - chartMargin.top - chartMargin.bottom;

  // X step
  const stepX = chartWidth / data.length;
  const barWidth = Math.max(10, Math.min(18, stepX * 0.6));

  // Points for line
  const linePoints = data.map((d, i) => {
    const x = chartMargin.left + i * stepX + stepX / 2;
    const y = chartMargin.top + chartHeight - (Math.min(maxHours, d.closeWipHours) / maxHours) * chartHeight;
    return { x, y, ...d };
  });

  const polylineStr = linePoints.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="chart-container" style={{ overflowX: 'auto', background: '#ffffff', borderRadius: '6px' }}>
      {/* Legend */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '30px', padding: '12px 0 6px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
          <span style={{ display: 'inline-block', width: '16px', height: '14px', background: '#3366cc', borderRadius: '2px' }} />
          <span>Close WIP $</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '22px' }}>
            <span style={{ width: '20px', height: '2px', background: '#dc3912', display: 'inline-block' }} />
            <span style={{ width: '8px', height: '8px', background: '#dc3912', borderRadius: '50%', position: 'absolute' }} />
          </span>
          <span>Close WIP Hrs</span>
        </div>
      </div>

      <svg width={totalWidth} height={height} style={{ overflow: 'visible' }}>
        {/* Horizontal Gridlines & Y-Axis Labels */}
        {[0, 2000, 4000, 6000, 8000, 10000].map((val) => {
          const y = chartMargin.top + chartHeight - (val / maxDollars) * chartHeight;
          const hrsVal = (val / maxDollars) * maxHours;
          return (
            <g key={val}>
              <line
                x1={chartMargin.left}
                y1={y}
                x2={chartMargin.left + chartWidth}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              {/* Left Y Axis Label ($) */}
              <text
                x={chartMargin.left - 12}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#4a5568"
                fontWeight="500"
              >
                ${val.toLocaleString()}
              </text>
              {/* Right Y Axis Label (Hrs) */}
              <text
                x={chartMargin.left + chartWidth + 12}
                y={y + 4}
                textAnchor="start"
                fontSize="11"
                fill="#4a5568"
                fontWeight="500"
              >
                {hrsVal}
              </text>
            </g>
          );
        })}

        {/* Vertical Axis Lines */}
        <line
          x1={chartMargin.left}
          y1={chartMargin.top}
          x2={chartMargin.left}
          y2={chartMargin.top + chartHeight}
          stroke="#cbd5e0"
          strokeWidth="1.5"
        />
        <line
          x1={chartMargin.left + chartWidth}
          y1={chartMargin.top}
          x2={chartMargin.left + chartWidth}
          y2={chartMargin.top + chartHeight}
          stroke="#cbd5e0"
          strokeWidth="1.5"
        />

        {/* Bars (Close WIP $) */}
        {data.map((d, i) => {
          const x = chartMargin.left + i * stepX + (stepX - barWidth) / 2;
          const barHeight = (Math.min(maxDollars, d.closeWipDollars) / maxDollars) * chartHeight;
          const y = chartMargin.top + chartHeight - barHeight;
          const isHovered = hoveredIdx === i;

          return (
            <rect
              key={`bar-${i}`}
              x={x}
              y={y}
              width={barWidth}
              height={Math.max(1, barHeight)}
              fill={isHovered ? '#25528c' : '#3366cc'}
              style={{ cursor: 'pointer', transition: 'fill 0.15s' }}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          );
        })}

        {/* Line (Close WIP Hrs) */}
        <polyline
          fill="none"
          stroke="#dc3912"
          strokeWidth="2.5"
          points={polylineStr}
        />

        {/* Line Data Points (Circles) */}
        {linePoints.map((p, i) => {
          const isHovered = hoveredIdx === i;
          return (
            <circle
              key={`circle-${i}`}
              cx={p.x}
              cy={p.y}
              r={isHovered ? 6 : 4}
              fill="#dc3912"
              stroke="#ffffff"
              strokeWidth="1.5"
              style={{ cursor: 'pointer', transition: 'r 0.15s' }}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          );
        })}

        {/* X-Axis Slanted Labels (Tech Names) */}
        {data.map((d, i) => {
          const x = chartMargin.left + i * stepX + stepX / 2;
          const y = chartMargin.top + chartHeight + 14;
          const isHovered = hoveredIdx === i;

          return (
            <text
              key={`label-${i}`}
              x={x}
              y={y}
              transform={`rotate(-50, ${x}, ${y})`}
              textAnchor="end"
              fontSize="10"
              fontWeight={isHovered ? '700' : '500'}
              fill={isHovered ? '#1a365d' : '#4a5568'}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {d.techName}
            </text>
          );
        })}
      </svg>

      {/* Floating Tooltip */}
      {hoveredIdx !== null && data[hoveredIdx] && (
        <div
          style={{
            margin: '8px auto',
            maxWidth: '400px',
            background: '#1a365d',
            color: '#fff',
            padding: '8px 16px',
            borderRadius: '4px',
            textAlign: 'center',
            fontSize: '12px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          }}
        >
          <strong style={{ fontSize: '13px', color: '#3fa9f5' }}>{data[hoveredIdx].techName}</strong>
          <div style={{ marginTop: '4px', display: 'flex', justifyContent: 'space-around' }}>
            <span>Close WIP $: <strong>${(data[hoveredIdx].closeWipDollars ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></span>
            <span>Close WIP Hrs: <strong>{(data[hoveredIdx].closeWipHours ?? 0).toFixed(2)}</strong></span>
          </div>
        </div>
      )}
    </div>
  );
}
