"use client";

import React, { useState } from 'react';
import { GreenCheckIcon, RedCrossIcon, GreenPlusIcon } from '../SettingsIcons';

const AVAILABLE_MAKES = [
  'CHERY',
  'CHRYSLER',
  'GENERAL MOTORS',
  'HOLDEN',
  'HYUNDAI',
  'ISUZU UTE',
  'KIA',
  'MAZDA',
  'MITSUBISHI',
  'SKODA',
  'SUZUKI',
  'TOYOTA',
  'VOLKSWAGEN',
];

interface OpenWtyTabProps {
  service: any;
  onSavePatch: (patch: Record<string, any>, successMsg?: string) => Promise<void>;
}

export default function OpenWtyTab({ service, onSavePatch }: OpenWtyTabProps) {
  const [wtyConfigs, setWtyConfigs] = useState<any[]>(service.wtyAnalysisConfigs || []);
  const [categories, setCategories] = useState<string[]>(service.openRoCategories || []);

  const [newMake, setNewMake] = useState('');
  const [newCalc, setNewCalc] = useState('Tech Clocking');
  const [newSubDays, setNewSubDays] = useState('14');
  const [newCategory, setNewCategory] = useState('');

  React.useEffect(() => {
    setWtyConfigs(service.wtyAnalysisConfigs || []);
    setCategories(service.openRoCategories || []);
  }, [service]);

  const unconfiguredMakes = AVAILABLE_MAKES.filter(
    (m) => !wtyConfigs.some((w) => w.make.toUpperCase() === m),
  );

  const updateWtyRow = (make: string, field: string, value: any, autoSave = false) => {
    const next = wtyConfigs.map((w) =>
      w.make === make ? { ...w, [field]: value } : w,
    );
    setWtyConfigs(next);
    if (autoSave) {
      onSavePatch({ wtyAnalysisConfigs: next }, `Updated ${make} warranty analysis rule`);
    }
  };

  const handleAddWty = () => {
    if (!newMake) return;
    const next = [
      ...wtyConfigs,
      {
        make: newMake,
        calculation: newCalc,
        subDays: Number(newSubDays) || 0,
      },
    ];
    setWtyConfigs(next);
    setNewMake('');
    setNewSubDays('14');
    onSavePatch({ wtyAnalysisConfigs: next }, `Added warranty config for ${newMake}`);
  };

  const handleDeleteWty = (make: string) => {
    const next = wtyConfigs.filter((w) => w.make !== make);
    setWtyConfigs(next);
    onSavePatch({ wtyAnalysisConfigs: next }, `Removed ${make} warranty config`);
  };

  const handleAddCategory = () => {
    const val = newCategory.trim();
    if (!val || categories.includes(val)) return;
    const next = [...categories, val];
    setCategories(next);
    setNewCategory('');
    onSavePatch({ openRoCategories: next }, `Added Open RO category "${val}"`);
  };

  const handleUpdateCategory = (idx: number, val: string) => {
    const next = categories.map((c, i) => (i === idx ? val : c));
    setCategories(next);
  };

  const handleDeleteCategory = (idx: number) => {
    const removed = categories[idx];
    const next = categories.filter((_, i) => i !== idx);
    setCategories(next);
    onSavePatch({ openRoCategories: next }, `Deleted category "${removed}"`);
  };

  return (
    <div className="settings-grid-2">
      {/* Left Column: Open Wty Analysis Config */}
      <div className="settings-card">
        <h2 className="settings-section-title">Open Wty Analysis Config</h2>
        <div className="table-wrapper" style={{ marginBottom: 0 }}>
          <table className="report-table">
            <thead>
              <tr>
                <th>Make</th>
                <th>Calculation</th>
                <th>Sub Days</th>
                <th style={{ width: '72px' }} />
              </tr>
            </thead>
            <tbody>
              {wtyConfigs.map((w) => (
                <tr key={w.make}>
                  <td style={{ fontWeight: 700 }}>{w.make}</td>
                  <td>
                    <select
                      className="settings-select"
                      style={{ width: '100%' }}
                      value={w.calculation}
                      onChange={(e) =>
                        updateWtyRow(w.make, 'calculation', e.target.value, true)
                      }
                    >
                      <option value="RO Date">RO Date</option>
                      <option value="Tech Clocking">Tech Clocking</option>
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input
                        type="number"
                        className="settings-input"
                        style={{ width: '76px', textAlign: 'right' }}
                        value={w.subDays ?? 14}
                        onChange={(e) =>
                          updateWtyRow(w.make, 'subDays', Number(e.target.value), false)
                        }
                      />
                      <button
                        type="button"
                        className="settings-icon-btn green"
                        title="Save Sub Days"
                        onClick={() =>
                          onSavePatch(
                            { wtyAnalysisConfigs: wtyConfigs },
                            `Saved Sub Days for ${w.make}`,
                          )
                        }
                      >
                        <GreenCheckIcon />
                      </button>
                    </div>
                  </td>
                  <td className="text-center">
                    <button
                      type="button"
                      className="settings-icon-btn red"
                      title={`Delete ${w.make}`}
                      onClick={() => handleDeleteWty(w.make)}
                    >
                      <RedCrossIcon />
                    </button>
                  </td>
                </tr>
              ))}
              <tr>
                <td>
                  <select
                    className="settings-select"
                    style={{ width: '100%' }}
                    value={newMake}
                    onChange={(e) => setNewMake(e.target.value)}
                  >
                    <option value="">Select Make...</option>
                    {unconfiguredMakes.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    className="settings-select"
                    style={{ width: '100%' }}
                    value={newCalc}
                    onChange={(e) => setNewCalc(e.target.value)}
                  >
                    <option value="Tech Clocking">Tech Clocking</option>
                    <option value="RO Date">RO Date</option>
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    className="settings-input"
                    style={{ width: '76px', textAlign: 'right' }}
                    value={newSubDays}
                    onChange={(e) => setNewSubDays(e.target.value)}
                  />
                </td>
                <td className="text-center">
                  <button
                    type="button"
                    className="settings-icon-btn green"
                    title="Add Make Config"
                    onClick={handleAddWty}
                  >
                    <GreenPlusIcon />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Column: Open RO Categories */}
      <div className="settings-card">
        <h2 className="settings-section-title">Open RO Categories</h2>
        <div className="table-wrapper" style={{ marginBottom: 0 }}>
          <table className="report-table">
            <thead>
              <tr>
                <th>Category</th>
                <th style={{ width: '76px' }} />
              </tr>
            </thead>
            <tbody>
              {categories.map((cat, idx) => (
                <tr key={`cat-${idx}`}>
                  <td>
                    <input
                      type="text"
                      className="settings-input"
                      style={{ width: '100%' }}
                      value={cat}
                      onChange={(e) => handleUpdateCategory(idx, e.target.value)}
                    />
                  </td>
                  <td className="text-center">
                    <div style={{ display: 'inline-flex', gap: '2px' }}>
                      <button
                        type="button"
                        className="settings-icon-btn green"
                        title="Save Category"
                        onClick={() =>
                          onSavePatch(
                            { openRoCategories: categories },
                            'Saved Open RO categories',
                          )
                        }
                      >
                        <GreenCheckIcon />
                      </button>
                      <button
                        type="button"
                        className="settings-icon-btn red"
                        title="Delete Category"
                        onClick={() => handleDeleteCategory(idx)}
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
                    placeholder="Add new Open RO category..."
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCategory();
                      }
                    }}
                  />
                </td>
                <td className="text-center">
                  <button
                    type="button"
                    className="settings-icon-btn green"
                    title="Add new Category"
                    onClick={handleAddCategory}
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
  );
}

