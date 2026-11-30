"use client";

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useDealer } from '@/context/DealerContext';
import { useAuth } from '@/context/AuthContext';
import { settingsFetch } from '@/lib/settingsApi';
import { downloadXLS } from '@/utils/exportUtils';

interface DealerRecord {
  id: number;
  name: string;
  shortName?: string;
  storeCode?: string;
  acctgStoreNo?: string;
  make?: string;
  accountEmail?: string;
  groupCode?: string;
  status?: string;
  licenceExpiry?: string;
  parentExpiry?: string;
  isGroup: boolean;
  parentId?: number | null;
}

interface UserRecord {
  id: string;
  name: string;
  email: string;
  status: string;
  isActive: boolean;
  twoFactorStatus: string;
  twoFactorEnabled: boolean;
  lastLogin: string | null;
  role: string;
  dealership: string;
  dealerId: number;
  defaultView: string;
  serviceAccess: boolean;
  partsAccess: boolean;
}

type SortKey =
  | 'name'
  | 'email'
  | 'status'
  | 'twoFactorStatus'
  | 'lastLogin'
  | 'role'
  | 'dealership'
  | 'defaultView'
  | 'serviceAccess'
  | 'partsAccess';

export default function DealerSettingsPage() {
  const { dealerId, setDealerId } = useDealer();
  const { user: currentUser } = useAuth();
  const isAdmin = (currentUser?.role || '').toUpperCase() === 'ADMIN';

  const [allDealers, setAllDealers] = useState<DealerRecord[]>([]);
  const [dealerForm, setDealerForm] = useState<DealerRecord | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingDealer, setSavingDealer] = useState(false);

  // Table state
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);

  // User Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Standard User',
    dealerId: 783,
    isActive: true,
    twoFactorEnabled: false,
    defaultView: 'Home',
    serviceAccess: true,
    partsAccess: true,
  });
  const [savingUser, setSavingUser] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dealersRes, usersRes] = await Promise.all([
        settingsFetch<DealerRecord[]>('/dealers'),
        settingsFetch<UserRecord[]>(`/settings/users?dealerId=${dealerId}`),
      ]);
      setAllDealers(dealersRes || []);
      const selected =
        dealersRes.find((d) => String(d.id) === String(dealerId)) || dealersRes[0] || null;
      setDealerForm(selected ? { ...selected } : null);
      setUsers(usersRes || []);
    } catch (err: any) {
      showToast('error', err.message || 'Failed to load dealer settings');
    } finally {
      setLoading(false);
    }
  }, [dealerId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveDealer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealerForm || !isAdmin) return;
    setSavingDealer(true);
    try {
      const updated = await settingsFetch<DealerRecord>(`/dealers/${dealerForm.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: dealerForm.name,
          storeCode: dealerForm.storeCode,
          acctgStoreNo: dealerForm.acctgStoreNo,
          make: dealerForm.make,
          accountEmail: dealerForm.accountEmail,
          groupCode: dealerForm.groupCode,
          status: dealerForm.status,
          licenceExpiry: dealerForm.licenceExpiry,
          parentId: dealerForm.parentId ?? null,
        }),
      });
      setDealerForm(updated);
      setAllDealers((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      showToast('success', `Dealer details saved for ${updated.name}`);
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save dealer details');
    } finally {
      setSavingDealer(false);
    }
  };

  const openAddUser = () => {
    setEditingUser(null);
    setUserForm({
      name: '',
      email: '',
      password: '',
      role: 'Standard User',
      dealerId: Number(dealerId) || 783,
      isActive: true,
      twoFactorEnabled: false,
      defaultView: 'Home',
      serviceAccess: true,
      partsAccess: true,
    });
    setModalOpen(true);
  };

  const openEditUser = (u: UserRecord) => {
    setEditingUser(u);
    setUserForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      dealerId: u.dealerId,
      isActive: u.isActive,
      twoFactorEnabled: u.twoFactorEnabled,
      defaultView: u.defaultView || 'Home',
      serviceAccess: u.serviceAccess,
      partsAccess: u.partsAccess,
    });
    setModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUser(true);
    try {
      const targetDealer = allDealers.find((d) => d.id === Number(userForm.dealerId));
      const payload: Record<string, any> = {
        name: userForm.name,
        email: userForm.email,
        role: userForm.role,
        dealerId: Number(userForm.dealerId),
        dealership: targetDealer?.name || 'Booran Cheltenham Group',
        isActive: userForm.isActive,
        twoFactorEnabled: userForm.twoFactorEnabled,
        defaultView: userForm.defaultView,
        serviceAccess: userForm.serviceAccess,
        partsAccess: userForm.partsAccess,
      };
      if (userForm.password.trim()) {
        payload.password = userForm.password.trim();
      }

      if (editingUser) {
        await settingsFetch(`/settings/users/${editingUser.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast('success', `Updated user ${userForm.name}`);
      } else {
        await settingsFetch('/settings/users', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('success', `Created user ${userForm.name}`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save user');
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (u: UserRecord) => {
    if (!confirm(`Are you sure you want to delete user ${u.name} (${u.email})?`)) return;
    try {
      await settingsFetch(`/settings/users/${u.id}`, { method: 'DELETE' });
      showToast('success', `Deleted user ${u.name}`);
      await loadData();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to delete user');
    }
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => {
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        u.dealership.toLowerCase().includes(q) ||
        u.status.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const av = String((a as any)[sortKey] ?? '').toLowerCase();
      const bv = String((b as any)[sortKey] ?? '').toLowerCase();
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [users, search, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedUsers = filteredUsers.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExportUsers = () => {
    const headers = [
      'Name',
      'Email',
      'Status',
      '2FA Status',
      'Last Login',
      'Role',
      'Dealer',
      'Default View',
      'SERVICE',
      'PARTS',
    ];
    const rows = filteredUsers.map((u) => [
      u.name,
      u.email,
      u.status,
      u.twoFactorStatus,
      u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never',
      u.role,
      u.dealership,
      u.defaultView,
      u.serviceAccess ? 'Yes' : 'No',
      u.partsAccess ? 'Yes' : 'No',
    ]);
    downloadXLS(`dealer_users_${dealerId}`, headers, rows, 'Users');
  };

  const formatLastLogin = (iso: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-AU', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="settings-page-container">
      {toast && <div className={`settings-toast ${toast.type}`}>{toast.text}</div>}

      <div className="settings-page-header">
        <h1 className="settings-page-title">Dealer Setup Details</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {!isAdmin && (
            <span
              style={{
                fontSize: '12px',
                color: '#64748b',
                background: '#f1f5f9',
                padding: '4px 10px',
                borderRadius: '4px',
              }}
            >
              Read-only view ({currentUser?.role})
            </span>
          )}
        </div>
      </div>

      {/* Section A: Dealer Setup Details */}
      <div className="settings-card">
        {loading && !dealerForm ? (
          <div style={{ padding: '24px', color: '#64748b' }}>Loading dealer setup...</div>
        ) : dealerForm ? (
          <form onSubmit={handleSaveDealer}>
            <div style={{ maxWidth: '720px' }}>
              <table className="settings-form-table" style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 8px' }}>
                <tbody>
                  <tr>
                    <td style={{ width: '230px', fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: '16px' }}>
                        <span
                          style={{
                            cursor: dealerForm.parentId ? 'pointer' : 'default',
                          }}
                          onClick={() => {
                            if (dealerForm.parentId) setDealerId(String(dealerForm.parentId));
                          }}
                          title={dealerForm.parentId ? 'Switch to parent' : undefined}
                        >
                          Parent
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: 700 }}>
                          Expiry:{' '}
                          <span style={{ color: '#16a34a' }}>
                            {dealerForm.parentExpiry || '2027-07-01'}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td>
                      <select
                        className="settings-select"
                        style={{ width: '100%' }}
                        disabled={!isAdmin}
                        value={dealerForm.parentId ?? ''}
                        onChange={(e) =>
                          setDealerForm({
                            ...dealerForm,
                            parentId: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                      >
                        <option value="">No Parent</option>
                        {allDealers
                          .filter((d) => d.id !== dealerForm.id)
                          .map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                      </select>
                    </td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>ID</td>
                    <td>
                      <input
                        type="text"
                        className="settings-input"
                        style={{ width: '100%' }}
                        disabled
                        value={dealerForm.id}
                      />
                    </td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>Dealer</td>
                    <td>
                      <input
                        type="text"
                        className="settings-input"
                        style={{ width: '100%' }}
                        disabled={!isAdmin}
                        value={dealerForm.name || ''}
                        onChange={(e) => setDealerForm({ ...dealerForm, name: e.target.value })}
                      />
                    </td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>Store No</td>
                    <td>
                      <input
                        type="text"
                        className="settings-input"
                        style={{ width: '100%' }}
                        disabled={!isAdmin}
                        value={dealerForm.storeCode || ''}
                        onChange={(e) =>
                          setDealerForm({ ...dealerForm, storeCode: e.target.value })
                        }
                      />
                    </td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>
                      Acctg Store No
                    </td>
                    <td>
                      <input
                        type="text"
                        className="settings-input"
                        style={{ width: '100%' }}
                        disabled={!isAdmin}
                        value={dealerForm.acctgStoreNo || ''}
                        onChange={(e) =>
                          setDealerForm({ ...dealerForm, acctgStoreNo: e.target.value })
                        }
                      />
                    </td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>Make</td>
                    <td>
                      <input
                        type="text"
                        className="settings-input"
                        style={{ width: '100%' }}
                        disabled={!isAdmin}
                        value={dealerForm.make || ''}
                        onChange={(e) => setDealerForm({ ...dealerForm, make: e.target.value })}
                      />
                    </td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>
                      Account Email
                    </td>
                    <td>
                      <input
                        type="email"
                        className="settings-input"
                        style={{ width: '100%' }}
                        disabled={!isAdmin}
                        value={dealerForm.accountEmail || ''}
                        onChange={(e) =>
                          setDealerForm({ ...dealerForm, accountEmail: e.target.value })
                        }
                      />
                    </td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>
                      Group Code
                    </td>
                    <td>
                      <input
                        type="text"
                        className="settings-input"
                        style={{ width: '100%' }}
                        disabled={!isAdmin}
                        value={dealerForm.groupCode || ''}
                        onChange={(e) =>
                          setDealerForm({ ...dealerForm, groupCode: e.target.value })
                        }
                      />
                    </td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>Status</td>
                    <td>
                      <select
                        className="settings-select"
                        style={{ width: '100%' }}
                        disabled={!isAdmin}
                        value={dealerForm.status || 'Active'}
                        onChange={(e) => setDealerForm({ ...dealerForm, status: e.target.value })}
                      >
                        <option value="Active">Active</option>
                        <option value="Deactivated">Deactivated</option>
                      </select>
                    </td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: 700, color: '#1e293b', fontSize: '13px' }}>
                      Licence Expiry
                    </td>
                    <td>
                      <input
                        type="text"
                        className="settings-input"
                        style={{ width: '100%' }}
                        disabled={!isAdmin}
                        value={dealerForm.licenceExpiry || ''}
                        onChange={(e) =>
                          setDealerForm({ ...dealerForm, licenceExpiry: e.target.value })
                        }
                      />
                    </td>
                  </tr>
                </tbody>
              </table>

              {isAdmin && (
                <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="settings-save-btn" disabled={savingDealer}>
                    {savingDealer ? 'Saving...' : 'Save Dealer Details'}
                  </button>
                </div>
              )}
            </div>
          </form>
        ) : null}
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid #cbd5e1', margin: '24px 0' }} />

      {/* Section B: Users */}
      <div className="settings-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '14px',
          }}
        >
          <h2 className="settings-section-title" style={{ marginBottom: 0 }}>
            Users
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" onClick={handleExportUsers}>
              Export Excel
            </button>
            {isAdmin && (
              <button type="button" className="settings-save-btn" onClick={openAddUser}>
                + Add User
              </button>
            )}
          </div>
        </div>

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
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}>
            <span>Show</span>
            <select
              className="settings-select"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span>entries</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px' }}>
            <label htmlFor="user-search">Search:</label>
            <input
              id="user-search"
              type="search"
              className="settings-input"
              placeholder="Filter users..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        <div className="table-wrapper" style={{ marginBottom: '12px' }}>
          <table className="report-table">
            <thead>
              <tr>
                <th style={{ width: '48px', textAlign: 'center' }} />
                {(
                  [
                    ['name', 'Name'],
                    ['email', 'Email'],
                    ['status', 'Status'],
                    ['twoFactorStatus', '2FA Status'],
                    ['lastLogin', 'Last Login'],
                    ['role', 'Role'],
                    ['dealership', 'Dealer'],
                    ['defaultView', 'Default View'],
                    ['serviceAccess', 'SERVICE'],
                    ['partsAccess', 'PARTS'],
                  ] as [SortKey, string][]
                ).map(([key, label]) => (
                  <th
                    key={key}
                    onClick={() => handleSort(key)}
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                  >
                    {label}{' '}
                    <span style={{ fontSize: '10px', opacity: sortKey === key ? 1 : 0.45 }}>
                      {sortKey === key ? (sortAsc ? '▲' : '▼') : '⇅'}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagedUsers.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center" style={{ padding: '20px', color: '#64748b' }}>
                    No users found.
                  </td>
                </tr>
              ) : (
                pagedUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="text-center">
                      <button
                        type="button"
                        className="settings-icon-btn blue"
                        title={`Edit ${u.name}`}
                        onClick={() => openEditUser(u)}
                        disabled={!isAdmin && currentUser?.id !== u.id}
                      >
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>
                    </td>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.isActive ? 'badge-green' : 'badge-red'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td>{u.twoFactorStatus}</td>
                    <td>{formatLastLogin(u.lastLogin)}</td>
                    <td>{u.role}</td>
                    <td>{u.dealership}</td>
                    <td>{u.defaultView}</td>
                    <td className="text-center" style={{ color: '#16a34a', fontWeight: 700 }}>
                      {u.serviceAccess ? '✔' : '—'}
                    </td>
                    <td className="text-center" style={{ color: '#16a34a', fontWeight: 700 }}>
                      {u.partsAccess ? '✔' : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            fontSize: '12.5px',
            color: '#475569',
          }}
        >
          <div>
            Showing {filteredUsers.length === 0 ? 0 : (safePage - 1) * pageSize + 1} to{' '}
            {Math.min(safePage * pageSize, filteredUsers.length)} of {filteredUsers.length} entries
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span
              style={{
                padding: '6px 12px',
                background: '#2c5e9e',
                color: '#ffffff',
                borderRadius: '4px',
                fontWeight: 600,
              }}
            >
              {safePage}
            </span>
            <button
              type="button"
              className="btn-secondary"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              width: '100%',
              maxWidth: '520px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            }}
          >
            <div
              style={{
                background: '#2c5e9e',
                color: '#ffffff',
                padding: '14px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h3 style={{ fontSize: '15px', fontWeight: 700 }}>
                {editingUser ? `Edit User: ${editingUser.name}` : 'Add New User'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '18px',
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveUser} style={{ padding: '20px', display: 'grid', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Name</label>
                <input
                  type="text"
                  required
                  className="settings-input"
                  style={{ width: '100%' }}
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Email</label>
                <input
                  type="email"
                  required
                  className="settings-input"
                  style={{ width: '100%' }}
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
                  {editingUser ? 'New Password (leave blank to keep current)' : 'Password'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={6}
                  className="settings-input"
                  style={{ width: '100%' }}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                />
              </div>

              <div className="responsive-modal-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Role</label>
                  <select
                    className="settings-select"
                    style={{ width: '100%' }}
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="Standard User">Standard User</option>
                    <option value="Manager">Manager</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Dealer</label>
                  <select
                    className="settings-select"
                    style={{ width: '100%' }}
                    value={userForm.dealerId}
                    onChange={(e) =>
                      setUserForm({ ...userForm, dealerId: Number(e.target.value) })
                    }
                  >
                    {allDealers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="responsive-modal-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>Status</label>
                  <select
                    className="settings-select"
                    style={{ width: '100%' }}
                    value={userForm.isActive ? 'Active' : 'Inactive'}
                    onChange={(e) =>
                      setUserForm({ ...userForm, isActive: e.target.value === 'Active' })
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>2FA Status</label>
                  <select
                    className="settings-select"
                    style={{ width: '100%' }}
                    value={userForm.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        twoFactorEnabled: e.target.value === 'Enabled',
                      })
                    }
                  >
                    <option value="Disabled">Disabled</option>
                    <option value="Enabled">Enabled</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
                    Default View
                  </label>
                  <select
                    className="settings-select"
                    style={{ width: '100%' }}
                    value={userForm.defaultView}
                    onChange={(e) => setUserForm({ ...userForm, defaultView: e.target.value })}
                  >
                    <option value="Home">Home</option>
                    <option value="Service">Service</option>
                    <option value="Parts">Parts</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '20px', paddingTop: '4px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={userForm.serviceAccess}
                    onChange={(e) =>
                      setUserForm({ ...userForm, serviceAccess: e.target.checked })
                    }
                  />
                  <span>SERVICE Access</span>
                </label>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={userForm.partsAccess}
                    onChange={(e) =>
                      setUserForm({ ...userForm, partsAccess: e.target.checked })
                    }
                  />
                  <span>PARTS Access</span>
                </label>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '10px',
                  paddingTop: '12px',
                  borderTop: '1px solid #e2e8f0',
                }}
              >
                <div>
                  {editingUser && isAdmin && editingUser.id !== currentUser?.id && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ color: '#dc2626', borderColor: '#fecaca' }}
                      onClick={() => {
                        setModalOpen(false);
                        handleDeleteUser(editingUser);
                      }}
                    >
                      Delete User
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="settings-save-btn" disabled={savingUser}>
                    {savingUser ? 'Saving...' : editingUser ? 'Save User' : 'Create User'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

