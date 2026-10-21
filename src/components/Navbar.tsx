"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useDealer } from '@/context/DealerContext';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const pathname = usePathname();
  const { dealerId, setDealerId, dealers } = useDealer();
  const { user, logout, isAuthenticated } = useAuth();

  if (pathname === '/auth' || pathname === '/login' || pathname === '/signup') {
    return null;
  }

  return (
    <header className="site-header">
      <div className="header-left">
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', marginRight: '8px' }}>
          <span style={{ fontSize: '17px', fontWeight: 900, letterSpacing: '0.5px', color: '#ffffff' }}>
            NEXIMET
          </span>
        </Link>

        <select
          className="dealer-select"
          value={dealerId}
          onChange={(e) => setDealerId(e.target.value)}
          aria-label="Select Rooftop Dealership"
        >
          {dealers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.id === '783' ? d.name : `\u00A0\u00A0${d.name}`}
            </option>
          ))}
        </select>

        <nav className="header-nav">
          <Link href="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
            Home
          </Link>

          {/* Service Dropdown */}
          <div className="nav-item-dropdown">
            <span className={`nav-link ${pathname.startsWith('/service') ? 'active' : ''}`}>
              Service <span style={{ fontSize: '10px', marginLeft: '4px' }}>▼</span>
            </span>
            <div className="dropdown-menu">
              <Link href="/service/technician-performance" className="dropdown-item">
                Technician Performance
              </Link>
              <Link href="/service/non-prod-analysis" className="dropdown-item">
                Non-Prod Analysis
              </Link>
              <Link href="/service/dept-labour" className="dropdown-item">
                Dept Labour Performance
              </Link>
              <Link href="/service/tech-wip" className="dropdown-item" style={{ background: pathname === '/service/tech-wip' ? '#1e75b7' : '' }}>
                Tech WIP Hours
              </Link>
              <Link href="/service/open-ro" className="dropdown-item">
                Open RO Report
              </Link>
              <Link href="/service/open-wty-analysis" className="dropdown-item">
                Open Wty Analysis
              </Link>
              <Link href="/service/advisor-reports" className="dropdown-item" style={{ background: pathname === '/service/advisor-reports' ? '#1e75b7' : '' }}>
                Advisor Performance
              </Link>
            </div>
          </div>

          {/* Parts Dropdown */}
          <div className="nav-item-dropdown">
            <span className={`nav-link ${pathname.startsWith('/parts') ? 'active' : ''}`}>
              Parts <span style={{ fontSize: '10px', marginLeft: '4px' }}>▼</span>
            </span>
            <div className="dropdown-menu">
              <Link
                href="/parts/dept-performance"
                className="dropdown-item"
                style={{ background: pathname === '/parts/dept-performance' ? '#1e75b7' : '' }}
              >
                Department Performance
              </Link>
              <Link
                href="/parts/franchise-performance"
                className="dropdown-item"
                style={{ background: pathname === '/parts/franchise-performance' ? '#1e75b7' : '' }}
              >
                Franchise Performance
              </Link>
              <Link
                href="/parts/pending-invs"
                className="dropdown-item"
                style={{ background: pathname === '/parts/pending-invs' ? '#1e75b7' : '' }}
              >
                Pending Invoices
              </Link>
              <Link
                href="/parts/customer-sales"
                className="dropdown-item"
                style={{ background: pathname === '/parts/customer-sales' ? '#1e75b7' : '' }}
              >
                Customer Sales Analysis
              </Link>
              <Link
                href="/parts/inventory-analysis"
                className="dropdown-item"
                style={{ background: pathname === '/parts/inventory-analysis' ? '#1e75b7' : '' }}
              >
                Inventory Analysis
              </Link>
            </div>
          </div>
        </nav>
      </div>

      <div className="header-right">
        {isAuthenticated && user ? (
          <>
            <div className="user-badge" title={`${user.email} (${user.dealership || 'Booran Motors'})`}>
              <span>👤</span>
              <span style={{ fontWeight: 700 }}>{user.name}</span>
              <span
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  fontSize: '9px',
                  padding: '2px 6px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  letterSpacing: '0.5px',
                  marginLeft: '4px',
                }}
              >
                {user.role}
              </span>
            </div>
            <button
              type="button"
              className="btn-secondary"
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#fee2e2',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                padding: '4px 10px',
                fontSize: '11px',
                fontWeight: 600,
                borderRadius: '4px',
                cursor: 'pointer',
              }}
              onClick={logout}
              title="Sign Out of Neximet"
            >
              Sign Out
            </button>
          </>
        ) : (
          <Link
            href="/auth"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 14px',
              fontSize: '11px',
              fontWeight: 700,
              backgroundColor: '#3fa9f5',
              color: '#ffffff',
              borderRadius: '4px',
              textDecoration: 'none',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            }}
          >
            <span>🔐</span>
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
