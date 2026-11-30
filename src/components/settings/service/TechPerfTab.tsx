"use client";

import React, { useState, useMemo } from 'react';
import {
  GreenCheckIcon,
  RedCrossIcon,
  GreenPlusIcon,
  EyeToggleIcon,
} from '../SettingsIcons';

const STANDARD_TECH_CLASSIFICATIONS = [
  '',
  'Technician',
  'Master Technician',
  'Diagnostic Technician',
  'PD Technician',
  'Used Technician',
  'Team Leader',
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Detailer',
  'Trades Assistant',
  'Wheel Tech',
  'Supervisor',
  'Painter',
  'Panel Beater',
  'Yard Person',
];

const SALE_CATEGORIES = ['Internal', 'Customer', 'Warranty', 'Non-Productive'];

interface TechPerfTabProps {
  service: any;
  saving: boolean;
  onSavePatch: (patch: Record<string, any>, successMsg?: string) => Promise<void>;
  onResort: () => Promise<void>;
}

export default function TechPerfTab({
  service,
  saving,
  onSavePatch,
  onResort,
}: TechPerfTabProps) {
  const [showInactive, setShowInactive] = useState(false);
  const [techSort, setTechSort] = useState<{ key: string; asc: boolean }>({
    key: 'techNo',
    asc: true,
  });
  const [saleSort, setSaleSort] = useState<{ key: string; asc: boolean }>({
    key: 'saleType',
    asc: true,
  });
  const [npSort, setNpSort] = useState<{ key: string; asc: boolean }>({
    key: 'code',
    asc: true,
  });
  const [newClassification, setNewClassification] = useState('');

  // Local editable copies synced from props
  const [technicians, setTechnicians] = useState<any[]>(service.technicians || []);
  const [saleTypes, setSaleTypes] = useState<any[]>(service.configuredSaleTypes || []);
  const [nonProdCodes, setNonProdCodes] = useState<any[]>(service.nonProductiveCodes || []);
  const [customClassifications, setCustomClassifications] = useState<string[]>(
    service.dealerTechClassifications || [],
  );

  React.useEffect(() => {
    setTechnicians(service.technicians || []);
    setSaleTypes(service.configuredSaleTypes || []);
    setNonProdCodes(service.nonProductiveCodes || []);
    setCustomClassifications(service.dealerTechClassifications || []);
  }, [service]);

  const allClassifications = useMemo(() => {
    const merged = [...STANDARD_TECH_CLASSIFICATIONS];
    for (const c of customClassifications) {
      if (c && !merged.includes(c)) merged.push(c);
    }
    return merged;
  }, [customClassifications]);

  const sortedTechs = useMemo(() => {
    const list = technicians.filter((t) => showInactive || t.status !== 'Inactive');
    return [...list].sort((a, b) => {
      const av = String(a[techSort.key] ?? '').toLowerCase();
      const bv = String(b[techSort.key] ?? '').toLowerCase();
      return techSort.asc ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [technicians, showInactive, techSort]);

  const sortedSaleTypes = useMemo(() => {
    return [...saleTypes].sort((a, b) => {
      const av = String(a[saleSort.key] ?? '').toLowerCase();
      const bv = String(b[saleSort.key] ?? '').toLowerCase();
      return saleSort.asc ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [saleTypes, saleSort]);

  const sortedNonProd = useMemo(() => {
    return [...nonProdCodes].sort((a, b) => {
      const av = String(a[npSort.key] ?? '').toLowerCase();
      const bv = String(b[npSort.key] ?? '').toLowerCase();
      return npSort.asc ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [nonProdCodes, npSort]);

  const toggleSort = (
    setter: React.Dispatch<React.SetStateAction<{ key: string; asc: boolean }>>,
    key: string,
  ) => {
    setter((prev) =>
      prev.key === key ? { key, asc: !prev.asc } : { key, asc: true },
    );
  };

  const updateTechField = (techNo: string, techName: string, field: string, value: any, autoSave = false) => {
    const next = technicians.map((t) =>
      t.techNo === techNo && t.techName === techName ? { ...t, [field]: value } : t,
    );
    setTechnicians(next);
    if (autoSave) {
      onSavePatch({ technicians: next }, `Updated technician ${techName}`);
    }
  };

  const updateSaleTypeField = (saleTypeName: string, field: string, value: any, autoSave = false) => {
    const next = saleTypes.map((s) =>
      s.saleType === saleTypeName ? { ...s, [field]: value } : s,
    );
    setSaleTypes(next);
    if (autoSave) {
      onSavePatch({ configuredSaleTypes: next }, `Updated sale type ${saleTypeName}`);
    }
  };

  const updateNonProdCategory = (code: string, category: string) => {
    const next = nonProdCodes.map((n) => (n.code === code ? { ...n, category } : n));
    setNonProdCodes(next);
    onSavePatch({ nonProductiveCodes: next }, `Updated non-productive code ${code}`);
  };

  const handleAddClassification = () => {
    const val = newClassification.trim();
    if (!val) return;
    if (customClassifications.includes(val)) return;
    const next = [...customClassifications, val];
    setCustomClassifications(next);
    setNewClassification('');
    onSavePatch({ dealerTechClassifications: next }, `Added classification "${val}"`);
  };

  const handleDeleteClassification = (idx: number) => {
    const removed = customClassifications[idx];
    const next = customClassifications.filter((_, i) => i !== idx);
    setCustomClassifications(next);
    onSavePatch({ dealerTechClassifications: next }, `Deleted classification "${removed}"`);
  };

  const handleUpdateClassification = (idx: number, val: string) => {
    const next = customClassifications.map((c, i) => (i === idx ? val : c));
    setCustomClassifications(next);
  };

  return (
    <div>
      {/* Top-right Re-sort action */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
        <button
          type="button"
          className="settings-save-btn"
          style={{ borderRadius: '20px', fontSize: '11.5px', letterSpacing: '0.5px' }}
          disabled={saving}
          onClick={onResort}
        >
          RE-SORT CATEGORIES
        </button>
      </div>

      <div className="settings-grid-2">
        {/* Left Column: Technician Config */}
        <div className="settings-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '14px',
            }}
          >
            <h2 className="settings-section-title" style={{ marginBottom: 0 }}>
              Technician Config
            </h2>
            <button
              type="button"
              className="btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              onClick={() => setShowInactive((p) => !p)}
            >
              <EyeToggleIcon />
              <span>{showInactive ? 'Hide Inactive' : 'Toggle Inactive'}</span>
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '14px',
              fontSize: '13px',
            }}
          >
            <label style={{ fontWeight: 700, color: '#1e293b' }}>
              Weighted Tech Results Default
            </label>
            <select
              className="settings-select"
              value={service.weightedTechResultsDefault || 'No'}
              onChange={(e) =>
                onSavePatch(
                  { weightedTechResultsDefault: e.target.value },
                  'Updated Weighted Tech Results Default',
                )
              }
            >
              <option value="No">No</option>
              <option value="Yes">Yes</option>
            </select>
          </div>

          <div className="table-wrapper" style={{ marginBottom: 0 }}>
            <table className="report-table">
              <thead>
                <tr>
                  {[
                    ['techNo', 'Tech No'],
                    ['techName', 'Tech Name'],
                    ['classification', 'Classification'],
                    ['allocation', 'Allocation %'],
                    ['status', 'Status'],
                  ].map(([k, label]) => (
                    <th
                      key={k}
                      onClick={() => toggleSort(setTechSort, k)}
                      style={{ cursor: 'pointer' }}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedTechs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center" style={{ padding: '16px', color: '#64748b' }}>
                      No technicians found.
                    </td>
                  </tr>
                ) : (
                  sortedTechs.map((t) => (
                    <tr key={`${t.techNo}-${t.techName}`}>
                      <td style={{ fontWeight: 600 }}>{t.techNo}</td>
                      <td>{t.techName}</td>
                      <td>
                        <select
                          className="settings-select"
                          style={{ width: '100%', minWidth: '140px' }}
                          value={t.classification || ''}
                          onChange={(e) =>
                            updateTechField(t.techNo, t.techName, 'classification', e.target.value, true)
                          }
                        >
                          {allClassifications.map((c) => (
                            <option key={c || '__blank'} value={c}>
                              {c || ''}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <input
                            type="number"
                            className="settings-input"
                            style={{ width: '68px', textAlign: 'right' }}
                            value={t.allocation ?? 100}
                            onChange={(e) =>
                              updateTechField(
                                t.techNo,
                                t.techName,
                                'allocation',
                                Number(e.target.value),
                                false,
                              )
                            }
                          />
                          <button
                            type="button"
                            className="settings-icon-btn green"
                            title="Save Allocation %"
                            onClick={() =>
                              onSavePatch(
                                { technicians },
                                `Saved allocation for ${t.techName}`,
                              )
                            }
                          >
                            <GreenCheckIcon />
                          </button>
                        </div>
                      </td>
                      <td>
                        <select
                          className="settings-select"
                          value={t.status || 'Active'}
                          onChange={(e) =>
                            updateTechField(t.techNo, t.techName, 'status', e.target.value, true)
                          }
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Configured Sale Types, Non-Productive Codes, Dealer Configured Tech Classifications */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Configured Sale Types */}
          <div className="settings-card" style={{ marginBottom: 0 }}>
            <h2 className="settings-section-title">Configured Sale Types</h2>
            <div className="table-wrapper" style={{ marginBottom: 0 }}>
              <table className="report-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort(setSaleSort, 'saleType')} style={{ cursor: 'pointer' }}>
                      Sale Types
                    </th>
                    <th onClick={() => toggleSort(setSaleSort, 'salesCategory')} style={{ cursor: 'pointer' }}>
                      Sales Category
                    </th>
                    <th onClick={() => toggleSort(setSaleSort, 'rate')} style={{ cursor: 'pointer' }}>
                      Rate
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedSaleTypes.map((st) => (
                    <tr key={st.saleType}>
                      <td style={{ fontWeight: 600 }}>{st.saleType}</td>
                      <td>
                        <select
                          className="settings-select"
                          style={{ width: '100%' }}
                          value={st.salesCategory}
                          onChange={(e) =>
                            updateSaleTypeField(st.saleType, 'salesCategory', e.target.value, true)
                          }
                        >
                          {SALE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <input
                            type="number"
                            step="0.01"
                            className="settings-input"
                            style={{ width: '84px', textAlign: 'right' }}
                            value={st.rate ?? 0}
                            onChange={(e) =>
                              updateSaleTypeField(
                                st.saleType,
                                'rate',
                                parseFloat(e.target.value) || 0,
                                false,
                              )
                            }
                          />
                          <button
                            type="button"
                            className="settings-icon-btn green"
                            title="Save Rate"
                            onClick={() =>
                              onSavePatch(
                                { configuredSaleTypes: saleTypes },
                                `Saved rate for ${st.saleType}`,
                              )
                            }
                          >
                            <GreenCheckIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Non-Productive Codes */}
          <div className="settings-card" style={{ marginBottom: 0 }}>
            <h2 className="settings-section-title">Non-Productive Codes</h2>
            <div className="table-wrapper" style={{ marginBottom: 0 }}>
              <table className="report-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort(setNpSort, 'code')} style={{ cursor: 'pointer' }}>
                      Non-Productive Code
                    </th>
                    <th onClick={() => toggleSort(setNpSort, 'category')} style={{ cursor: 'pointer' }}>
                      Category
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedNonProd.map((np) => (
                    <tr key={np.code}>
                      <td style={{ fontWeight: 600 }}>{np.code}</td>
                      <td>
                        <select
                          className="settings-select"
                          style={{ width: '100%' }}
                          value={np.category}
                          onChange={(e) => updateNonProdCategory(np.code, e.target.value)}
                        >
                          {SALE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dealer Configured Tech Classifications */}
          <div className="settings-card" style={{ marginBottom: 0 }}>
            <h2 className="settings-section-title">Dealer Configured Tech Classifications</h2>
            <div className="table-wrapper" style={{ marginBottom: 0 }}>
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Classification</th>
                    <th style={{ width: '72px' }} />
                  </tr>
                </thead>
                <tbody>
                  {customClassifications.map((cls, idx) => (
                    <tr key={`cls-${idx}`}>
                      <td>
                        <input
                          type="text"
                          className="settings-input"
                          style={{ width: '100%' }}
                          value={cls}
                          onChange={(e) => handleUpdateClassification(idx, e.target.value)}
                        />
                      </td>
                      <td className="text-center">
                        <div style={{ display: 'inline-flex', gap: '2px' }}>
                          <button
                            type="button"
                            className="settings-icon-btn green"
                            title="Save Tech Classification"
                            onClick={() =>
                              onSavePatch(
                                { dealerTechClassifications: customClassifications },
                                'Saved tech classifications',
                              )
                            }
                          >
                            <GreenCheckIcon />
                          </button>
                          <button
                            type="button"
                            className="settings-icon-btn red"
                            title="Delete Tech Classification"
                            onClick={() => handleDeleteClassification(idx)}
                          >
                            <RedCrossIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td>
                      <input
                        type="text"
                        className="settings-input"
                        style={{ width: '100%' }}
                        placeholder="Add new classification..."
                        value={newClassification}
                        onChange={(e) => setNewClassification(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddClassification();
                          }
                        }}
                      />
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        className="settings-icon-btn green"
                        title="Add new Tech Classification"
                        onClick={handleAddClassification}
                      >
                        <GreenPlusIcon />
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

