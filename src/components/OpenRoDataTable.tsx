"use client";

import React, { useState, useMemo } from 'react';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export interface OpenRoItem {
  dealer: string;
  dealer_id?: number;
  ro_no: string;
  department: string;
  category: string;
  age: number;
  age_cat: string;
  advisor: string;
  open_ro_amt: string;
  open_ro_amt_num?: number;
  ro_date: string;
  promised_date: string;
  last_clock_date: string;
  co_date: string;
  delivery_date: string;
  part_bo: string;
  last_update: string;
  expected_close_date: string;
  c_inv_status: string;
  i_inv_status: string;
  w_inv_status: string;
  wty_dept: string;
  customer_name: string;
  make: string;
  carline: string;
  rego: string;
  stock_no: string;
  open_c_cost: string;
  open_w_cost: string;
  open_i_cost: string;
  open_c_hrs: string;
  open_w_hrs: string;
  open_i_hrs: string;
  open_c_amt?: string;
  open_w_amt?: string;
  open_i_amt?: string;
  advisor_notes?: string;
  date_updated?: string;
  expected_close_date_raw?: string;
}

export interface OpenRoTableFilters {
  dealer: string;
  department: string;
  category: string;
  ageCat: string;
  advisor: string;
  partBo: string;
  make: string;
  search: string;
}

interface OpenRoDataTableProps {
  data: OpenRoItem[];
  filterOptions?: {
    makes?: string[];
    departments?: string[];
    categories?: string[];
    ageCats?: string[];
    advisors?: string[];
    dealers?: string[];
  };
  filters?: OpenRoTableFilters;
  onFiltersChange?: (next: OpenRoTableFilters) => void;
}

