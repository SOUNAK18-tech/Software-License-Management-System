export const LICENSE_STATUSES = ['Active', 'Expiring Soon', 'Expired', 'Suspended'];

/**
 * Returns the configured threshold (in days) for "Expiring Soon" warnings.
 */
export function getExpiringSoonDays() {
  const parsed = Number(process.env.EXPIRING_SOON_DAYS);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 30;
}

/**
 * Computes whole calendar days remaining between referenceDate and expiryDate (in UTC).
 * Negative means already expired; 0 means expires today.
 */
export function getDaysUntilExpiry(expiryDate, referenceDate = new Date()) {
  const exp = new Date(expiryDate);
  const ref = new Date(referenceDate);

  if (Number.isNaN(exp.getTime())) {
    return null;
  }

  const expUtc = Date.UTC(exp.getUTCFullYear(), exp.getUTCMonth(), exp.getUTCDate());
  const refUtc = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());

  const MS_PER_DAY = 1000 * 60 * 60 * 24;
  return Math.round((expUtc - refUtc) / MS_PER_DAY);
}

/**
 * Automatically classifies a license as Active, Expiring Soon, or Expired
 * based on its expiry date.
 */
export function classifyLicenseStatus(expiryDate, referenceDate = new Date()) {
  const daysRemaining = getDaysUntilExpiry(expiryDate, referenceDate);
  if (daysRemaining === null) {
    return 'Expired';
  }
  if (daysRemaining < 0) {
    return 'Expired';
  }
  if (daysRemaining <= getExpiringSoonDays()) {
    return 'Expiring Soon';
  }
  return 'Active';
}

/**
 * Generates an actionable warning payload for UI banners and table badges.
 */
export function buildExpiryWarning(status, daysRemaining) {
  if (status === 'Suspended') {
    return {
      level: 'muted',
      message: 'License is currently suspended by an administrator.',
    };
  }

  if (status === 'Expired') {
    if (daysRemaining !== null && daysRemaining < 0) {
      const daysOverdue = Math.abs(daysRemaining);
      return {
        level: 'danger',
        message: `Expired ${daysOverdue} day${daysOverdue === 1 ? '' : 's'} ago. Renewal required immediately.`,
      };
    }
    return {
      level: 'danger',
      message: 'License status is Expired. Renewal required.',
    };
  }

  if (status === 'Expiring Soon') {
    if (daysRemaining === 0) {
      return {
        level: 'warning',
        message: 'Expires today! Renew immediately to avoid service interruption.',
      };
    }
    if (daysRemaining !== null && daysRemaining > 0) {
      return {
        level: 'warning',
        message: `Expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}. Schedule renewal soon.`,
      };
    }
    return {
      level: 'warning',
      message: 'License is marked as Expiring Soon.',
    };
  }

  if (daysRemaining !== null) {
    return {
      level: 'info',
      message: `Valid for ${daysRemaining} more day${daysRemaining === 1 ? '' : 's'}.`,
    };
  }

  return {
    level: 'info',
    message: 'License is active.',
  };
}

/**
 * Resolves the effective status for a stored license document and constructs
 * derived metadata (`daysRemaining`, `computedStatus`, `expiryWarning`).
 */
export function enrichLicenseWithExpiry(licenseDoc, referenceDate = new Date()) {
  const raw = typeof licenseDoc.toObject === 'function' ? licenseDoc.toObject() : { ...licenseDoc };
  const daysRemaining = getDaysUntilExpiry(raw.expiryDate, referenceDate);
  const computedStatus = classifyLicenseStatus(raw.expiryDate, referenceDate);

  let effectiveStatus = computedStatus;
  if (raw.statusOverride && LICENSE_STATUSES.includes(raw.licenseStatus)) {
    // An expired date cannot remain Active unless the expiry date is extended,
    // while Suspended or manual Expired/Expiring Soon overrides are preserved.
    if (daysRemaining !== null && daysRemaining < 0 && raw.licenseStatus !== 'Suspended') {
      effectiveStatus = 'Expired';
    } else {
      effectiveStatus = raw.licenseStatus;
    }
  }

  return {
    ...raw,
    licenseStatus: effectiveStatus,
    computedStatus,
    daysRemaining,
    expiryWarning: buildExpiryWarning(effectiveStatus, daysRemaining),
  };
}
