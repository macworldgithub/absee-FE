"use client";

import React, { useState } from 'react';
import {
  FloppySaveIcon,
  GreenCheckIcon,
  RedCrossIcon,
  GreenPlusIcon,
} from '../SettingsIcons';

const AGE_FIELD_OPTIONS = [
  'Last Purchase Date',
  'Entry Date',
  'Last Sale Date',
  'Last Activity Date',
];

interface PartsInventoryTabProps {
  parts: any;
  saving: boolean;
  onSavePatch: (patch: Record<string, any>, successMsg?: string) => Promise<void>;
}

export default function PartsInventoryTab({
  parts,
  saving,
  onSavePatch,
}: PartsInventoryTabProps) {
  const [agePeriods, setAgePeriods] = useState<any[]>(parts.agePeriods || []);
  const [defaultAgeField, setDefaultAgeField] = useState<string>(
    parts.defaultAgeField || 'Last Purchase Date',
  );
  const [returnDaysConfig, setReturnDaysConfig] = useState<any[]>(
    parts.returnDaysConfig || [],
  );

  const [newAgeCategory, setNewAgeCategory] = useState('');
  const [newStartMth, setNewStartMth] = useState('');

  React.useEffect(() => {
    setAgePeriods(parts.agePeriods || []);
    setDefaultAgeField(parts.defaultAgeField || 'Last Purchase Date');
    setReturnDaysConfig(parts.returnDaysConfig || []);
  }, [parts]);

  const handleAddPeriod = () => {
    const cat = newAgeCategory.trim();
    if (!cat) return;
    const next = [
      ...agePeriods,
      {
        periodLabel: `Period ${agePeriods.length + 1}`,
        ageCategory: cat,
        periodStartMth: Number(newStartMth) || 0,
      },
    ];
    setAgePeriods(next);
    setNewAgeCategory('');
    setNewStartMth('');
    onSavePatch({ agePeriods: next }, `Added age period "${cat}"`);
  };

  const handleDeletePeriod = (idx: number) => {
    const next = agePeriods
      .filter((_, i) => i !== idx)
      .map((p, i) => ({ ...p, periodLabel: `Period ${i + 1}` }));
    setAgePeriods(next);
    onSavePatch({ agePeriods: next }, 'Removed age period');
  };

  return (
    <div className="settings-grid-2">
      {/* Left Column: Age Period Config */}
      <div className="settings-card">
        <h2 className="settings-section-title">Age Period Config</h2>
        <div className="table-wrapper" style={{ marginBottom: '16px' }}>
          <table className="report-table">
            <thead>
              <tr>
                <th>Age Period</th>
                <th>Age Category</th>
                <th>Period Start Mth</th>
                <th style={{ width: '76px' }} />
              </tr>
            </thead>
            <tbody>
              {agePeriods.map((p, idx) => (
                <tr key={`period-${idx}`}>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {p.periodLabel || `Period ${idx + 1}`}
                  </td>
                  <td>
                    <input
                      type="text"
                      className="settings-input"
                      style={{ width: '100%' }}
                      value={p.ageCategory || ''}
                      onChange={(e) =>
                        setAgePeriods((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, ageCategory: e.target.value } : row,
                          ),
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="settings-input"
                      style={{ width: '80px', textAlign: 'right' }}
                      value={p.periodStartMth ?? 0}
                      onChange={(e) =>
                        setAgePeriods((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, periodStartMth: Number(e.target.value) || 0 }
                              : row,
                          ),
                        )
                      }
                    />
                  </td>
                  <td className="text-center">
                    <div style={{ display: 'inline-flex', gap: '2px' }}>
                      <button
                        type="button"
                        className="settings-icon-btn green"
                        title="Save Age Period"
                        onClick={() =>
                          onSavePatch({ agePeriods }, 'Saved Age Period Config')
                        }
                      >
                        <GreenCheckIcon />
                      </button>
                      <button
                        type="button"
                        className="settings-icon-btn red"
                        title="Delete Age Period"
                        onClick={() => handleDeletePeriod(idx)}
                      >
                        <RedCrossIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              <tr>
                <td style={{ fontWeight: 600, color: '#64748b' }}>New Period</td>
                <td>
                  <input
                    type="text"
                    className="settings-input"
                    style={{ width: '100%' }}
                    placeholder="e.g. 36+ mths"
                    value={newAgeCategory}
                    onChange={(e) => setNewAgeCategory(e.target.value)}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    className="settings-input"
                    style={{ width: '80px', textAlign: 'right' }}
                    placeholder="36"
                    value={newStartMth}
                    onChange={(e) => setNewStartMth(e.target.value)}
                  />
                </td>
                <td className="text-center">
                  <button
                    type="button"
                    className="settings-icon-btn green"
                    title="Add Age Period"
                    onClick={handleAddPeriod}
                  >
                    <GreenPlusIcon />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label htmlFor="default-age-field" style={{ fontWeight: 700, fontSize: '13px' }}>
            Default Age Field
          </label>
          <select
            id="default-age-field"
            className="settings-select"
            value={defaultAgeField}
            onChange={(e) => {
              const val = e.target.value;
              setDefaultAgeField(val);
              onSavePatch({ defaultAgeField: val }, `Updated Default Age Field to "${val}"`);
            }}
          >
            {AGE_FIELD_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right Column: Return Days Config */}
      <div className="settings-card">
        <h2 className="settings-section-title">Return Days Config</h2>
        <div className="table-wrapper" style={{ marginBottom: '12px' }}>
          <table className="report-table">
            <thead>
              <tr>
                <th>Make</th>
                <th>Return Days</th>
                <th>Penalty</th>
                <th>Unit</th>
              </tr>
            </thead>
            <tbody>
              {returnDaysConfig.map((row) => (
                <tr key={row.make}>
                  <td style={{ fontWeight: 700 }}>{row.make}</td>
                  <td>
                    <input
                      type="number"
                      className="settings-input"
                      style={{ width: '84px', textAlign: 'right' }}
                      value={row.returnDays ?? 90}
                      onChange={(e) =>
                        setReturnDaysConfig((prev) =>
                          prev.map((r) =>
                            r.make === row.make
                              ? { ...r, returnDays: Number(e.target.value) || 0 }
                              : r,
                          ),
                        )
                      }
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input
                        type="number"
                        className="settings-input"
                        style={{ width: '72px', textAlign: 'right' }}
                        value={row.penalty ?? 0}
                        onChange={(e) =>
                          setReturnDaysConfig((prev) =>
                            prev.map((r) =>
                              r.make === row.make
                                ? { ...r, penalty: Number(e.target.value) || 0 }
                                : r,
                            ),
                          )
                        }
                      />
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        {row.penaltyUnit || '%'}
                      </span>
                    </div>
                  </td>
                  <td>
                    <select
                      className="settings-select"
                      value={row.penaltyUnit || '%'}
                      onChange={(e) =>
                        setReturnDaysConfig((prev) =>
                          prev.map((r) =>
                            r.make === row.make ? { ...r, penaltyUnit: e.target.value } : r,
                          ),
                        )
                      }
                    >
                      <option value="%">%</option>
                      <option value="$">$</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="settings-save-btn"
            disabled={saving}
            onClick={() =>
              onSavePatch({ returnDaysConfig }, 'Saved Return Days Config')
            }
          >
            <FloppySaveIcon />
            <span>{saving ? 'Saving...' : 'Save Return Days'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

