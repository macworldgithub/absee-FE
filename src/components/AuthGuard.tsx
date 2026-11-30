"use client";

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublicPage = pathname === '/auth' || pathname === '/login' || pathname === '/signup';

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isPublicPage) {
      router.replace('/auth');
    }
  }, [isLoading, isAuthenticated, isPublicPage, router]);

  // If loading auth state on a protected route, show sleek loading indicator
  if (isLoading && !isPublicPage) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0f172a',
          color: '#ffffff',
          fontFamily: "'Segoe UI', Roboto, sans-serif",
        }}
      >
        <div style={{ fontSize: '24px', fontWeight: 900, letterSpacing: '1px', marginBottom: '16px' }}>
          DEALER PORTAL
        </div>
        <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="spinner" style={{ width: '14px', height: '14px' }} />
          Verifying secure enterprise session...
        </div>
      </div>
    );
  }

  // Prevent flash of protected content before redirect completes
  if (!isLoading && !isAuthenticated && !isPublicPage) {
    return null;
  }

  return <>{children}</>;
}
