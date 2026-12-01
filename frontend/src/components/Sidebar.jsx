import {
  BellRing,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';

export default function Sidebar({
  user,
  activeTab,
  onSelectTab,
  notificationCount,
  onLogout,
  mobileOpen,
  onCloseMobile,
  onOpenMobile,
}) {
  const isAdmin = user?.role === 'admin';

  const navItems = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'licenses', label: 'Software Licenses', icon: KeyRound },
    {
      id: 'notifications',
      label: 'Expiry Alerts',
      icon: BellRing,
      badge: notificationCount,
    },
    ...(isAdmin ? [{ id: 'users', label: 'Team Accounts', icon: Users }] : []),
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-5">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              isAdmin ? 'bg-indigo-600' : 'bg-teal-600'
            } text-white shadow-sm`}
          >
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">SLMS Portal</div>
            <div className="text-xs text-slate-400">License Management</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-4">
        <div
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
            isAdmin
              ? 'border-indigo-500/30 bg-indigo-500/15 text-indigo-200'
              : 'border-teal-500/30 bg-teal-500/15 text-teal-200'
          }`}
        >
          {isAdmin ? (
            <ShieldCheck className="h-4 w-4 shrink-0" />
          ) : (
            <UserIcon className="h-4 w-4 shrink-0" />
          )}
          <span>{isAdmin ? 'Administrator Console' : 'Standard User Workspace'}</span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? isAdmin
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 rounded-xl bg-slate-800/70 p-3">
          <div className="truncate text-sm font-semibold text-white">{user?.fullName}</div>
          <div className="truncate text-xs text-slate-400">@{user?.username}</div>
          <div className="truncate text-xs text-slate-400">{user?.email}</div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile header trigger */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobile}
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-bold text-slate-900">SLMS Portal</span>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            isAdmin ? 'bg-indigo-100 text-indigo-700' : 'bg-teal-100 text-teal-700'
          }`}
        >
          {isAdmin ? 'Admin' : 'User'}
        </span>
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 h-full w-72">{sidebarContent}</div>
        </div>
      )}

      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:block lg:w-68">
        {sidebarContent}
      </aside>
    </>
  );
}
