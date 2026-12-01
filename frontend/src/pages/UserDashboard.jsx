import { useCallback, useEffect, useState } from 'react';
import { Eye, RefreshCw, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { licenseApi } from '../services/api.js';
import Sidebar from '../components/Sidebar.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import ExpiryNotifications from '../components/ExpiryNotifications.jsx';
import SearchFilterBar from '../components/SearchFilterBar.jsx';
import LicenseTable from '../components/LicenseTable.jsx';
import LicenseDetailsModal from '../components/LicenseDetailsModal.jsx';
import Toast from '../components/Toast.jsx';

export default function UserDashboard() {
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
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedLicense, setSelectedLicense] = useState(null);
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
    } catch (err) {
      showToast('error', err.message || 'Failed to load software licenses.');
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

  function handleSummaryCardFilter(nextStatus) {
    setStatusFilter(nextStatus);
    if (activeTab === 'notifications') {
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
          {/* Standard User Header */}
          <header className="flex flex-col justify-between gap-4 rounded-2xl border border-teal-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                <UserCheck className="h-3.5 w-3.5" />
                <span>Standard User Dashboard</span>
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                Software License Directory
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Browse active software entitlements, search available seats, and monitor expiry notices.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                <Eye className="h-3.5 w-3.5 text-teal-600" />
                <span>Read-Only Access</span>
              </div>
              <button
                type="button"
                onClick={fetchLicenses}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Refresh</span>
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

              <ExpiryNotifications notifications={notifications} compact />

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
                  isAdmin={false}
                  onViewDetails={setSelectedLicense}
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
                isAdmin={false}
                onViewDetails={setSelectedLicense}
              />
            </div>
          )}

          {activeTab === 'notifications' && (
            <ExpiryNotifications notifications={notifications} />
          )}
        </div>
      </main>

      <LicenseDetailsModal
        license={selectedLicense}
        onClose={() => setSelectedLicense(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
