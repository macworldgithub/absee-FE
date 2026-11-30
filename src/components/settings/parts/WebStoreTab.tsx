"use client";

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { FloppySaveIcon } from '../SettingsIcons';

interface WebStoreTabProps {
  parts: any;
  saving: boolean;
  onSavePatch: (patch: Record<string, any>, successMsg?: string) => Promise<void>;
}

export default function WebStoreTab({
  parts,
  saving,
  onSavePatch,
}: WebStoreTabProps) {
  const { user } = useAuth();
  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN';

  const [webStore, setWebStore] = useState<any>(
    parts.webStoreConfig || {
      integrationStatus: 'Inactive',
      storeUrl: '',
      consumerKey: '',
    },
  );
  const [editing, setEditing] = useState(false);

  React.useEffect(() => {
    setWebStore(
      parts.webStoreConfig || {
        integrationStatus: 'Inactive',
        storeUrl: '',
        consumerKey: '',
      },
    );
  }, [parts]);

  const isActive = webStore.integrationStatus === 'Active';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePatch({ webStoreConfig: webStore }, 'Updated WooCommerce Store Config');
    setEditing(false);
  };

  return (
    <div className="settings-card" style={{ maxWidth: '640px' }}>
      <h2 className="settings-section-title">WooCommerce Store Config</h2>
      <div className="table-wrapper" style={{ marginBottom: '14px' }}>
        <table className="report-table">
          <thead>
            <tr>
              <th>Config</th>
              <th>Setting</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ fontWeight: 700 }}>Integration Status</td>
              <td>
                <span
                  style={{
                    fontWeight: 700,
                    color: isActive ? '#16a34a' : '#dc2626',
                  }}
                >
                  {webStore.integrationStatus || 'Inactive'}
                </span>
              </td>
            </tr>
            {isActive && webStore.storeUrl && (
              <tr>
                <td style={{ fontWeight: 700 }}>Store URL</td>
                <td>{webStore.storeUrl}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!isActive && (
        <p style={{ fontSize: '12.5px', color: '#475569', marginBottom: '12px' }}>
          <a
            href="https://www.absee.net.au/wp/parts-reporting-enquiry/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#2563eb', textDecoration: 'underline', fontWeight: 600 }}
          >
            Contact your system administrator to have this feature activated today
          </a>
        </p>
      )}

      {isAdmin && !editing && (
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setEditing(true)}
        >
          Configure Web Store Integration
        </button>
      )}

      {isAdmin && editing && (
        <form
          onSubmit={handleSave}
          style={{
            marginTop: '14px',
            paddingTop: '14px',
            borderTop: '1px solid #e2e8f0',
            display: 'grid',
            gap: '10px',
          }}
        >
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Integration Status
            </label>
            <select
              className="settings-select"
              style={{ width: '100%' }}
              value={webStore.integrationStatus || 'Inactive'}
              onChange={(e) =>
                setWebStore({ ...webStore, integrationStatus: e.target.value })
              }
            >
              <option value="Inactive">Inactive</option>
              <option value="Active">Active</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              WooCommerce Store URL
            </label>
            <input
              type="url"
              className="settings-input"
              style={{ width: '100%' }}
              placeholder="https://parts.booranmotors.com.au"
              value={webStore.storeUrl || ''}
              onChange={(e) => setWebStore({ ...webStore, storeUrl: e.target.value })}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Consumer Key
            </label>
            <input
              type="text"
              className="settings-input"
              style={{ width: '100%' }}
              placeholder="ck_..."
              value={webStore.consumerKey || ''}
              onChange={(e) => setWebStore({ ...webStore, consumerKey: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
            <button type="submit" className="settings-save-btn" disabled={saving}>
              <FloppySaveIcon />
              <span>{saving ? 'Saving...' : 'Save Web Store Config'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

