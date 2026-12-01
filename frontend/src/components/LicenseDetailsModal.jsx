import { X } from 'lucide-react';
import { formatDate, getStatusBadgeStyle } from '../utils/formatters.js';

export default function LicenseDetailsModal({ license, onClose }) {
  if (!license) return null;

  const rows = [
    { label: 'Software Name', value: license.softwareName },
    { label: 'Vendor', value: license.vendor || 'Not specified' },
    { label: 'License Key', value: license.licenseKey, mono: true },
    { label: 'License Type', value: license.licenseType },
    { label: 'Number of Seats', value: String(license.numberOfSeats) },
    { label: 'Purchase Date', value: formatDate(license.purchaseDate) },
    { label: 'Expiry Date', value: formatDate(license.expiryDate) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">License Details</h2>
            <p className="text-xs text-slate-500">Read-only software entitlement record</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Current Status</div>
              <div className="mt-1 text-xs text-slate-700">
                {license.expiryWarning?.message}
              </div>
            </div>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadgeStyle(
                license.licenseStatus
              )}`}
            >
              {license.licenseStatus}
            </span>
          </div>

          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <dt className="font-medium text-slate-500">{row.label}</dt>
                <dd
                  className={`text-right font-semibold text-slate-900 ${
                    row.mono ? 'font-mono text-xs' : ''
                  }`}
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          {license.notes && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
              <div className="mb-1 font-semibold text-slate-900">Notes</div>
              <p>{license.notes}</p>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
