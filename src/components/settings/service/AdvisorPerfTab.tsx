"use client";

import React, { useState } from 'react';
import { FloppySaveIcon, EyeToggleIcon, CopyRightIcon } from '../SettingsIcons';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026', '2027'];
const DEPT_ALLOCATIONS = [
  '',
  'Admin',
  'Aftermarket',
  'Finance',
  'New',
  'Parts',
  'Pre-Delivery',
  'Service',
  'Used',
];

function emptyMonthly(val: string | number) {
  const out: Record<string, string | number> = {};
  for (const m of MONTHS) out[m] = val;
  return out;
}

interface AdvisorPerfTabProps {
  service: any;
  saving: boolean;
  onSavePatch: (patch: Record<string, any>, successMsg?: string) => Promise<void>;
}

export default function AdvisorPerfTab({
  service,
  saving,
  onSavePatch,
}: AdvisorPerfTabProps) {
  const [year, setYear] = useState('2026');
  const [showInactive, setShowInactive] = useState(false);

  const [advisorCsiByYear, setAdvisorCsiByYear] = useState<Record<string, any[]>>(
    service.advisorCsiByYear || {},
  );
  const [dailyTargetsByYear, setDailyTargetsByYear] = useState<Record<string, any>>(
    service.dailyTargetsByYear || {},
  );
  const [journaledByYear, setJournaledByYear] = useState<Record<string, any>>(
    service.journaledIncomeByYear || {},
  );
  const [miscAccounts, setMiscAccounts] = useState<any[]>(service.miscSaleAccounts || []);
  const [publicHolidays, setPublicHolidays] = useState<string>(service.publicHolidays || '');

  React.useEffect(() => {
    setAdvisorCsiByYear(service.advisorCsiByYear || {});
    setDailyTargetsByYear(service.dailyTargetsByYear || {});
    setJournaledByYear(service.journaledIncomeByYear || {});
    setMiscAccounts(service.miscSaleAccounts || []);
    setPublicHolidays(service.publicHolidays || '');
  }, [service]);

  // Ensure selected year has initialized structures
  const baseAdvisors = advisorCsiByYear['2026'] || [];
  const currentAdvisors: any[] =
    advisorCsiByYear[year] ||
    baseAdvisors.map((a: any) => ({ ...a, months: emptyMonthly('') }));

  const currentTargets = dailyTargetsByYear[year] || {
    dailyServiceGpTarget: emptyMonthly(0),
    dailyLabourGpTarget: emptyMonthly(0),
  };

  const currentJournaled = journaledByYear[year] || {
    unappliedTimeCharge: emptyMonthly(0),
    partsGrossTransfer: emptyMonthly(0),
    otherIncomeDeductions: emptyMonthly(0),
  };

  const visibleAdvisors = currentAdvisors.filter((a) => showInactive || a.active !== false);

  const updateAdvisor = (advisorId: string, updater: (a: any) => any) => {
    const nextList = currentAdvisors.map((a) =>
      a.advisorId === advisorId ? updater(a) : a,
    );
    setAdvisorCsiByYear({ ...advisorCsiByYear, [year]: nextList });
  };

  const updateTarget = (field: 'dailyServiceGpTarget' | 'dailyLabourGpTarget', month: string, val: number) => {
    setDailyTargetsByYear({
      ...dailyTargetsByYear,
      [year]: {
        ...currentTargets,
        [field]: {
          ...currentTargets[field],
          [month]: val,
        },
      },
    });
  };

  const copyTargetAcross = (field: 'dailyServiceGpTarget' | 'dailyLabourGpTarget') => {
    const row = currentTargets[field] || {};
    let sourceVal = Number(row['Jan'] || 0);
    for (const m of MONTHS) {
      if (Number(row[m] || 0) > 0) {
        sourceVal = Number(row[m]);
      }
    }
    const filled: Record<string, number> = {};
    for (const m of MONTHS) filled[m] = sourceVal;
    setDailyTargetsByYear({
      ...dailyTargetsByYear,
      [year]: {
        ...currentTargets,
        [field]: filled,
      },
    });
  };

  const updateJournaled = (
    field: 'unappliedTimeCharge' | 'partsGrossTransfer' | 'otherIncomeDeductions',
    month: string,
    val: number,
  ) => {
    setJournaledByYear({
      ...journaledByYear,
      [year]: {
        ...currentJournaled,
        [field]: {
          ...currentJournaled[field],
          [month]: val,
        },
      },
    });
  };

  const handleSaveTopForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSavePatch(
      {
        advisorCsiByYear: { ...advisorCsiByYear, [year]: currentAdvisors },
        dailyTargetsByYear: { ...dailyTargetsByYear, [year]: currentTargets },
        journaledIncomeByYear: { ...journaledByYear, [year]: currentJournaled },
      },
      `Saved Advisor CSI, Daily Targets & Journaled Income for ${year}`,
    );
  };

  const handleMiscDeptChange = (account: string, deptAllocation: string) => {
    const next = miscAccounts.map((m) =>
      m.account === account ? { ...m, deptAllocation } : m,
    );
    setMiscAccounts(next);
    onSavePatch({ miscSaleAccounts: next }, `Updated Dept Allocation for ${account}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Combined Form: Advisor CSI Performance Config + Daily Targets + Journaled Income */}
      <form onSubmit={handleSaveTopForm} className="settings-card" style={{ marginBottom: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <h2 className="settings-section-title" style={{ marginBottom: 0 }}>
              Advisor CSI Performance Config
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label htmlFor="adv-year-select" style={{ fontWeight: 700, fontSize: '12.5px' }}>
                Year:
              </label>
              <select
                id="adv-year-select"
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

        <div className="table-wrapper" style={{ marginBottom: '20px' }}>
          <table className="report-table">
            <thead>
              <tr>
                <th>Advisor</th>
                <th className="text-center">Active</th>
                <th className="text-center">Inc in Adv Detail</th>
                {MONTHS.map((m) => (
                  <th key={m} className="text-center">
                    {m} {year}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleAdvisors.length === 0 ? (
                <tr>
                  <td colSpan={15} className="text-center" style={{ padding: '16px', color: '#64748b' }}>
                    No active advisors configured.
                  </td>
                </tr>
              ) : (
                visibleAdvisors.map((adv) => (
                  <tr key={adv.advisorId}>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {adv.advisorName} ({adv.advisorId})
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        onClick={() =>
                          updateAdvisor(adv.advisorId, (a) => ({ ...a, active: !a.active }))
                        }
                        title={adv.active !== false ? 'Active (click to disable)' : 'Inactive (click to enable)'}
                        style={{
                          padding: '3px 10px',
                          borderRadius: '12px',
                          border: 'none',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: '#ffffff',
                          background: adv.active !== false ? '#16a34a' : '#94a3b8',
                        }}
                      >
                        {adv.active !== false ? 'ON' : 'OFF'}
                      </button>
                    </td>
                    <td className="text-center">
                      <select
                        className="settings-select"
                        value={adv.incInAdvDetail || 'Yes'}
                        onChange={(e) =>
                          updateAdvisor(adv.advisorId, (a) => ({
                            ...a,
                            incInAdvDetail: e.target.value,
                          }))
                        }
                      >
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </td>
                    {MONTHS.map((m) => (
                      <td key={m}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                          <input
                            type="text"
                            className="settings-input"
                            style={{ width: '54px', textAlign: 'right', padding: '4px 6px' }}
                            value={adv.months?.[m] ?? ''}
                            onChange={(e) =>
                              updateAdvisor(adv.advisorId, (a) => ({
                                ...a,
                                months: { ...(a.months || {}), [m]: e.target.value },
                              }))
                            }
                          />
                          <span style={{ fontSize: '11px', color: '#64748b' }}>%</span>
                        </div>
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Daily Targets */}
        <h3 className="settings-section-title">Daily Targets</h3>
        <div className="table-wrapper" style={{ marginBottom: '20px' }}>
          <table className="report-table">
            <thead>
              <tr>
                <th>Target Metric</th>
                {MONTHS.map((m) => (
                  <th key={m} className="text-center">
                    {m} {year}
                  </th>
                ))}
                <th style={{ width: '40px' }} />
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['dailyServiceGpTarget', 'Daily Service GP Target'],
                  ['dailyLabourGpTarget', 'Daily Labour GP Target'],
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
                          value={currentTargets[field]?.[m] ?? 0}
                          onChange={(e) =>
                            updateTarget(field, m, Number(e.target.value) || 0)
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
                      onClick={() => copyTargetAcross(field)}
                    >
                      <CopyRightIcon />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Journaled Income/Deductions */}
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
                  ['unappliedTimeCharge', 'Unapplied Time Charge'],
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
                          value={currentJournaled[field]?.[m] ?? 0}
                          onChange={(e) =>
                            updateJournaled(field, m, Number(e.target.value) || 0)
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
            <span>{saving ? 'Saving...' : 'Save Advisor & Targets Config'}</span>
          </button>
        </div>
      </form>

      {/* Bottom 2-Column Section: Misc Sale Account Allocation & Public Holidays Exclusion List */}
      <div className="settings-grid-2">
        <div className="settings-card" style={{ marginBottom: 0 }}>
          <h2 className="settings-section-title">Misc Sale Account Allocation</h2>
          <div className="table-wrapper" style={{ marginBottom: 0 }}>
            <table className="report-table">
              <thead>
                <tr>
                  <th>Misc Sale Account</th>
                  <th>Misc Sale Account Description</th>
                  <th>Dept Allocation</th>
                </tr>
              </thead>
              <tbody>
                {miscAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-center" style={{ padding: '16px', color: '#64748b' }}>
                      No misc sale accounts found.
                    </td>
                  </tr>
                ) : (
                  miscAccounts.map((m) => (
                    <tr key={m.account}>
                      <td style={{ fontWeight: 700 }}>{m.account}</td>
                      <td>{m.description}</td>
                      <td>
                        <select
                          className="settings-select"
                          style={{ width: '100%' }}
                          value={m.deptAllocation || ''}
                          onChange={(e) => handleMiscDeptChange(m.account, e.target.value)}
                        >
                          {DEPT_ALLOCATIONS.map((dept) => (
                            <option key={dept || '__blank'} value={dept}>
                              {dept || ''}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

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
              gap: '10px',
              marginTop: '12px',
            }}
          >
            <div style={{ display: 'flex', gap: '14px', fontSize: '12px' }}>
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
              <span>Save Holidays</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

