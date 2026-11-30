"use client";

import React, { useState } from 'react';
import { FloppySaveIcon, SendMailIcon } from '../SettingsIcons';

interface PartsDailyEmailTabProps {
  parts: any;
  saving: boolean;
  onSavePatch: (patch: Record<string, any>, successMsg?: string) => Promise<void>;
  onTestEmail: (reportKey: string, recipientEmail: string) => Promise<void>;
}

const PARTS_EMAIL_ROWS = [
  { key: 'deptPerformance', label: 'Dept Performance' },
  { key: 'inventorySummary', label: 'Inventory Summary' },
];

export default function PartsDailyEmailTab({
  parts,
  saving,
  onSavePatch,
  onTestEmail,
}: PartsDailyEmailTabProps) {
  const [emails, setEmails] = useState<Record<string, string>>(
    parts.dailyEmailSetup || {},
  );

  React.useEffect(() => {
    setEmails(parts.dailyEmailSetup || {});
  }, [parts]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePatch({ dailyEmailSetup: emails }, 'Saved Parts Daily Email Setup');
  };

  return (
    <div className="settings-card" style={{ maxWidth: '720px' }}>
      <h2 className="settings-section-title">Daily Summary Email Setup - Parts</h2>
      <form onSubmit={handleSave}>
        <table className="settings-form-table" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 10px' }}>
          <tbody>
            {PARTS_EMAIL_ROWS.map((row) => (
              <tr key={row.key}>
                <td style={{ width: '210px', fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>
                  {row.label}
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      className="settings-input"
                      style={{ flex: '1 1 200px', minWidth: 0 }}
                      placeholder="recipient@dealership.com.au (comma-separated)"
                      value={emails[row.key] || ''}
                      onChange={(e) =>
                        setEmails({ ...emails, [row.key]: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      className="settings-icon-btn blue"
                      title={`Send test ${row.label} email`}
                      onClick={() => onTestEmail(row.key, emails[row.key] || '')}
                    >
                      <SendMailIcon />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
          <button type="submit" className="settings-save-btn" disabled={saving}>
            <FloppySaveIcon />
            <span>{saving ? 'Saving...' : 'Save Email Setup'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

