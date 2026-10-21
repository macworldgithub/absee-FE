"use client";

import React, { useState, useRef, useEffect } from 'react';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';

interface ExportButtonProps {
  filename: string;
  getHeaders: () => string[];
  getRows: () => (string | number | null | undefined)[][];
  label?: string;
  variant?: 'primary' | 'secondary' | 'cyan';
  style?: React.CSSProperties;
}

export default function ExportButton({
  filename,
  getHeaders,
  getRows,
  label = 'DOWNLOAD TABLE | ▾',
  variant = 'cyan',
  style,
}: ExportButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExport = (type: 'csv' | 'xls') => {
    try {
      const headers = getHeaders();
      const rows = getRows();
      if (type === 'csv') {
        downloadCSV(filename, headers, rows);
      } else {
        downloadXLS(filename, headers, rows);
      }
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setOpen(false);
    }
  };

  const buttonBackground =
    variant === 'cyan' ? '#3fa9f5' : variant === 'primary' ? '#2563eb' : '#f1f5f9';
  const buttonColor = variant === 'secondary' ? '#334155' : '#ffffff';

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block', ...style }}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 14px',
          fontSize: '11px',
          fontWeight: 700,
          backgroundColor: buttonBackground,
          color: buttonColor,
          border: variant === 'secondary' ? '1px solid #cbd5e1' : 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          letterSpacing: '0.3px',
        }}
      >
        <span>{label}</span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            bottom: '100%',
            left: 0,
            marginBottom: '4px',
            backgroundColor: '#ffffff',
            borderRadius: '6px',
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.08)',
            minWidth: '150px',
            zIndex: 50,
            overflow: 'hidden',
          }}
        >
          <button
            type="button"
            onClick={() => handleExport('csv')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              padding: '9px 12px',
              fontSize: '12px',
              fontWeight: 600,
              color: '#1e293b',
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: '1px solid #f1f5f9',
              textAlign: 'left',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <span style={{ fontSize: '13px' }}>📥</span>
            <span>Export to CSV</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('xls')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              padding: '9px 12px',
              fontSize: '12px',
              fontWeight: 600,
              color: '#1e293b',
              backgroundColor: 'transparent',
              border: 'none',
              textAlign: 'left',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <span style={{ fontSize: '13px' }}>📊</span>
            <span>Export to XLS</span>
          </button>
        </div>
      )}
    </div>
  );
}
