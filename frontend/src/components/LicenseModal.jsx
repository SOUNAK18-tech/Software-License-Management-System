import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import {
  LICENSE_STATUSES,
  LICENSE_TYPES,
  previewExpiryClassification,
  toDateInputValue,
} from '../utils/formatters.js';

const EMPTY_FORM = {
  softwareName: '',
  licenseKey: '',
  licenseType: 'Subscription',
  vendor: '',
  purchaseDate: '',
  expiryDate: '',
  numberOfSeats: '10',
  licenseStatus: 'Auto',
  notes: '',
};

export default function LicenseModal({
  open,
  mode = 'add',
  initialLicense = null,
  expiringSoonDays = 30,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (mode === 'edit' && initialLicense) {
      setForm({
        softwareName: initialLicense.softwareName || '',
        licenseKey: initialLicense.licenseKey || '',
        licenseType: initialLicense.licenseType || 'Subscription',
        vendor: initialLicense.vendor || '',
        purchaseDate: toDateInputValue(initialLicense.purchaseDate),
        expiryDate: toDateInputValue(initialLicense.expiryDate),
        numberOfSeats: String(initialLicense.numberOfSeats ?? 1),
        licenseStatus: initialLicense.statusOverride
          ? initialLicense.licenseStatus
          : 'Auto',
        notes: initialLicense.notes || '',
      });
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setForm({
        ...EMPTY_FORM,
        purchaseDate: today,
      });
    }
  }, [open, mode, initialLicense]);

  if (!open) return null;

  const preview = previewExpiryClassification(form.expiryDate, expiringSoonDays);

  function handleChange(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // When admin updates expiryDate in edit mode, default status back to Auto unless they change it afterward
      if (field === 'expiryDate' && mode === 'edit') {
        next.licenseStatus = 'Auto';
      }
      return next;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.softwareName.trim() || !form.licenseKey.trim()) {
      setError('Software Name and License Key are required.');
      return;
    }

    if (!form.purchaseDate || !form.expiryDate) {
      setError('Purchase Date and Expiry Date are required.');
      return;
    }

    if (new Date(form.expiryDate) < new Date(form.purchaseDate)) {
      setError('Expiry Date must be on or after the Purchase Date.');
      return;
    }

    const seats = Number(form.numberOfSeats);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Number of Seats must be a whole number of at least 1.');
      return;
    }

    const payload = {
      softwareName: form.softwareName.trim(),
      licenseKey: form.licenseKey.trim().toUpperCase(),
      licenseType: form.licenseType,
      vendor: form.vendor.trim(),
      purchaseDate: form.purchaseDate,
      expiryDate: form.expiryDate,
      numberOfSeats: seats,
      notes: form.notes.trim(),
    };

    if (mode === 'edit') {
      if (form.licenseStatus === 'Auto') {
        payload.statusMode = 'auto';
      } else {
        payload.licenseStatus = form.licenseStatus;
      }
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save license.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {mode === 'edit' ? 'Update Software License' : 'Add Software License'}
            </h2>
            <p className="text-xs text-slate-500">
              {mode === 'edit'
                ? 'Modify license details, seats, expiry date, or administrative status.'
                : 'Register a new software license key into the central MongoDB inventory.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Software Name *
              </label>
              <input
                type="text"
                required
                value={form.softwareName}
                onChange={(e) => handleChange('softwareName', e.target.value)}
                placeholder="e.g., Microsoft 365 Enterprise"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                License Key *
              </label>
              <input
                type="text"
                required
                value={form.licenseKey}
                onChange={(e) => handleChange('licenseKey', e.target.value.toUpperCase())}
                placeholder="e.g., MS365-ENT-9941-ABCD"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm uppercase focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                License Type *
              </label>
              <select
                value={form.licenseType}
                onChange={(e) => handleChange('licenseType', e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              >
                {LICENSE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Number of Seats *
              </label>
              <input
                type="number"
                min={1}
                step={1}
                required
                value={form.numberOfSeats}
                onChange={(e) => handleChange('numberOfSeats', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Purchase Date *
              </label>
              <input
                type="date"
                required
                value={form.purchaseDate}
                onChange={(e) => handleChange('purchaseDate', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Expiry Date *
              </label>
              <input
                type="date"
                required
                value={form.expiryDate}
                onChange={(e) => handleChange('expiryDate', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Vendor (Optional)
              </label>
              <input
                type="text"
                value={form.vendor}
                onChange={(e) => handleChange('vendor', e.target.value)}
                placeholder="e.g., Microsoft, JetBrains, Adobe"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            {mode === 'edit' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  License Status
                </label>
                <select
                  value={form.licenseStatus}
                  onChange={(e) => handleChange('licenseStatus', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                >
                  <option value="Auto">
                    Auto ({preview ? preview.status : 'Based on Expiry Date'})
                  </option>
                  {LICENSE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {preview && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
              Automatic expiry classification for <span className="font-semibold">{form.expiryDate}</span>:{' '}
              <span
                className={`font-semibold ${
                  preview.status === 'Expired'
                    ? 'text-rose-600'
                    : preview.status === 'Expiring Soon'
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {preview.status}
              </span>{' '}
              ({preview.days < 0 ? `${Math.abs(preview.days)} day(s) overdue` : `${preview.days} day(s) remaining`})
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Renewal contact, department allocation, or procurement notes..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : mode === 'edit'
                  ? 'Save Changes'
                  : 'Add License'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
