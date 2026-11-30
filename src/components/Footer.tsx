"use client";

import React from 'react';
import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();

  if (pathname === '/auth' || pathname === '/login' || pathname === '/signup') {
    return null;
  }

  return (
    <footer className="site-footer">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ fontWeight: 800, fontSize: '15px', color: '#2c5e9e', letterSpacing: '-0.5px' }}>
          Dealer Portal <span style={{ fontSize: '11px', fontWeight: 400, color: '#718096' }}>Automotive Insights</span>
        </div>
      </div>

      <ul className="footer-links">
        <li><a href="#remote" onClick={(e) => { e.preventDefault(); alert('Remote Support channel active'); }}>Remote Support</a></li>
        <li><a href="#help" onClick={(e) => { e.preventDefault(); alert('Documentation and Help Guide available'); }}>Help</a></li>
        <li><a href="#contact" onClick={(e) => { e.preventDefault(); alert('Support team contact: support@dealerportal.local'); }}>Contact</a></li>
        <li>&copy; Copyright 2026 Automotive Performance Reporting. All rights reserved.</li>
      </ul>
    </footer>
  );
}
