"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useDealer } from '@/context/DealerContext';
import { settingsFetch } from '@/lib/settingsApi';
import TechPerfTab from '@/components/settings/service/TechPerfTab';
import OpenWtyTab from '@/components/settings/service/OpenWtyTab';
import AdvisorPerfTab from '@/components/settings/service/AdvisorPerfTab';
import ServiceDailyEmailTab from '@/components/settings/service/ServiceDailyEmailTab';

type ServiceTabKey = 'tech' | 'wty' | 'advisor' | 'email';

export default function ServiceSettingsPage() {
  const { dealerId, setDealerId, dealerName, dealers, isGroup } = useDealer();
  const [activeTab, setActiveTab] = useState<ServiceTabKey>('tech');
  const [serviceData, setServiceData] = useState<any>(null);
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
      const res = await settingsFetch<{ service: any }>(`/settings/service/${dealerId}`);
      setServiceData(res.service || {});
    } catch (err: any) {
      showToast('error', err.message || 'Failed to load service settings');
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
      const res = await settingsFetch<{ service: any }>(`/settings/service/${dealerId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setServiceData(res.service);
      showToast('success', successMsg);
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save service settings');
    } finally {
      setSaving(false);
    }
  };

  const handleResort = async () => {
    setSaving(true);
    try {
      const res = await settingsFetch<{ service: any; message: string }>(
        `/settings/service/${dealerId}/resort`,
        { method: 'POST' },
      );
      setServiceData(res.service);
      showToast('success', res.message || 'Categories re-sorted');
    } catch (err: any) {
      showToast('error', err.message || 'Failed to re-sort categories');
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async (reportKey: string, recipientEmail: string) => {
    try {
      const res = await settingsFetch<{ message: string }>(
        `/settings/service/${dealerId}/test-email`,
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
            Service Configuration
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
        <div>
          <h1 className="settings-page-title">Service Settings — {dealerName}</h1>
        </div>
      </div>

      {/* 4 Sub-Tabs */}
      <div className="tabs-container">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'tech' ? 'active' : ''}`}
          onClick={() => setActiveTab('tech')}
        >
          Tech Perf Config
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'wty' ? 'active' : ''}`}
          onClick={() => setActiveTab('wty')}
        >
          Open Wty Analysis Config
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'advisor' ? 'active' : ''}`}
          onClick={() => setActiveTab('advisor')}
        >
          Advisor Perf Config
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'email' ? 'active' : ''}`}
          onClick={() => setActiveTab('email')}
        >
          Daily Email Setup
        </button>
      </div>

      {loading || !serviceData ? (
        <div className="settings-card" style={{ padding: '28px', color: '#64748b' }}>
          Loading service configuration for {dealerName}...
        </div>
      ) : (
        <>
          {activeTab === 'tech' && (
            <TechPerfTab
              service={serviceData}
              saving={saving}
              onSavePatch={handleSavePatch}
              onResort={handleResort}
            />
          )}
          {activeTab === 'wty' && (
            <OpenWtyTab service={serviceData} onSavePatch={handleSavePatch} />
          )}
          {activeTab === 'advisor' && (
            <AdvisorPerfTab
              service={serviceData}
              saving={saving}
              onSavePatch={handleSavePatch}
            />
          )}
          {activeTab === 'email' && (
            <ServiceDailyEmailTab
              service={serviceData}
              saving={saving}
              onSavePatch={handleSavePatch}
              onTestEmail={handleTestEmail}
            />
          )}
        </>
      )}
    </div>
  );
}

