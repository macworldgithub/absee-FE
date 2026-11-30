import type { Metadata, Viewport } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

import { DealerProvider } from '@/context/DealerContext';
import { AuthProvider } from '@/context/AuthContext';
import AuthGuard from '@/components/AuthGuard';

export const metadata: Metadata = {
  title: 'Neximet Automotive Performance Reporting',
  description: 'Automotive Dealer Performance Reporting & Analytics',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <AuthProvider>
          <AuthGuard>
            <DealerProvider>
              <Navbar />
              <main style={{ flex: 1, width: '100%', minWidth: 0 }}>{children}</main>
              <Footer />
            </DealerProvider>
          </AuthGuard>
        </AuthProvider>
      </body>
    </html>
  );
}
