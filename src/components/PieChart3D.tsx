"use client";

import React, { useState } from 'react';

export interface PieSliceData {
  name: string;
  value: number;
  formatted: string;
  percentage: string;
  color: string;
  darkColor: string;
}

interface PieChart3DProps {
  title: string;
  data: PieSliceData[];
  width?: number;
  height?: number;
  itemsPerPage?: number;
}

export default function PieChart3D({
  title,
  data,
  width = 500,
  height = 360,
  itemsPerPage = 4,
}: PieChart3DProps) {
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);
  const [pinnedSlice, setPinnedSlice] = useState<string | null>(null);

  const total = data.reduce((sum, d) => sum + d.value, 0);

  // 3D Isometric Ellipse Settings matching Google Charts is3D (responsive to container width)
  const cx = width / 2;
  const cy = 135;
  const rx = Math.min(145, Math.max(95, Math.round(width * 0.32)));
  const ry = Math.round(rx * 0.54);
  const depth = Math.round(Math.min(25, Math.max(18, rx * 0.18)));

  // Starting orientation: CLEANING starts at -0.15 rad (-27°)
  let currentAngle = -Math.PI * 0.15;

  const buildFullEllipse = (rxVal: number, ryVal: number) =>
    `M ${(cx - rxVal).toFixed(2)} ${cy.toFixed(2)} A ${rxVal.toFixed(2)} ${ryVal.toFixed(2)} 0 1 1 ${(cx + rxVal).toFixed(2)} ${cy.toFixed(2)} A ${rxVal.toFixed(2)} ${ryVal.toFixed(2)} 0 1 1 ${(cx - rxVal).toFixed(2)} ${cy.toFixed(2)}`;

  const slices = total <= 0 ? [] : data.map((d) => {
    const isFullCircle = data.length === 1 || d.value / total >= 0.9999;
    const sliceAngle = (d.value / total) * 2 * Math.PI;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;
    currentAngle = endAngle;

    const midAngle = (startAngle + endAngle) / 2;
    const haloPaddingX = 11;
    const haloPaddingY = 6;
    const steps = 24;

    let topPath: string;
    let haloTopPath: string;
    let haloArcOutline: string;
    let rimPath: string;
    let haloRimPath: string;
    let lx: number;
    let ly: number;
    let hoverDx: number;
    let hoverDy: number;

    if (isFullCircle) {
      topPath = `${buildFullEllipse(rx, ry)} Z`;
      haloTopPath = `${buildFullEllipse(rx + haloPaddingX, ry + haloPaddingY)} Z`;
      haloArcOutline = `${buildFullEllipse(rx + haloPaddingX, ry + haloPaddingY)} Z`;

      const rimPtsTop: { x: number; y: number }[] = [];
      const rimPtsBot: { x: number; y: number }[] = [];
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI;
        const x = cx + rx * Math.cos(a);
        const y = cy + ry * Math.sin(a);
        rimPtsTop.push({ x, y });
        rimPtsBot.push({ x, y: y + depth });
      }
      rimPath = `M ${rimPtsTop[0].x.toFixed(2)} ${rimPtsTop[0].y.toFixed(2)} `;
      for (let i = 1; i <= steps; i++) {
        rimPath += `L ${rimPtsTop[i].x.toFixed(2)} ${rimPtsTop[i].y.toFixed(2)} `;
      }
      for (let i = steps; i >= 0; i--) {
        rimPath += `L ${rimPtsBot[i].x.toFixed(2)} ${rimPtsBot[i].y.toFixed(2)} `;
      }
      rimPath += 'Z';

      haloRimPath = `M ${(cx + rx + haloPaddingX).toFixed(2)} ${cy.toFixed(2)} `;
      for (let i = 1; i <= steps; i++) {
        const a = (i / steps) * Math.PI;
        haloRimPath += `L ${(cx + (rx + haloPaddingX) * Math.cos(a)).toFixed(2)} ${(cy + (ry + haloPaddingY) * Math.sin(a)).toFixed(2)} `;
      }
      for (let i = steps; i >= 0; i--) {
        const a = (i / steps) * Math.PI;
        haloRimPath += `L ${(cx + (rx + haloPaddingX) * Math.cos(a)).toFixed(2)} ${(cy + (ry + haloPaddingY) * Math.sin(a) + depth).toFixed(2)} `;
      }
      haloRimPath += 'Z';

      lx = cx;
      ly = cy;
      hoverDx = 0;
      hoverDy = -4;
    } else {
      const x1 = cx + rx * Math.cos(startAngle);
      const y1 = cy + ry * Math.sin(startAngle);
      const x2 = cx + rx * Math.cos(endAngle);
      const y2 = cy + ry * Math.sin(endAngle);
      const largeArc = sliceAngle > Math.PI ? 1 : 0;

      // Top surface path
      topPath = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rx} ${ry} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;

      // Outer Aura Ribbon (Halo) matching Google Charts 3D hover highlight
      const hx1_out = cx + (rx + haloPaddingX) * Math.cos(startAngle);
      const hy1_out = cy + (ry + haloPaddingY) * Math.sin(startAngle);
      const hx2_out = cx + (rx + haloPaddingX) * Math.cos(endAngle);
      const hy2_out = cy + (ry + haloPaddingY) * Math.sin(endAngle);

      // Halo surface: crescent ribbon hugging the curved rim
      haloTopPath = `M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${hx1_out.toFixed(2)} ${hy1_out.toFixed(2)} A ${(rx + haloPaddingX).toFixed(2)} ${(ry + haloPaddingY).toFixed(2)} 0 ${largeArc} 1 ${hx2_out.toFixed(2)} ${hy2_out.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)} A ${rx} ${ry} 0 ${largeArc} 0 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;

      // Outer edge stroke path for clean glow outline
      haloArcOutline = `M ${hx1_out.toFixed(2)} ${hy1_out.toFixed(2)} A ${(rx + haloPaddingX).toFixed(2)} ${(ry + haloPaddingY).toFixed(2)} 0 ${largeArc} 1 ${hx2_out.toFixed(2)} ${hy2_out.toFixed(2)}`;

      // 3D Cylinder Side Rim
      const rimPointsTop: { x: number; y: number }[] = [];
      const rimPointsBottom: { x: number; y: number }[] = [];

      for (let i = 0; i <= steps; i++) {
        const a = startAngle + (i / steps) * sliceAngle;
        const x = cx + rx * Math.cos(a);
        const y = cy + ry * Math.sin(a);
        rimPointsTop.push({ x, y });
        rimPointsBottom.push({ x, y: y + depth });
      }

      rimPath = `M ${rimPointsTop[0].x.toFixed(2)} ${rimPointsTop[0].y.toFixed(2)} `;
      for (let i = 1; i <= steps; i++) {
        rimPath += `L ${rimPointsTop[i].x.toFixed(2)} ${rimPointsTop[i].y.toFixed(2)} `;
      }
      rimPath += `L ${rimPointsBottom[steps].x.toFixed(2)} ${rimPointsBottom[steps].y.toFixed(2)} `;
      for (let i = steps - 1; i >= 0; i--) {
        rimPath += `L ${rimPointsBottom[i].x.toFixed(2)} ${rimPointsBottom[i].y.toFixed(2)} `;
      }
      rimPath += 'Z';

      // 3D Rim Side Aura on hover
      haloRimPath = `M ${hx1_out.toFixed(2)} ${hy1_out.toFixed(2)} `;
      for (let i = 1; i <= steps; i++) {
        const a = startAngle + (i / steps) * sliceAngle;
        const hx = cx + (rx + haloPaddingX) * Math.cos(a);
        const hy = cy + (ry + haloPaddingY) * Math.sin(a);
        haloRimPath += `L ${hx.toFixed(2)} ${hy.toFixed(2)} `;
      }
      for (let i = steps; i >= 0; i--) {
        const a = startAngle + (i / steps) * sliceAngle;
        const hx = cx + (rx + haloPaddingX) * Math.cos(a);
        const hy = cy + (ry + haloPaddingY) * Math.sin(a) + depth;
        haloRimPath += `L ${hx.toFixed(2)} ${hy.toFixed(2)} `;
      }
      haloRimPath += 'Z';

      // Direct slice label placement
      const labelRadius = 0.65;
      lx = cx + rx * labelRadius * Math.cos(midAngle);
      ly = cy + ry * labelRadius * Math.sin(midAngle);

      // Pop-out radial vector on hover
      const hoverDistance = 14;
      hoverDx = hoverDistance * Math.cos(midAngle);
      hoverDy = hoverDistance * (ry / rx) * Math.sin(midAngle);
    }

    const pctNumber = (d.value / total) * 100;
    const showLabel = pctNumber >= 8.0;

    return {
      ...d,
      startAngle,
      endAngle,
      midAngle,
      topPath,
      haloTopPath,
      haloArcOutline,
      haloRimPath,
      rimPath,
      lx,
      ly,
      hoverDx,
      hoverDy,
      pctNumber,
      showLabel,
    };
  });

  // Currently active slice (either pinned by click or hovered)
  const currentActiveName = hoveredSlice || pinnedSlice;
  const active = slices.find((s) => s.name === currentActiveName);

  // Compute tooltip position dynamically adjacent to active slice
  let tooltipX = 20;
  let tooltipY = 20;
  let tooltipWidth = 140;
  const tooltipHeight = 46;

  if (active) {
    const textLen = Math.max(active.name.length, (active.formatted + ' (' + active.percentage + ')').length);
    tooltipWidth = Math.max(130, textLen * 7.5 + 24);

    const normMid = ((active.midAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const isLeftSide = normMid > Math.PI * 0.45 && normMid < Math.PI * 1.55;

    if (isLeftSide) {
      tooltipX = active.lx - tooltipWidth - 25;
      tooltipY = active.ly - 20;
    } else {
      tooltipX = active.lx + 25;
      tooltipY = active.ly - 20;
    }

    // Boundary constraints within SVG
    if (tooltipX < 8) tooltipX = 8;
    if (tooltipX + tooltipWidth > width - 8) tooltipX = width - tooltipWidth - 8;
    if (tooltipY < 10) tooltipY = 10;
    if (tooltipY + tooltipHeight > 275) tooltipY = 275 - tooltipHeight;
  }

  const handleSliceClick = (sliceName: string) => {
    setPinnedSlice((prev) => (prev === sliceName ? null : sliceName));
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: `${width}px`,
        margin: '0 auto',
        userSelect: 'none',
      }}
      onMouseLeave={() => {
        setHoveredSlice(null);
      }}
    >
      <h3
        style={{
          fontSize: '13px',
          fontWeight: 700,
          color: '#1a365d',
          marginBottom: '6px',
          textAlign: 'center',
          letterSpacing: '0.2px',
        }}
      >
        {title}
      </h3>

      {/* SVG Canvas for 3D Pie Chart with generous height so it never overlaps legend */}
      <div style={{ position: 'relative', width: '100%', height: '280px' }}>
        <svg
          viewBox={`0 0 ${width} 280`}
          style={{ width: '100%', height: '100%', overflow: 'visible', display: 'block' }}
        >
          <defs>
            {/* 3D Drop Shadow */}
            <filter id={`pie3dShadow-${title.replace(/\s+/g, '')}`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="10" stdDeviation="6" floodOpacity="0.25" floodColor="#000000" />
            </filter>
            {/* Tooltip Shadow */}
            <filter id="tooltipBoxShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.25" floodColor="#000000" />
            </filter>
          </defs>

          {/* 1. LAYER 1: 3D Side Walls (Cylinder Depth) */}
          <g filter={`url(#pie3dShadow-${title.replace(/\s+/g, '')})`}>
            {slices.map((s) => {
              const isHovered = currentActiveName === s.name;
              const transform = isHovered
                ? `translate(${s.hoverDx.toFixed(1)}, ${s.hoverDy.toFixed(1)})`
                : 'translate(0, 0)';

              return (
                <g
                  key={`rim-${s.name}`}
                  style={{
                    transform,
                    transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={() => setHoveredSlice(s.name)}
                  onClick={() => handleSliceClick(s.name)}
                >
                  <path
                    d={s.rimPath}
                    fill={s.darkColor}
                    stroke={s.darkColor}
                    strokeWidth="0.5"
                  />
                </g>
              );
            })}
          </g>

          {/* 2. LAYER 2: Translucent Aura / Halo on Hover matching user screenshot */}
          {slices.map((s) => {
            const isHovered = currentActiveName === s.name;
            if (!isHovered) return null;

            return (
              <g
                key={`halo-${s.name}`}
                style={{
                  transform: `translate(${s.hoverDx.toFixed(1)}, ${s.hoverDy.toFixed(1)})`,
                  transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)',
                  pointerEvents: 'none',
                }}
              >
                {/* 3D halo rim drop */}
                <path
                  d={s.haloRimPath}
                  fill={s.darkColor}
                  fillOpacity="0.25"
                />
                {/* Top face halo crescent */}
                <path
                  d={s.haloTopPath}
                  fill={s.color}
                  fillOpacity="0.38"
                />
                {/* Outer crisp glow boundary stroke */}
                <path
                  d={s.haloArcOutline}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.5"
                  strokeOpacity="0.75"
                />
              </g>
            );
          })}

          {/* 3. LAYER 3: Top Pie Slices */}
          {slices.map((s) => {
            const isHovered = currentActiveName === s.name;
            const transform = isHovered
              ? `translate(${s.hoverDx.toFixed(1)}, ${s.hoverDy.toFixed(1)})`
              : 'translate(0, 0)';

            return (
              <g
                key={`top-${s.name}`}
                style={{
                  transform,
                  transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)',
                  cursor: 'pointer',
                }}
                onMouseEnter={() => setHoveredSlice(s.name)}
                onClick={() => handleSliceClick(s.name)}
              >
                <path
                  d={s.topPath}
                  fill={s.color}
                  stroke="#ffffff"
                  strokeWidth={isHovered ? '2' : '1'}
                />

                {/* Direct slice labels matching screenshot */}
                {s.showLabel && (
                  <text
                    x={s.lx}
                    y={s.ly}
                    fill="#ffffff"
                    fontSize={s.pctNumber > 30 ? '13' : '11'}
                    fontWeight="800"
                    textAnchor="middle"
                    dominantBaseline="central"
                    style={{
                      pointerEvents: 'none',
                      textShadow: '0 1px 3px rgba(0,0,0,0.85)',
                    }}
                  >
                    {s.formatted}
                  </text>
                )}
              </g>
            );
          })}

          {/* 4. LAYER 4: Native SVG Tooltip matching user screenshot */}
          {active && (
            <g
              transform={`translate(${tooltipX.toFixed(1)}, ${tooltipY.toFixed(1)})`}
              style={{ pointerEvents: 'none', transition: 'transform 0.12s ease-out' }}
              filter="url(#tooltipBoxShadow)"
            >
              <rect
                x="0"
                y="0"
                width={tooltipWidth}
                height={tooltipHeight}
                rx="3"
                ry="3"
                fill="#ffffff"
                stroke="#a0aec0"
                strokeWidth="1"
              />
              <text
                x="10"
                y="18"
                fill="#1a202c"
                fontSize="12"
                fontWeight="700"
                fontFamily="Roboto, -apple-system, sans-serif"
              >
                {active.name}
              </text>
              <text
                x="10"
                y="35"
                fill="#4a5568"
                fontSize="12"
                fontWeight="400"
                fontFamily="Roboto, -apple-system, sans-serif"
              >
                {active.formatted} ({active.percentage})
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* 5. LAYER 5: Interactive Legend displaying all categories directly without pagination */}
      <div
        style={{
          position: 'relative',
          zIndex: 20,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          width: '98%',
          margin: '4px auto 0 auto',
          fontSize: '11px',
          fontWeight: 600,
          color: '#2d3748',
          padding: '8px 10px',
          backgroundColor: '#ffffff',
          borderRadius: '4px',
          borderTop: '1px solid #e2e8f0',
        }}
      >
        {/* Display all categories directly */}
        <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
          {data.map((item) => {
            const isHovered = currentActiveName === item.name;
            return (
              <span
                key={item.name}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  backgroundColor: isHovered ? '#f1f5f9' : 'transparent',
                  transition: 'all 0.15s ease',
                  border: isHovered ? `1.5px solid ${item.color}` : '1.5px solid transparent',
                }}
                onMouseEnter={() => setHoveredSlice(item.name)}
                onMouseLeave={() => setHoveredSlice(null)}
                onClick={() => handleSliceClick(item.name)}
                title={`Click or hover to highlight ${item.name}`}
              >
                <span
                  style={{
                    width: '9px',
                    height: '9px',
                    backgroundColor: item.color,
                    borderRadius: '50%',
                    display: 'inline-block',
                    boxShadow: isHovered ? `0 0 5px ${item.color}` : 'none',
                  }}
                />
                <span style={{ fontWeight: isHovered ? 800 : 600, color: isHovered ? '#0f172a' : '#334155' }}>
                  {item.name}
                </span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Complete Category Value Breakdown written below chart (satisfying "must display whatever thing in taking in chart must be written below it") */}
      <div
        style={{
          marginTop: '8px',
          padding: '8px 12px',
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '6px',
          fontSize: '11px',
          color: '#475569',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
          <span style={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: 800, color: '#64748b', letterSpacing: '0.4px' }}>
            All Categories in Chart ({data.length})
          </span>
          {pinnedSlice && (
            <button
              type="button"
              onClick={() => setPinnedSlice(null)}
              style={{
                background: 'none',
                border: 'none',
                color: '#dc2626',
                fontSize: '10px',
                fontWeight: 600,
                cursor: 'pointer',
                padding: '0 4px',
              }}
            >
              Reset Pin ✕
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', width: '100%' }}>
          {data.map((item) => {
            const isHovered = currentActiveName === item.name;
            return (
              <div
                key={item.name}
                style={{
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  backgroundColor: isHovered ? '#ffffff' : '#ffffff',
                  border: isHovered ? `1.5px solid ${item.color}` : '1px solid #e2e8f0',
                  boxShadow: isHovered ? `0 2px 6px ${item.color}33` : '0 1px 2px rgba(0,0,0,0.04)',
                  fontSize: '11px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={() => setHoveredSlice(item.name)}
                onMouseLeave={() => setHoveredSlice(null)}
                onClick={() => handleSliceClick(item.name)}
                title="Hover or click to highlight on chart"
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: item.color,
                    display: 'inline-block',
                  }}
                />
                <strong style={{ color: isHovered ? '#0f172a' : '#334155', fontWeight: 700 }}>
                  {item.name}:
                </strong>
                <span style={{ color: '#0f172a', fontWeight: 600 }}>
                  {item.formatted}
                </span>
                <span style={{ color: '#64748b', fontSize: '10px' }}>
                  ({item.percentage})
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
