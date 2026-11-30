"use client";

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useDealer } from '@/context/DealerContext';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const pathname = usePathname();
  const { dealerId, setDealerId, dealers } = useDealer();
  const { user, logout, isAuthenticated } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'service' | 'parts' | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setSettingsOpen(false);
    setOpenDropdown(null);
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (pathname === '/auth' || pathname === '/login' || pathname === '/signup') {
    return null;
  }

  return (
    <header className="site-header">
      <div className="header-left">
        <Link
          href="/"
          style={{
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            marginRight: '8px',
          }}
        >
          <span
            style={{
              fontSize: '17px',
              fontWeight: 900,
              letterSpacing: '0.5px',
              color: '#ffffff',
            }}
          >
            DEALER PORTAL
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

        <nav className="header-nav" ref={navRef}>
          <Link href="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
            Home
          </Link>

          {/* Service Dropdown */}
          <div className={`nav-item-dropdown ${openDropdown === 'service' ? 'open' : ''}`}>
            <button
              type="button"
              className={`nav-link ${pathname.startsWith('/service') ? 'active' : ''}`}
              aria-expanded={openDropdown === 'service'}
              onClick={() => setOpenDropdown((prev) => (prev === 'service' ? null : 'service'))}
            >
              Service <span style={{ fontSize: '10px', marginLeft: '4px' }}>▼</span>
            </button>
            <div className={`dropdown-menu ${openDropdown === 'service' ? 'open' : ''}`}>
              <Link href="/service/technician-performance" className="dropdown-item" onClick={() => setOpenDropdown(null)}>
                Technician Performance
              </Link>
              <Link href="/service/non-prod-analysis" className="dropdown-item" onClick={() => setOpenDropdown(null)}>
                Non-Prod Analysis
              </Link>
              <Link href="/service/dept-labour" className="dropdown-item" onClick={() => setOpenDropdown(null)}>
                Dept Labour Performance
              </Link>
              <Link
                href="/service/tech-wip"
                className="dropdown-item"
                style={{ background: pathname === '/service/tech-wip' ? '#1e75b7' : '' }}
                onClick={() => setOpenDropdown(null)}
              >
                Tech WIP Hours
              </Link>
              <Link href="/service/open-ro" className="dropdown-item" onClick={() => setOpenDropdown(null)}>
                Open RO Report
              </Link>
              <Link href="/service/open-wty-analysis" className="dropdown-item" onClick={() => setOpenDropdown(null)}>
                Open Wty Analysis
              </Link>
              <Link
                href="/service/advisor-reports"
                className="dropdown-item"
                style={{ background: pathname === '/service/advisor-reports' ? '#1e75b7' : '' }}
                onClick={() => setOpenDropdown(null)}
              >
                Advisor Performance
              </Link>
            </div>
          </div>

          {/* Parts Dropdown */}
          <div className={`nav-item-dropdown ${openDropdown === 'parts' ? 'open' : ''}`}>
            <button
              type="button"
              className={`nav-link ${pathname.startsWith('/parts') ? 'active' : ''}`}
              aria-expanded={openDropdown === 'parts'}
              onClick={() => setOpenDropdown((prev) => (prev === 'parts' ? null : 'parts'))}
            >
              Parts <span style={{ fontSize: '10px', marginLeft: '4px' }}>▼</span>
            </button>
            <div className={`dropdown-menu ${openDropdown === 'parts' ? 'open' : ''}`}>
              <Link
                href="/parts/dept-performance"
                className="dropdown-item"
                style={{ background: pathname === '/parts/dept-performance' ? '#1e75b7' : '' }}
                onClick={() => setOpenDropdown(null)}
              >
                Department Performance
              </Link>
              <Link
                href="/parts/franchise-performance"
                className="dropdown-item"
                style={{ background: pathname === '/parts/franchise-performance' ? '#1e75b7' : '' }}
                onClick={() => setOpenDropdown(null)}
              >
                Franchise Performance
              </Link>
              <Link
                href="/parts/pending-invs"
                className="dropdown-item"
                style={{ background: pathname === '/parts/pending-invs' ? '#1e75b7' : '' }}
                onClick={() => setOpenDropdown(null)}
              >
                Pending Invoices
              </Link>
              <Link
                href="/parts/customer-sales"
                className="dropdown-item"
                style={{ background: pathname === '/parts/customer-sales' ? '#1e75b7' : '' }}
                onClick={() => setOpenDropdown(null)}
              >
                Customer Sales Analysis
              </Link>
              <Link
                href="/parts/inventory-analysis"
                className="dropdown-item"
                style={{ background: pathname === '/parts/inventory-analysis' ? '#1e75b7' : '' }}
                onClick={() => setOpenDropdown(null)}
              >
                Inventory Analysis
              </Link>
            </div>
          </div>
        </nav>
      </div>

      <div className="header-right">
        {isAuthenticated && user ? (
          <div className="settings-menu-wrapper" ref={dropdownRef}>
            <button
              type="button"
              className={`settings-gear-btn ${
                pathname.startsWith('/settings') || settingsOpen ? 'active' : ''
              }`}
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-expanded={settingsOpen}
              aria-haspopup="menu"
              title={`${user.name} (${user.email}) — Settings`}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
              </svg>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {settingsOpen && (
              <div className="settings-dropdown-card" role="menu">
                <Link
                  href="/settings/dealer"
                  className="settings-dropdown-header"
                  onClick={() => setSettingsOpen(false)}
                >
                  <span style={{ fontStyle: 'italic', fontWeight: 600, color: '#1e293b' }}>
                    {user.name}
                  </span>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      color: '#2c5e9e',
                      background: '#eaf2fb',
                      padding: '1px 6px',
                      borderRadius: '10px',
                    }}
                  >
                    {user.role}
                  </span>
                </Link>

                <Link
                  href="/settings/dealer"
                  className={`settings-dropdown-item ${
                    pathname === '/settings/dealer' ? 'active' : ''
                  }`}
                  onClick={() => setSettingsOpen(false)}
                >
                  <span className="settings-dropdown-icon" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                      <polyline points="17 21 17 13 7 13 7 21" />
                      <polyline points="7 3 7 8 15 8" />
                    </svg>
                  </span>
                  <span>Dealer Settings</span>
                </Link>

                <Link
                  href="/settings/service"
                  className={`settings-dropdown-item ${
                    pathname === '/settings/service' ? 'active' : ''
                  }`}
                  onClick={() => setSettingsOpen(false)}
                >
                  <span className="settings-dropdown-icon" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  </span>
                  <span>Service Settings</span>
                </Link>

                <Link
                  href="/settings/parts"
                  className={`settings-dropdown-item ${
                    pathname === '/settings/parts' ? 'active' : ''
                  }`}
                  onClick={() => setSettingsOpen(false)}
                >
                  <span className="settings-dropdown-icon" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  </span>
                  <span>Parts Settings</span>
                </Link>

                <div className="settings-dropdown-divider" />

                <button
                  type="button"
                  className="settings-dropdown-item settings-dropdown-logout"
                  onClick={() => {
                    setSettingsOpen(false);
                    logout();
                  }}
                >
                  <span className="settings-dropdown-icon" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                  </span>
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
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
