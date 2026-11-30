"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useDealer } from '@/context/DealerContext';
import { settingsFetch } from '@/lib/settingsApi';
import PartsSalesTab from '@/components/settings/parts/PartsSalesTab';
import PartsInventoryTab from '@/components/settings/parts/PartsInventoryTab';
import PartsDailyEmailTab from '@/components/settings/parts/PartsDailyEmailTab';
import WebStoreTab from '@/components/settings/parts/WebStoreTab';

type PartsTabKey = 'sales' | 'inventory' | 'email' | 'webstore';

export default function PartsSettingsPage() {
  const { dealerId, setDealerId, dealerName, dealers, isGroup } = useDealer();
  const [activeTab, setActiveTab] = useState<PartsTabKey>('sales');
  const [partsData, setPartsData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadSettings = useCallback(async () => {
    if (isGroup) return;
    setLoading(true);
    try {
      const res = await settingsFetch<{ parts: any }>(`/settings/parts/${dealerId}`);
      setPartsData(res.parts || {});
    } catch (err: any) {
      showToast('error', err.message || 'Failed to load parts settings');
    } finally {
      setLoading(false);
    }
  }, [dealerId, isGroup, showToast]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSavePatch = async (patch: Record<string, any>, successMsg = 'Settings saved') => {
    setSaving(true);
    try {
      const res = await settingsFetch<{ parts: any }>(`/settings/parts/${dealerId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setPartsData(res.parts);
      showToast('success', successMsg);
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save parts settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async (reportKey: string, recipientEmail: string) => {
    try {
      const res = await settingsFetch<{ message: string }>(
        `/settings/parts/${dealerId}/test-email`,
        {
          method: 'POST',
          body: JSON.stringify({ reportKey, recipientEmail }),
        },
      );
      showToast('success', res.message);
    } catch (err: any) {
      showToast('error', err.message || 'Failed to queue test email');
    }
  };

  if (isGroup) {
    const individualDealers = dealers.filter((d) => d.id !== '783');
    return (
      <div className="settings-page-container">
        <div className="settings-card" style={{ textAlign: 'center', padding: '40px 24px' }}>
          <h1 className="settings-page-title" style={{ marginBottom: '10px' }}>
            Parts Configuration
          </h1>
          <p style={{ fontSize: '14px', color: '#475569', marginBottom: '20px' }}>
            Select a dealer from the list to edit individual site settings.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {individualDealers.map((d) => (
              <button
                key={d.id}
                type="button"
                className="settings-save-btn"
                onClick={() => setDealerId(d.id)}
              >
                Configure {d.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-page-container">
      {toast && <div className={`settings-toast ${toast.type}`}>{toast.text}</div>}

      <div className="settings-page-header">
        <h1 className="settings-page-title">Parts Settings — {dealerName}</h1>
      </div>

      {/* 4 Sub-Tabs */}
      <div className="tabs-container">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'sales' ? 'active' : ''}`}
          onClick={() => setActiveTab('sales')}
        >
          Parts Sales Config
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          Parts Inventory Config
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'email' ? 'active' : ''}`}
          onClick={() => setActiveTab('email')}
        >
          Daily Email Setup
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'webstore' ? 'active' : ''}`}
          onClick={() => setActiveTab('webstore')}
        >
          Web Store Config
        </button>
      </div>

      {loading || !partsData ? (
        <div className="settings-card" style={{ padding: '28px', color: '#64748b' }}>
          Loading parts configuration for {dealerName}...
        </div>
      ) : (
        <>
          {activeTab === 'sales' && (
            <PartsSalesTab
              parts={partsData}
              saving={saving}
              onSavePatch={handleSavePatch}
            />
          )}
          {activeTab === 'inventory' && (
            <PartsInventoryTab
              parts={partsData}
              saving={saving}
              onSavePatch={handleSavePatch}
            />
          )}
          {activeTab === 'email' && (
            <PartsDailyEmailTab
              parts={partsData}
              saving={saving}
              onSavePatch={handleSavePatch}
              onTestEmail={handleTestEmail}
            />
          )}
          {activeTab === 'webstore' && (
            <WebStoreTab
              parts={partsData}
              saving={saving}
              onSavePatch={handleSavePatch}
            />
          )}
        </>
      )}
    </div>
  );
}

