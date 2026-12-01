import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { licenseApi } from '../services/api.js';
import Sidebar from '../components/Sidebar.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import ExpiryNotifications from '../components/ExpiryNotifications.jsx';
import SearchFilterBar from '../components/SearchFilterBar.jsx';
import LicenseTable from '../components/LicenseTable.jsx';
import LicenseModal from '../components/LicenseModal.jsx';
import UserManagementPanel from '../components/UserManagementPanel.jsx';
import Toast from '../components/Toast.jsx';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [licenses, setLicenses] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    expiringSoon: 0,
    expired: 0,
    totalSeats: 0,
  });
  const [notifications, setNotifications] = useState([]);
  const [expiringSoonDays, setExpiringSoonDays] = useState(30);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [editingLicense, setEditingLicense] = useState(null);

  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const fetchLicenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await licenseApi.list({ search, status: statusFilter });
      setLicenses(res.licenses || []);
      setSummary(res.summary || {});
      setNotifications(res.notifications || []);
      if (res.meta?.expiringSoonDays !== undefined) {
        setExpiringSoonDays(res.meta.expiringSoonDays);
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to load licenses.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLicenses();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchLicenses]);

  function openAddModal() {
    setModalMode('add');
    setEditingLicense(null);
    setModalOpen(true);
  }

  function openEditModal(license) {
    setModalMode('edit');
    setEditingLicense(license);
    setModalOpen(true);
  }

  async function handleRenewFromAlert(licenseId) {
    const found = licenses.find((l) => l._id === licenseId);
    if (found) {
      openEditModal(found);
      return;
    }
    try {
      const res = await licenseApi.getById(licenseId);
      if (res.license) openEditModal(res.license);
    } catch (err) {
      showToast('error', err.message || 'Could not load license details.');
    }
  }

  async function handleModalSubmit(payload) {
    if (modalMode === 'edit' && editingLicense) {
      const res = await licenseApi.update(editingLicense._id, payload);
      showToast('success', res.message || 'License updated successfully.');
    } else {
      const res = await licenseApi.create(payload);
      showToast('success', res.message || 'License added successfully.');
    }
    await fetchLicenses();
  }

  async function handleDeleteLicense(license) {
    try {
      const res = await licenseApi.remove(license._id);
      showToast('success', res.message || 'License deleted.');
      await fetchLicenses();
    } catch (err) {
      showToast('error', err.message || 'Failed to delete license.');
    }
  }

  function handleSummaryCardFilter(nextStatus) {
    setStatusFilter(nextStatus);
    if (activeTab === 'notifications' || activeTab === 'users') {
      setActiveTab('licenses');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        notificationCount={notifications.length}
        onLogout={logout}
        mobileOpen={mobileOpen}
        onOpenMobile={() => setMobileOpen(true)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main className="lg:pl-68">
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Admin Header */}
          <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Administrator Dashboard</span>
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                Software License Governance
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Add, update, audit, and manage organization software licenses and expiry renewals.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={fetchLicenses}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                <span>Add Software License</span>
              </button>
            </div>
          </header>

          {activeTab === 'overview' && (
            <>
              <SummaryCards
                summary={summary}
                activeStatus={statusFilter}
                onFilterStatus={handleSummaryCardFilter}
              />

              <ExpiryNotifications
                notifications={notifications}
                isAdmin
                compact
                onRenewLicense={handleRenewFromAlert}
              />

              <div className="space-y-4">
                <SearchFilterBar
                  search={search}
                  onSearchChange={setSearch}
                  status={statusFilter}
                  onStatusChange={setStatusFilter}
                  onReset={() => {
                    setSearch('');
                    setStatusFilter('All');
                  }}
                  resultCount={licenses.length}
                />

                <LicenseTable
                  licenses={licenses}
                  loading={loading}
                  isAdmin
                  onEdit={openEditModal}
                  onDelete={handleDeleteLicense}
                />
              </div>
            </>
          )}

          {activeTab === 'licenses' && (
            <div className="space-y-4">
              <SearchFilterBar
                search={search}
                onSearchChange={setSearch}
                status={statusFilter}
                onStatusChange={setStatusFilter}
                onReset={() => {
                  setSearch('');
                  setStatusFilter('All');
                }}
                resultCount={licenses.length}
              />

              <LicenseTable
                licenses={licenses}
                loading={loading}
                isAdmin
                onEdit={openEditModal}
                onDelete={handleDeleteLicense}
              />
            </div>
          )}

          {activeTab === 'notifications' && (
            <ExpiryNotifications
              notifications={notifications}
              isAdmin
              onRenewLicense={handleRenewFromAlert}
            />
          )}

          {activeTab === 'users' && <UserManagementPanel onToast={showToast} />}
        </div>
      </main>

      <LicenseModal
        open={modalOpen}
        mode={modalMode}
        initialLicense={editingLicense}
        expiringSoonDays={expiringSoonDays}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
