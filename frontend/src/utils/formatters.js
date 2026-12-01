export const LICENSE_TYPES = [
  'Subscription',
  'Perpetual',
  'Enterprise',
  'Volume',
  'OEM',
  'Trial',
];

export const LICENSE_STATUSES = ['Active', 'Expiring Soon', 'Expired', 'Suspended'];

export function formatDate(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function toDateInputValue(dateValue) {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function previewExpiryClassification(expiryDateStr, expiringSoonDays = 30) {
  if (!expiryDateStr) return null;
  const exp = new Date(`${expiryDateStr}T00:00:00Z`);
  if (Number.isNaN(exp.getTime())) return null;

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const expUtc = Date.UTC(exp.getUTCFullYear(), exp.getUTCMonth(), exp.getUTCDate());
  const days = Math.round((expUtc - todayUtc) / (1000 * 60 * 60 * 24));

  if (days < 0) {
    return { status: 'Expired', days };
  }
  if (days <= expiringSoonDays) {
    return { status: 'Expiring Soon', days };
  }
  return { status: 'Active', days };
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case 'Active':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'Expiring Soon':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'Expired':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'Suspended':
      return 'border-slate-200 bg-slate-100 text-slate-600';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-700';
  }
}

export function getStatusDotStyle(status) {
  switch (status) {
    case 'Active':
      return 'bg-emerald-500';
    case 'Expiring Soon':
      return 'bg-amber-500';
    case 'Expired':
      return 'bg-rose-500';
    case 'Suspended':
      return 'bg-slate-400';
    default:
      return 'bg-slate-400';
  }
}