export default function OpenRoDataTable({ data, filterOptions, filters: controlledFilters, onFiltersChange }: OpenRoDataTableProps) {
  const [items, setItems] = useState<OpenRoItem[]>(data);

  // Sync if prop changes
  React.useEffect(() => {
    setItems(data);
    setCurrentPage(1);
  }, [data]);

  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [showExtendedCols, setShowExtendedCols] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Column Filters (fallback local state if uncontrolled)
  const [localDealer, setLocalDealer] = useState('');
  const [localDept, setLocalDept] = useState('');
  const [localCategory, setLocalCategory] = useState('');
  const [localAgeCat, setLocalAgeCat] = useState('');
  const [localAdvisor, setLocalAdvisor] = useState('');
  const [localPartBo, setLocalPartBo] = useState('');
  const [localMake, setLocalMake] = useState('');

  const searchTerm = controlledFilters ? controlledFilters.search : localSearch;
  const filterDealer = controlledFilters ? controlledFilters.dealer : localDealer;
  const filterDept = controlledFilters ? controlledFilters.department : localDept;
  const filterCategory = controlledFilters ? controlledFilters.category : localCategory;
  const filterAgeCat = controlledFilters ? controlledFilters.ageCat : localAgeCat;
  const filterAdvisor = controlledFilters ? controlledFilters.advisor : localAdvisor;
  const filterPartBo = controlledFilters ? controlledFilters.partBo : localPartBo;
  const filterMake = controlledFilters ? controlledFilters.make : localMake;

  const updateFilter = (key: keyof OpenRoTableFilters, value: string) => {
    if (controlledFilters && onFiltersChange) {
      onFiltersChange({ ...controlledFilters, [key]: value });
    } else {
      if (key === 'search') setLocalSearch(value);
      if (key === 'dealer') setLocalDealer(value);
      if (key === 'department') setLocalDept(value);
      if (key === 'category') setLocalCategory(value);
      if (key === 'ageCat') setLocalAgeCat(value);
      if (key === 'advisor') setLocalAdvisor(value);
      if (key === 'partBo') setLocalPartBo(value);
      if (key === 'make') setLocalMake(value);
    }
    setCurrentPage(1);
  };
  const setSearchTerm = (v: string) => updateFilter('search', v);
  const setFilterDealer = (v: string) => updateFilter('dealer', v);
  const setFilterDept = (v: string) => updateFilter('department', v);
  const setFilterCategory = (v: string) => updateFilter('category', v);
  const setFilterAgeCat = (v: string) => updateFilter('ageCat', v);
  const setFilterAdvisor = (v: string) => updateFilter('advisor', v);
  const setFilterPartBo = (v: string) => updateFilter('partBo', v);
  const setFilterMake = (v: string) => updateFilter('make', v);

  // Editing state for expanded rows
  const [editingState, setEditingState] = useState<Record<string, {
    expectedClose: string;
    category: string;
    wtyDept: boolean;
    notes: string;
  }>>({});

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Unique lists for column filters (prefer backend unfiltered filterOptions)
  const uniqueDealers = useMemo(() => filterOptions?.dealers?.length ? filterOptions.dealers : Array.from(new Set(items.map((i) => i.dealer).filter(Boolean))), [filterOptions, items]);
  const uniqueDepts = useMemo(() => filterOptions?.departments?.length ? filterOptions.departments : Array.from(new Set(items.map((i) => i.department).filter(Boolean))), [filterOptions, items]);
  const uniqueCategories = useMemo(() => filterOptions?.categories?.length ? filterOptions.categories : Array.from(new Set(items.map((i) => i.category).filter(Boolean))), [filterOptions, items]);
  const uniqueAgeCats = useMemo(() => filterOptions?.ageCats?.length ? filterOptions.ageCats : Array.from(new Set(items.map((i) => i.age_cat).filter(Boolean))), [filterOptions, items]);
  const uniqueAdvisors = useMemo(() => filterOptions?.advisors?.length ? filterOptions.advisors : Array.from(new Set(items.map((i) => i.advisor).filter(Boolean))), [filterOptions, items]);
  const uniqueMakes = useMemo(() => filterOptions?.makes?.length ? filterOptions.makes : Array.from(new Set(items.map((i) => i.make).filter(Boolean))), [filterOptions, items]);

  const toggleRow = (roNo: string, item: OpenRoItem) => {
    setExpandedRows((prev) => {
      const next = !prev[roNo];
      if (next && !editingState[roNo]) {
        setEditingState((s) => ({
          ...s,
          [roNo]: {
            expectedClose: item.expected_close_date || '',
            category: item.category || '',
            wtyDept: item.wty_dept === 'YES',
            notes: item.advisor_notes || '',
          },
        }));
      }
      return { ...prev, [roNo]: next };
    });
  };

  const handleSaveNotes = async (roNo: string) => {
    const edit = editingState[roNo];
    if (!edit) return;
    const targetItem = items.find((i) => i.ro_no === roNo);
    const dealerId = targetItem?.dealer_id || 783;
    const wtyDeptStr = edit.wtyDept ? 'YES' : 'NO';

    try {
      const res = await fetch(`${API_BASE_URL}/reports/open-ro/${encodeURIComponent(roNo)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dealerId,
          expected_close_date: edit.expectedClose,
          category: edit.category,
          wty_dept: wtyDeptStr,
          advisor_notes: edit.notes,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      console.error('Failed to persist Open RO note:', err);
      setToastMessage(`⚠️ Failed to save RO #${roNo} to database`);
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.ro_no === roNo) {
          return {
            ...item,
            expected_close_date: edit.expectedClose,
            category: edit.category,
            wty_dept: wtyDeptStr,
            advisor_notes: edit.notes,
            date_updated: new Date().toISOString(),
            last_update: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' }),
          };
        }
        return item;
      })
    );

    setToastMessage(`✓ RO #${roNo} notes & expected date saved to MongoDB`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const removeFilters = () => {
    if (onFiltersChange) {
      onFiltersChange({ dealer: '', department: '', category: '', ageCat: '', advisor: '', partBo: '', make: '', search: '' });
    } else {
      setLocalSearch('');
      setLocalDealer('');
      setLocalDept('');
      setLocalCategory('');
      setLocalAgeCat('');
      setLocalAdvisor('');
      setLocalPartBo('');
      setLocalMake('');
    }
    setCurrentPage(1);
  };

  // Filtered dataset
  const filteredData = useMemo(() => {
    return items.filter((row) => {
      if (filterDealer && row.dealer !== filterDealer) return false;
      if (filterDept && row.department !== filterDept) return false;
      if (filterCategory && row.category !== filterCategory) return false;
      if (filterAgeCat && row.age_cat !== filterAgeCat) return false;
      if (filterAdvisor && row.advisor !== filterAdvisor) return false;
      if (filterPartBo && row.part_bo !== filterPartBo) return false;
      if (filterMake && row.make !== filterMake) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const match =
          row.ro_no.toLowerCase().includes(q) ||
          row.customer_name.toLowerCase().includes(q) ||
          row.rego.toLowerCase().includes(q) ||
          row.advisor.toLowerCase().includes(q) ||
          row.make.toLowerCase().includes(q) ||
          row.carline.toLowerCase().includes(q) ||
          row.department.toLowerCase().includes(q) ||
          row.category.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [items, filterDealer, filterDept, filterCategory, filterAgeCat, filterAdvisor, filterPartBo, filterMake, searchTerm]);

  // Pagination
  const totalEntries = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const displayedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  // Universal Export utility
  const handleExport = (type: 'csv' | 'xls') => {
    const headers = [
      'Location', 'RO Number', 'Dept', 'Category', 'Age', 'Age Cat', 'Advisor',
      'Sales Amount', 'RO Date', 'Prom Date', 'Last Clock Date', 'Last C/O Date',
      'Delivery Date', 'Part B/O', 'RO Last Updated', 'Expected Close Date',
      'Cus Inv Status', 'Int Inv Status', 'Wty Inv Status', 'Wty Dept',
      'Customer Name', 'Make', 'Carline', 'Rego', 'Stock#',
      'Cus Cost', 'Wty Cost', 'Int Cost', 'Open C Hrs', 'Open W Hrs', 'Open I Hrs'
    ];
    const rows = filteredData.map((r) => [
      r.dealer, r.ro_no, r.department, r.category, r.age, r.age_cat,
      r.advisor, r.open_ro_amt, r.ro_date, r.promised_date, r.last_clock_date,
      r.co_date, r.delivery_date, r.part_bo, r.last_update, r.expected_close_date,
      r.c_inv_status, r.i_inv_status, r.w_inv_status, r.wty_dept,
      r.customer_name, r.make, r.carline, r.rego, r.stock_no,
      r.open_c_cost, r.open_w_cost, r.open_i_cost,
      r.open_c_hrs, r.open_w_hrs, r.open_i_hrs
    ]);

    const filename = `Open_RO_Data_${new Date().toISOString().split('T')[0]}`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Open RO Data');
    }
  };

  // Determine row status style
  const getRowClassName = (row: OpenRoItem) => {
    if (!row.expected_close_date_raw && !row.date_updated) return '';
    const now = Date.now();
    const oneDay = now - (24 * 60 * 60 * 1000);
    const fiveDays = now - (5 * 24 * 60 * 60 * 1000);

    if (row.expected_close_date_raw) {
      const expDate = Date.parse(row.expected_close_date_raw);
      if (expDate < now) return 'row-overdue';
    }

    if (row.date_updated) {
      const updated = Date.parse(row.date_updated);
      if (updated > oneDay) return 'row-current';
      if (updated > fiveDays) return 'row-recent';
    }

    return 'row-old';
  };

  return (
    <div style={{ marginTop: '36px' }}>
      <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1a365d', marginBottom: '14px' }}>Open RO Data</h3>

      {/* Toast Alert */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '80px',
          right: '24px',
          background: '#27ae60',
          color: '#ffffff',
          padding: '10px 18px',
          borderRadius: '4px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 9999,
          fontWeight: 600,
          fontSize: '13px',
        }}>
          {toastMessage}
        </div>
      )}

      {/* DataTables Action Toolbar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '12px',
        background: '#f8fafc',
        padding: '10px 14px',
        borderRadius: '6px',
        border: '1px solid #e2e8f0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={() => setShowExtendedCols(!showExtendedCols)}>
            {showExtendedCols ? 'Reset Cols' : 'Show all'}
          </button>
          <button className="btn-secondary" onClick={removeFilters}>Remove Filters</button>
          <button className="btn-secondary" onClick={() => handleExport('csv')}>Export CSV</button>
          <button className="btn-secondary" onClick={() => handleExport('xls')}>Export Excel</button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#4a5568' }}>
            <span>Show</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              style={{
                border: '1px solid #cbd5e0',
                borderRadius: '4px',
                padding: '4px 8px',
                fontSize: '12px'
              }}
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#4a5568' }}>
            <span>Search:</span>
            <input
              type="text"
              placeholder="Search RO, customer, rego..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                border: '1px solid #cbd5e0',
                borderRadius: '4px',
                padding: '5px 10px',
                fontSize: '12px',
                width: '200px',
                maxWidth: '100%',
                outline: 'none',
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Open RO Table Container */}
      <div className="table-wrapper" style={{ overflowX: 'auto', border: '1px solid #cbd5e0', borderRadius: '4px' }}>
        <table className="report-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', whiteSpace: 'nowrap' }}>
          <thead>
            {/* Header Labels */}
            <tr style={{ background: '#2c5e9e', color: '#ffffff' }}>
              <th style={{ width: '32px', textAlign: 'center', padding: '8px 4px' }}></th>
              <th style={{ padding: '8px 10px' }}>Location</th>
              <th style={{ padding: '8px 10px' }}>RO Number</th>
              <th style={{ padding: '8px 10px' }}>Dept</th>
              <th style={{ padding: '8px 10px' }}>Category</th>
              <th style={{ padding: '8px 10px', textAlign: 'right' }}>Age</th>
              <th style={{ padding: '8px 10px' }}>Age Cat</th>
              <th style={{ padding: '8px 10px' }}>Advisor</th>
              <th style={{ padding: '8px 10px', textAlign: 'right' }}>Sales Amount</th>
              <th style={{ padding: '8px 10px' }}>RO Date</th>
              <th style={{ padding: '8px 10px' }}>Prom Date</th>
              <th style={{ padding: '8px 10px' }}>Last Tech Clock Date</th>
              <th style={{ padding: '8px 10px' }}>Last C/O Date</th>
              <th style={{ padding: '8px 10px' }}>Delivery Date</th>
              <th style={{ padding: '8px 10px', textAlign: 'center' }}>Part B/O</th>
              <th style={{ padding: '8px 10px' }}>RO Last Updated</th>
              <th style={{ padding: '8px 10px' }}>Expected Close Date</th>
              <th style={{ padding: '8px 10px' }}>Cus Inv Status</th>
              <th style={{ padding: '8px 10px' }}>Int Inv Status</th>
              <th style={{ padding: '8px 10px' }}>Wty Inv Status</th>
              <th style={{ padding: '8px 10px', textAlign: 'center' }}>Wty Dept</th>
              <th style={{ padding: '8px 10px' }}>Customer Name</th>
              <th style={{ padding: '8px 10px' }}>Make</th>
              <th style={{ padding: '8px 10px' }}>Carline</th>
              <th style={{ padding: '8px 10px' }}>Rego</th>
              <th style={{ padding: '8px 10px' }}>Stock#</th>
              <th style={{ padding: '8px 10px', textAlign: 'right' }}>Cus Cost</th>
              <th style={{ padding: '8px 10px', textAlign: 'right' }}>Wty Cost</th>
              <th style={{ padding: '8px 10px', textAlign: 'right' }}>Int Cost</th>
              <th style={{ padding: '8px 10px', textAlign: 'right' }}>Open C Hrs</th>
              <th style={{ padding: '8px 10px', textAlign: 'right' }}>Open W Hrs</th>
              <th style={{ padding: '8px 10px', textAlign: 'right' }}>Open I Hrs</th>
              {showExtendedCols && (
                <>
                  <th style={{ padding: '8px 10px', textAlign: 'right' }}>Cus Amt</th>
                  <th style={{ padding: '8px 10px', textAlign: 'right' }}>Wty Amt</th>
                  <th style={{ padding: '8px 10px', textAlign: 'right' }}>Int Amt</th>
                  <th style={{ padding: '8px 10px' }}>Advisor Notes</th>
                </>
              )}
            </tr>

            {/* In-Header Dropdown Filter Row */}
            <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e0' }}>
              <td></td>
              <td style={{ padding: '4px' }}>
                <select
                  value={filterDealer}
                  onChange={(e) => { setFilterDealer(e.target.value); setCurrentPage(1); }}
                  style={{ width: '100%', fontSize: '11px', padding: '2px 4px', border: '1px solid #cbd5e0', borderRadius: '2px' }}
                >
                  <option value="">All Locations</option>
                  {uniqueDealers.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </td>
              <td></td>
              <td style={{ padding: '4px' }}>
                <select
                  value={filterDept}
                  onChange={(e) => { setFilterDept(e.target.value); setCurrentPage(1); }}
                  style={{ width: '100%', fontSize: '11px', padding: '2px 4px', border: '1px solid #cbd5e0', borderRadius: '2px' }}
                >
                  <option value="">All Depts</option>
                  {uniqueDepts.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </td>
              <td style={{ padding: '4px' }}>
                <select
                  value={filterCategory}
                  onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
                  style={{ width: '100%', fontSize: '11px', padding: '2px 4px', border: '1px solid #cbd5e0', borderRadius: '2px' }}
                >
                  <option value="">All Categories</option>
                  {uniqueCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </td>
              <td></td>
              <td style={{ padding: '4px' }}>
                <select
                  value={filterAgeCat}
                  onChange={(e) => { setFilterAgeCat(e.target.value); setCurrentPage(1); }}
                  style={{ width: '100%', fontSize: '11px', padding: '2px 4px', border: '1px solid #cbd5e0', borderRadius: '2px' }}
                >
                  <option value="">All Age Cats</option>
                  {uniqueAgeCats.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </td>
              <td style={{ padding: '4px' }}>
                <select
                  value={filterAdvisor}
                  onChange={(e) => { setFilterAdvisor(e.target.value); setCurrentPage(1); }}
                  style={{ width: '100%', fontSize: '11px', padding: '2px 4px', border: '1px solid #cbd5e0', borderRadius: '2px' }}
                >
                  <option value="">All Advisors</option>
                  {uniqueAdvisors.map((ad) => <option key={ad} value={ad}>{ad}</option>)}
                </select>
              </td>
              <td colSpan={6}></td>
              <td style={{ padding: '4px' }}>
                <select
                  value={filterPartBo}
                  onChange={(e) => { setFilterPartBo(e.target.value); setCurrentPage(1); }}
                  style={{ width: '100%', fontSize: '11px', padding: '2px 4px', border: '1px solid #cbd5e0', borderRadius: '2px' }}
                >
                  <option value="">All</option>
                  <option value="YES">YES</option>
                  <option value="NO">NO</option>
                </select>
              </td>
              <td colSpan={7}></td>
              <td style={{ padding: '4px' }}>
                <select
                  value={filterMake}
                  onChange={(e) => { setFilterMake(e.target.value); setCurrentPage(1); }}
                  style={{ width: '100%', fontSize: '11px', padding: '2px 4px', border: '1px solid #cbd5e0', borderRadius: '2px' }}
                >
                  <option value="">All Makes</option>
                  {uniqueMakes.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </td>
              <td colSpan={8}></td>
              {showExtendedCols && <td colSpan={4}></td>}
            </tr>
          </thead>
          <tbody>
            {displayedRows.length === 0 ? (
              <tr>
                <td colSpan={32 + (showExtendedCols ? 4 : 0)} style={{ textAlign: 'center', padding: '30px', color: '#718096' }}>
                  No matching Open RO records found.
                </td>
              </tr>
            ) : (
              displayedRows.map((row) => {
                const isExp = expandedRows[row.ro_no] ?? false;
                const rowClass = getRowClassName(row);
                const edit = editingState[row.ro_no] || {
                  expectedClose: row.expected_close_date,
                  category: row.category,
                  wtyDept: row.wty_dept === 'YES',
                  notes: row.advisor_notes || '',
                };

                // Inline row styles for visual recency
                let bgStyle = '#ffffff';
                if (rowClass === 'row-overdue') bgStyle = '#fdeeee';
                else if (rowClass === 'row-current') bgStyle = '#e8f8f0';
                else if (rowClass === 'row-recent') bgStyle = '#ebf8ff';

                return (
                  <React.Fragment key={row.ro_no}>
                    <tr style={{ background: bgStyle, borderBottom: '1px solid #e2e8f0', transition: 'background 0.15s' }}>
                      <td style={{ textAlign: 'center', cursor: 'pointer', userSelect: 'none', padding: '6px 4px' }} onClick={() => toggleRow(row.ro_no, row)}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '16px',
                          height: '16px',
                          borderRadius: '2px',
                          background: isExp ? '#e74c3c' : '#2b6cb0',
                          color: '#fff',
                          fontWeight: 700,
                          fontSize: '11px'
                        }}>
                          {isExp ? '−' : '+'}
                        </span>
                      </td>
                      <td style={{ padding: '6px 10px', fontWeight: 600, color: '#2d3748' }}>{row.dealer}</td>
                      <td style={{ padding: '6px 10px', fontFamily: 'monospace', fontWeight: 700, color: '#2b6cb0' }}>{row.ro_no}</td>
                      <td style={{ padding: '6px 10px', color: '#4a5568' }}>{row.department}</td>
                      <td style={{ padding: '6px 10px' }}>
                        <span style={{
                          background: row.category.includes('Vehicle') ? '#e8f8f0' : (row.category.includes('Parts') ? '#fef5e7' : '#edf2f7'),
                          color: row.category.includes('Vehicle') ? '#27ae60' : (row.category.includes('Parts') ? '#d97706' : '#4a5568'),
                          padding: '2px 6px',
                          borderRadius: '3px',
                          fontSize: '11px',
                          fontWeight: 600,
                        }}>
                          {row.category}
                        </span>
                      </td>
                      <td style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 700, color: row.age > 60 ? '#e74c3c' : '#2d3748' }}>
                        {row.age}
                      </td>
                      <td style={{ padding: '6px 10px' }}>
                        <span style={{
                          background: row.age_cat === 'CURRENT' ? '#e8f8f0' : (row.age_cat === '>120' ? '#fdeeee' : '#fef5e7'),
                          color: row.age_cat === 'CURRENT' ? '#27ae60' : (row.age_cat === '>120' ? '#e74c3c' : '#d97706'),
                          padding: '2px 6px',
                          borderRadius: '3px',
                          fontSize: '10.5px',
                          fontWeight: 700,
                        }}>
                          {row.age_cat}
                        </span>
                      </td>
                      <td style={{ padding: '6px 10px', fontWeight: 500 }}>{row.advisor}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 700, color: '#1a365d' }}>{row.open_ro_amt}</td>
                      <td style={{ padding: '6px 10px', color: '#718096' }}>{row.ro_date}</td>
                      <td style={{ padding: '6px 10px', color: '#718096' }}>{row.promised_date}</td>
                      <td style={{ padding: '6px 10px', color: '#718096' }}>{row.last_clock_date}</td>
                      <td style={{ padding: '6px 10px', color: '#718096' }}>{row.co_date || '—'}</td>
                      <td style={{ padding: '6px 10px', color: '#718096' }}>{row.delivery_date || '—'}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'center', fontWeight: 600, color: row.part_bo === 'YES' ? '#e74c3c' : '#a0aec0' }}>
                        {row.part_bo}
                      </td>
                      <td style={{ padding: '6px 10px', color: '#4a5568' }}>{row.last_update}</td>
                      <td style={{ padding: '6px 10px', fontWeight: rowClass === 'row-overdue' ? 700 : 500, color: rowClass === 'row-overdue' ? '#e74c3c' : '#2d3748' }}>
                        {row.expected_close_date}
                      </td>
                      <td style={{ padding: '6px 10px', color: '#4a5568' }}>{row.c_inv_status}</td>
                      <td style={{ padding: '6px 10px', color: '#4a5568' }}>{row.i_inv_status}</td>
                      <td style={{ padding: '6px 10px', color: '#4a5568' }}>{row.w_inv_status}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'center', fontWeight: 600, color: row.wty_dept === 'YES' ? '#27ae60' : '#a0aec0' }}>
                        {row.wty_dept}
                      </td>
                      <td style={{ padding: '6px 10px', fontWeight: 600 }}>{row.customer_name}</td>
                      <td style={{ padding: '6px 10px' }}>{row.make}</td>
                      <td style={{ padding: '6px 10px' }}>{row.carline}</td>
                      <td style={{ padding: '6px 10px', fontFamily: 'monospace', fontWeight: 600, color: '#2b6cb0' }}>{row.rego}</td>
                      <td style={{ padding: '6px 10px', color: '#718096' }}>{row.stock_no || '—'}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{row.open_c_cost}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{row.open_w_cost}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{row.open_i_cost}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{row.open_c_hrs}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{row.open_w_hrs}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{row.open_i_hrs}</td>
                      {showExtendedCols && (
                        <>
                          <td style={{ padding: '6px 10px', textAlign: 'right' }}>{row.open_c_amt || '$0.00'}</td>
                          <td style={{ padding: '6px 10px', textAlign: 'right' }}>{row.open_w_amt || '$0.00'}</td>
                          <td style={{ padding: '6px 10px', textAlign: 'right' }}>{row.open_i_amt || '$0.00'}</td>
                          <td style={{ padding: '6px 10px', color: '#4a5568' }}>{row.advisor_notes || '—'}</td>
                        </>
                      )}
                    </tr>

                    {/* Expandable Slide-down Row Details Form */}
                    {isExp && (
                      <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e0' }}>
                        <td colSpan={32 + (showExtendedCols ? 4 : 0)} style={{ padding: '16px 24px' }}>
                          <div style={{
                            background: '#ffffff',
                            border: '1px solid #cbd5e0',
                            borderRadius: '6px',
                            padding: '16px 20px',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
                              <strong style={{ fontSize: '13px', color: '#1a365d' }}>
                                📋 Repair Order Details & Notes — RO #{row.ro_no} ({row.dealer})
                              </strong>
                              <span style={{ fontSize: '11px', color: '#718096' }}>
                                Vehicle: <strong>{row.make} {row.carline}</strong> ({row.rego}) | Customer: <strong>{row.customer_name}</strong>
                              </span>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', alignItems: 'start' }}>
                              <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#4a5568', marginBottom: '4px' }}>
                                  Expected Close Date:
                                </label>
                                <input
                                  type="text"
                                  value={edit.expectedClose}
                                  onChange={(e) => setEditingState((s) => ({
                                    ...s,
                                    [row.ro_no]: { ...edit, expectedClose: e.target.value }
                                  }))}
                                  placeholder="DD/MM/YY"
                                  style={{
                                    width: '100%',
                                    padding: '6px 10px',
                                    border: '1px solid #cbd5e0',
                                    borderRadius: '4px',
                                    fontSize: '12px',
                                    fontWeight: 600
                                  }}
                                />
                              </div>

                              <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#4a5568', marginBottom: '4px' }}>
                                  Category:
                                </label>
                                <select
                                  value={edit.category}
                                  onChange={(e) => setEditingState((s) => ({
                                    ...s,
                                    [row.ro_no]: { ...edit, category: e.target.value }
                                  }))}
                                  style={{
                                    width: '100%',
                                    padding: '6px 10px',
                                    border: '1px solid #cbd5e0',
                                    borderRadius: '4px',
                                    fontSize: '12px',
                                    fontWeight: 600
                                  }}
                                >
                                  {uniqueCategories.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600, color: '#4a5568', marginTop: '22px', cursor: 'pointer' }}>
                                  <input
                                    type="checkbox"
                                    checked={edit.wtyDept}
                                    onChange={(e) => setEditingState((s) => ({
                                      ...s,
                                      [row.ro_no]: { ...edit, wtyDept: e.target.checked }
                                    }))}
                                  />
                                  <span>Warranty Dept Flag</span>
                                </label>
                              </div>
                            </div>

                            <div style={{ marginTop: '12px' }}>
                              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#4a5568', marginBottom: '4px' }}>
                                Advisor Notes:
                              </label>
                              <textarea
                                value={edit.notes}
                                onChange={(e) => setEditingState((s) => ({
                                  ...s,
                                  [row.ro_no]: { ...edit, notes: e.target.value }
                                }))}
                                placeholder="Enter repair status notes, parts arrival timeline, or customer communication..."
                                rows={2}
                                style={{
                                  width: '100%',
                                  padding: '8px 10px',
                                  border: '1px solid #cbd5e0',
                                  borderRadius: '4px',
                                  fontSize: '12px',
                                  fontFamily: 'inherit',
                                  outline: 'none',
                                }}
                              />
                            </div>

                            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                              <button
                                className="btn-secondary"
                                onClick={() => toggleRow(row.ro_no, row)}
                              >
                                Close
                              </button>
                              <button
                                className="btn-primary"
                                onClick={() => handleSaveNotes(row.ro_no)}
                                style={{ padding: '6px 16px', fontSize: '12px' }}
                              >
                                Save Changes
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer Controls */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: '14px',
        flexWrap: 'wrap',
        gap: '10px',
        fontSize: '12px',
        color: '#4a5568'
      }}>
        <div>
          Showing {totalEntries === 0 ? 0 : (currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, totalEntries)} of {totalEntries} entries
          {totalEntries < items.length && ` (filtered from ${items.length} total entries)`}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            className="btn-secondary"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            style={{ opacity: currentPage === 1 ? 0.5 : 1, padding: '4px 10px', fontSize: '11px' }}
          >
            Previous
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              style={{
                padding: '4px 9px',
                fontSize: '11px',
                fontWeight: currentPage === page ? 700 : 500,
                background: currentPage === page ? '#2c5e9e' : '#ffffff',
                color: currentPage === page ? '#ffffff' : '#2d3748',
                border: '1px solid #cbd5e0',
                borderRadius: '3px',
                cursor: 'pointer'
              }}
            >
              {page}
            </button>
          ))}

          <button
            className="btn-secondary"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            style={{ opacity: currentPage === totalPages ? 0.5 : 1, padding: '4px 10px', fontSize: '11px' }}
          >
            Next
          </button>
        </div>
      </div>

      {/* Bottom Color Legend matching original screenshot */}
      <div style={{ marginTop: '24px' }}>
        <table style={{
          width: '100%',
          maxWidth: '850px',
          borderCollapse: 'collapse',
          fontSize: '12px',
          border: '1px solid #cbd5e0',
          borderRadius: '4px',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
        }}>
          <thead>
            <tr style={{ background: '#2c5e9e', color: '#ffffff' }}>
              <th colSpan={4} style={{ padding: '6px 12px', textAlign: 'left', fontWeight: 700, fontSize: '12px' }}>
                Legend
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ background: '#e8f8f0', color: '#166534', padding: '8px 14px', fontWeight: 600, borderRight: '1px solid #e2e8f0' }}>
                ● Updated within last 24 hours
              </td>
              <td style={{ background: '#ebf8ff', color: '#1e40af', padding: '8px 14px', fontWeight: 600, borderRight: '1px solid #e2e8f0' }}>
                ● Updated within last 5 days
              </td>
              <td style={{ background: '#ffffff', color: '#4a5568', padding: '8px 14px', fontWeight: 600, borderRight: '1px solid #e2e8f0' }}>
                ● Updated more than 5 days ago
              </td>
              <td style={{ background: '#fdeeee', color: '#991b1b', padding: '8px 14px', fontWeight: 600 }}>
                ● Expected close date has expired
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
