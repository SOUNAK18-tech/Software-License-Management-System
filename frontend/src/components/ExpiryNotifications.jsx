import { AlertOctagon, AlertTriangle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { formatDate } from '../utils/formatters.js';

export default function ExpiryNotifications({
  notifications = [],
  isAdmin = false,
  onRenewLicense,
  compact = false,
}) {
  if (!notifications.length) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-emerald-900">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <p className="text-sm font-semibold">All software licenses are in good standing</p>
          <p className="text-xs text-emerald-700">
            No licenses are currently expired or expiring within the warning window.
          </p>
        </div>
      </div>
    );
  }

  const displayed = compact ? notifications.slice(0, 4) : notifications;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Expiry Notifications ({notifications.length})
            </h3>
            <p className="text-xs text-slate-500">
              Automatic alerts for Expiring Soon and Expired software licenses
            </p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {displayed.map((item) => {
          const isExpired = item.licenseStatus === 'Expired';
          return (
            <div
              key={item._id}
              className={`flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center ${
                isExpired ? 'bg-rose-50/40' : 'bg-amber-50/30'
              }`}
            >
              <div className="flex items-start gap-3">
                {isExpired ? (
                  <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.softwareName}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        isExpired
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.licenseStatus}
                    </span>
                    <span className="font-mono text-xs text-slate-500">{item.licenseKey}</span>
                  </div>
                  <p
                    className={`mt-0.5 text-xs font-medium ${
                      isExpired ? 'text-rose-700' : 'text-amber-800'
                    }`}
                  >
                    {item.warning?.message} (Expiry: {formatDate(item.expiryDate)})
                  </p>
                </div>
              </div>

              {isAdmin && onRenewLicense && (
                <button
                  type="button"
                  onClick={() => onRenewLicense(item._id)}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-indigo-300 hover:text-indigo-700 sm:self-center"
                >
                  <span>Update / Renew</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {compact && notifications.length > 4 && (
        <div className="border-t border-slate-100 px-5 py-2.5 text-xs font-medium text-slate-500">
          Showing 4 of {notifications.length} alerts. Open the Expiry Alerts tab to review all.
        </div>
      )}
    </div>
  );
}
