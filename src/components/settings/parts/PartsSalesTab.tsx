"use client";

import React, { useState } from 'react';
import { FloppySaveIcon, CopyRightIcon } from '../SettingsIcons';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = ['2021', '2022', '2023', '2024', '2025', '2026', '2027'];
const SALE_TYPE_CATEGORIES = [
  'Unassigned',
  'Trade',
  'Retail',
  'Warranty',
  'Internal',
  'Workshop',
  'Wholesale',
];

function emptyMonthly(val = 0) {
  const out: Record<string, number> = {};
  for (const m of MONTHS) out[m] = val;
  return out;
}

interface PartsSalesTabProps {
  parts: any;
  saving: boolean;
  onSavePatch: (patch: Record<string, any>, successMsg?: string) => Promise<void>;
}

export default function PartsSalesTab({
  parts,
  saving,
  onSavePatch,
}: PartsSalesTabProps) {
  const [year, setYear] = useState('2026');
  const [budgetByYear, setBudgetByYear] = useState<Record<string, any>>(
    parts.dailyGpBudgetingByYear || {},
  );
  const [saleTypes, setSaleTypes] = useState<any[]>(parts.saleTypeConfig || []);
  const [territories, setTerritories] = useState<any[]>(parts.territoryConfig || []);
  const [publicHolidays, setPublicHolidays] = useState<string>(parts.publicHolidays || '');

  React.useEffect(() => {
    setBudgetByYear(parts.dailyGpBudgetingByYear || {});
    setSaleTypes(parts.saleTypeConfig || []);
    setTerritories(parts.territoryConfig || []);
    setPublicHolidays(parts.publicHolidays || '');
  }, [parts]);

  const currentYearBudget = budgetByYear[year] || {
    dailyGrossTarget: emptyMonthly(0),
    factoryRebates: emptyMonthly(0),
    partsGrossTransfer: emptyMonthly(0),
    otherIncomeDeductions: emptyMonthly(0),
  };

  const updateBudgetCell = (
    field: 'dailyGrossTarget' | 'factoryRebates' | 'partsGrossTransfer' | 'otherIncomeDeductions',
    month: string,
    val: number,
  ) => {
    setBudgetByYear({
      ...budgetByYear,
      [year]: {
        ...currentYearBudget,
        [field]: {
          ...currentYearBudget[field],
          [month]: val,
        },
      },
    });
  };

  const copyGrossAcross = () => {
    const row = currentYearBudget.dailyGrossTarget || {};
    let sourceVal = Number(row['Jan'] || 0);
    for (const m of MONTHS) {
      if (Number(row[m] || 0) > 0) {
        sourceVal = Number(row[m]);
      }
    }
    const filled: Record<string, number> = {};
    for (const m of MONTHS) filled[m] = sourceVal;
    setBudgetByYear({
      ...budgetByYear,
      [year]: {
        ...currentYearBudget,
        dailyGrossTarget: filled,
      },
    });
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePatch(
      {
        dailyGpBudgetingByYear: {
          ...budgetByYear,
          [year]: currentYearBudget,
        },
      },
      `Saved Parts Daily GP Budgeting for ${year}`,
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Form: Daily GP Tracker Budgeting + Journaled Income/Deductions */}
      <form onSubmit={handleSaveBudget} className="settings-card" style={{ marginBottom: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '12px',
          }}
        >
          <h2 className="settings-section-title" style={{ marginBottom: 0 }}>
            Daily GP Tracker Budgeting
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <label htmlFor="parts-year-select" style={{ fontWeight: 700, fontSize: '12.5px' }}>
              Year:
            </label>
            <select
              id="parts-year-select"
              className="settings-select"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrapper" style={{ marginBottom: '20px' }}>
          <table className="report-table">
            <thead>
              <tr>
                <th>Budget Metric</th>
                {MONTHS.map((m) => (
                  <th key={m} className="text-center">
                    {m} {year}
                  </th>
                ))}
                <th style={{ width: '40px' }} />
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Daily Gross Target</td>
                {MONTHS.map((m) => (
                  <td key={m}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>$</span>
                      <input
                        type="number"
                        className="settings-input"
                        style={{ width: '68px', textAlign: 'right', padding: '4px 6px' }}
                        value={currentYearBudget.dailyGrossTarget?.[m] ?? 0}
                        onChange={(e) =>
                          updateBudgetCell('dailyGrossTarget', m, Number(e.target.value) || 0)
                        }
                      />
                    </div>
                  </td>
                ))}
                <td className="text-center">
                  <button
                    type="button"
                    className="settings-icon-btn blue"
                    title="Copy value across all months"
                    onClick={copyGrossAcross}
                  >
                    <CopyRightIcon />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 className="settings-section-title">Journaled Income/Deductions</h3>
        <div className="table-wrapper" style={{ marginBottom: '14px' }}>
          <table className="report-table">
            <thead>
              <tr>
                <th>Line Item</th>
                {MONTHS.map((m) => (
                  <th key={m} className="text-center">
                    {m} {year}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['factoryRebates', 'Factory Rebates'],
                  ['partsGrossTransfer', 'Parts Gross Transfer'],
                  ['otherIncomeDeductions', 'Other Income/Deductions'],
                ] as const
              ).map(([field, label]) => (
                <tr key={field}>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{label}</td>
                  {MONTHS.map((m) => (
                    <td key={m}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>$</span>
                        <input
                          type="number"
                          className="settings-input"
                          style={{ width: '68px', textAlign: 'right', padding: '4px 6px' }}
                          value={currentYearBudget[field]?.[m] ?? 0}
                          onChange={(e) =>
                            updateBudgetCell(field, m, Number(e.target.value) || 0)
                          }
                        />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="settings-save-btn" disabled={saving}>
            <FloppySaveIcon />
            <span>{saving ? 'Saving...' : 'Save Budgeting'}</span>
          </button>
        </div>
      </form>

      {/* Bottom 3-Column Section */}
      <div className="settings-grid-3">
        {/* Sale Type Config */}
        <div className="settings-card" style={{ marginBottom: 0 }}>
          <h2 className="settings-section-title">Sale Type Config</h2>
          <div className="table-wrapper" style={{ marginBottom: '12px' }}>
            <table className="report-table">
              <thead>
                <tr>
                  <th>Sale Type</th>
                  <th>Sale Type Desc</th>
                  <th>Category</th>
                </tr>
              </thead>
              <tbody>
                {saleTypes.map((st) => (
                  <tr key={st.saleType}>
                    <td style={{ fontWeight: 700 }}>{st.saleType}</td>
                    <td>{st.saleTypeDesc}</td>
                    <td>
                      <select
                        className="settings-select"
                        style={{ width: '100%' }}
                        value={st.category || 'Unassigned'}
                        onChange={(e) =>
                          setSaleTypes((prev) =>
                            prev.map((row) =>
                              row.saleType === st.saleType
                                ? { ...row, category: e.target.value }
                                : row,
                            ),
                          )
                        }
                      >
                        {SALE_TYPE_CATEGORIES.map((cat) => (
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
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="settings-save-btn"
              disabled={saving}
              onClick={() =>
                onSavePatch({ saleTypeConfig: saleTypes }, 'Saved Sale Type Config')
              }
            >
              <FloppySaveIcon />
              <span>Save</span>
            </button>
          </div>
        </div>

        {/* Territory Config */}
        <div className="settings-card" style={{ marginBottom: 0 }}>
          <h2 className="settings-section-title">Territory Config</h2>
          <div className="table-wrapper" style={{ marginBottom: '12px' }}>
            <table className="report-table">
              <thead>
                <tr>
                  <th>Territory</th>
                  <th>Territory Desc</th>
                  <th>Region</th>
                </tr>
              </thead>
              <tbody>
                {territories.map((t) => (
                  <tr key={t.territory}>
                    <td style={{ fontWeight: 700 }}>{t.territory}</td>
                    <td>{t.territoryDesc}</td>
                    <td>
                      <input
                        type="text"
                        className="settings-input"
                        style={{ width: '100%' }}
                        value={t.region || ''}
                        onChange={(e) =>
                          setTerritories((prev) =>
                            prev.map((row) =>
                              row.territory === t.territory
                                ? { ...row, region: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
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
                onSavePatch({ territoryConfig: territories }, 'Saved Territory Config')
              }
            >
              <FloppySaveIcon />
              <span>Save</span>
            </button>
          </div>
        </div>

        {/* Public Holidays Exclusion List */}
        <div className="settings-card" style={{ marginBottom: 0 }}>
          <h2 className="settings-section-title">Public Holidays Exclusion List</h2>
          <textarea
            className="settings-input"
            rows={10}
            style={{ width: '100%', fontFamily: 'monospace', resize: 'vertical' }}
            value={publicHolidays}
            onChange={(e) => setPublicHolidays(e.target.value)}
          />
          <p style={{ fontSize: '12px', color: '#475569', marginTop: '8px' }}>
            Enter each date on a new line or separate with a comma.
            <br />
            <strong>Format: DD-MM-YYYY</strong>
          </p>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              marginTop: '12px',
            }}
          >
            <div style={{ display: 'flex', gap: '10px', fontSize: '11.5px' }}>
              <a
                href="https://www.fairwork.gov.au/employment-conditions/public-holidays"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#2563eb', textDecoration: 'underline' }}
              >
                Aust Gov Calendar
              </a>
              <a
                href="https://www.govt.nz/browse/work/public-holidays-and-work/public-holidays-and-anniversary-dates/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#2563eb', textDecoration: 'underline' }}
              >
                NZ Gov Calendar
              </a>
            </div>
            <button
              type="button"
              className="settings-save-btn"
              disabled={saving}
              onClick={() =>
                onSavePatch({ publicHolidays }, 'Saved Public Holidays Exclusion List')
              }
            >
              <FloppySaveIcon />
              <span>Save</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

