import { useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  KeyRound,
  Trash2,
} from 'lucide-react';
import {
  formatDate,
  getStatusBadgeStyle,
  getStatusDotStyle,
} from '../utils/formatters.js';

export default function LicenseTable({
  licenses = [],
  loading = false,
  isAdmin = false,
  onEdit,
  onDelete,
  onViewDetails,
}) {
  const [copiedId, setCopiedId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  async function handleCopy(id, keyText) {
    try {
      await navigator.clipboard.writeText(keyText);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
        <p className="mt-3 text-sm font-medium text-slate-500">
          Loading software licenses from MongoDB...
        </p>
      </div>
    );
  }

  if (!licenses.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
        <KeyRound className="mx-auto h-10 w-10 text-slate-300" />
        <h3 className="mt-3 text-base font-semibold text-slate-900">
          No matching software licenses found
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          {isAdmin
            ? 'Adjust your search/filter criteria or add a new software license.'
            : 'Try adjusting your search keywords or status filter.'}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
            <tr>
              <th className="px-5 py-3.5">Software</th>
              <th className="px-5 py-3.5">License Key</th>
              <th className="px-5 py-3.5">Type</th>
              <th className="px-5 py-3.5">Seats</th>
              <th className="px-5 py-3.5">Purchase Date</th>
              <th className="px-5 py-3.5">Expiry Date</th>
              <th className="px-5 py-3.5">Status & Warning</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {licenses.map((license) => {
              const isConfirming = confirmDeleteId === license._id;
              return (
                <tr key={license._id} className="transition hover:bg-slate-50/80">
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900">{license.softwareName}</div>
                    {license.vendor && (
                      <div className="text-xs text-slate-500">{license.vendor}</div>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700">
                      <span>{license.licenseKey}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(license._id, license.licenseKey)}
                        title="Copy license key"
                        className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                      >
                        {copiedId === license._id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-slate-700">
                    {license.licenseType}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap font-semibold text-slate-900">
                    {license.numberOfSeats}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                    {formatDate(license.purchaseDate)}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap font-medium text-slate-700">
                    {formatDate(license.expiryDate)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${getStatusBadgeStyle(
                        license.licenseStatus
                      )}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${getStatusDotStyle(
                          license.licenseStatus
                        )}`}
                      />
                      {license.licenseStatus}
                    </span>
                    {license.expiryWarning?.message && (
                      <div
                        className={`mt-1 max-w-56 text-xs ${
                          license.licenseStatus === 'Expired'
                            ? 'font-medium text-rose-600'
                            : license.licenseStatus === 'Expiring Soon'
                              ? 'font-medium text-amber-700'
                              : 'text-slate-500'
                        }`}
                      >
                        {license.expiryWarning.message}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    {isAdmin ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(license)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                onDelete(license);
                              }}
                              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(license._id)}
                            aria-label={`Delete ${license.softwareName}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onViewDetails(license)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Details</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
