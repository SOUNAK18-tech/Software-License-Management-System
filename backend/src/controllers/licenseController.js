import SoftwareLicense, { LICENSE_TYPES } from '../models/SoftwareLicense.js';
import {
  LICENSE_STATUSES,
  classifyLicenseStatus,
  enrichLicenseWithExpiry,
  getExpiringSoonDays,
} from '../utils/licenseExpiry.js';

function parseValidDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Synchronizes stored status fields in MongoDB when date-driven statuses
 * have transitioned (e.g., Active -> Expiring Soon -> Expired).
 */
async function syncStaleStatuses(rawDocs, enrichedDocs) {
  const bulkOps = [];

  for (let i = 0; i < rawDocs.length; i += 1) {
    const raw = rawDocs[i];
    const enriched = enrichedDocs[i];
    if (raw.licenseStatus !== enriched.licenseStatus) {
      bulkOps.push({
        updateOne: {
          filter: { _id: raw._id },
          update: { $set: { licenseStatus: enriched.licenseStatus } },
        },
      });
    }
  }

  if (bulkOps.length > 0) {
    await SoftwareLicense.bulkWrite(bulkOps);
  }
}

/**
 * GET /api/licenses
 * Lists licenses with search (softwareName / licenseKey / vendor) and status filter.
 * Also returns summary totals and expiry notifications from MongoDB.
 */
export async function getLicenses(req, res, next) {
  try {
    const { search = '', status = 'All' } = req.query;

    const rawDocs = await SoftwareLicense.find()
      .populate('createdBy', 'fullName username role')
      .populate('updatedBy', 'fullName username role')
      .sort({ expiryDate: 1, createdAt: -1 });

    const allEnriched = rawDocs.map((doc) => enrichLicenseWithExpiry(doc));
    await syncStaleStatuses(rawDocs, allEnriched);

    const summary = {
      total: allEnriched.length,
      active: 0,
      expiringSoon: 0,
      expired: 0,
      suspended: 0,
      totalSeats: 0,
    };

    for (const lic of allEnriched) {
      summary.totalSeats += Number(lic.numberOfSeats) || 0;
      if (lic.licenseStatus === 'Active') summary.active += 1;
      else if (lic.licenseStatus === 'Expiring Soon') summary.expiringSoon += 1;
      else if (lic.licenseStatus === 'Expired') summary.expired += 1;
      else if (lic.licenseStatus === 'Suspended') summary.suspended += 1;
    }

    const notifications = allEnriched
      .filter(
        (lic) => lic.licenseStatus === 'Expired' || lic.licenseStatus === 'Expiring Soon'
      )
      .sort((a, b) => {
        if (a.licenseStatus !== b.licenseStatus) {
          return a.licenseStatus === 'Expired' ? -1 : 1;
        }
        return (a.daysRemaining ?? 0) - (b.daysRemaining ?? 0);
      })
      .map((lic) => ({
        _id: lic._id,
        softwareName: lic.softwareName,
        licenseKey: lic.licenseKey,
        licenseStatus: lic.licenseStatus,
        expiryDate: lic.expiryDate,
        daysRemaining: lic.daysRemaining,
        warning: lic.expiryWarning,
      }));

    const searchTerm = String(search).trim().toLowerCase();
    const statusFilter = String(status).trim();

    const filtered = allEnriched.filter((lic) => {
      const matchesStatus =
        !statusFilter ||
        statusFilter.toLowerCase() === 'all' ||
        lic.licenseStatus.toLowerCase() === statusFilter.toLowerCase();

      const matchesSearch =
        !searchTerm ||
        lic.softwareName.toLowerCase().includes(searchTerm) ||
        lic.licenseKey.toLowerCase().includes(searchTerm) ||
        (lic.vendor && lic.vendor.toLowerCase().includes(searchTerm));

      return matchesStatus && matchesSearch;
    });

    res.json({
      success: true,
      licenses: filtered,
      summary,
      notifications,
      meta: {
        expiringSoonDays: getExpiringSoonDays(),
        licenseTypes: LICENSE_TYPES,
        licenseStatuses: LICENSE_STATUSES,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/licenses/:id
 */
export async function getLicenseById(req, res, next) {
  try {
    const doc = await SoftwareLicense.findById(req.params.id)
      .populate('createdBy', 'fullName username role')
      .populate('updatedBy', 'fullName username role');

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Software license not found.',
      });
    }

    const enriched = enrichLicenseWithExpiry(doc);
    if (doc.licenseStatus !== enriched.licenseStatus) {
      doc.licenseStatus = enriched.licenseStatus;
      await doc.save();
    }

    res.json({
      success: true,
      license: enriched,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/licenses (Admin only)
 */
export async function createLicense(req, res, next) {
  try {
    const {
      softwareName,
      licenseKey,
      licenseType,
      vendor = '',
      purchaseDate,
      expiryDate,
      numberOfSeats,
      notes = '',
    } = req.body;

    if (
      !softwareName ||
      !licenseKey ||
      !licenseType ||
      !purchaseDate ||
      !expiryDate ||
      numberOfSeats === undefined ||
      numberOfSeats === null ||
      numberOfSeats === ''
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Software name, license key, license type, purchase date, expiry date, and number of seats are required.',
      });
    }

    if (!LICENSE_TYPES.includes(licenseType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid license type. Allowed values: ${LICENSE_TYPES.join(', ')}.`,
      });
    }

    const parsedPurchase = parseValidDate(purchaseDate);
    const parsedExpiry = parseValidDate(expiryDate);
    if (!parsedPurchase || !parsedExpiry) {
      return res.status(400).json({
        success: false,
        message: 'Purchase date and expiry date must be valid dates.',
      });
    }

    if (parsedExpiry < parsedPurchase) {
      return res.status(400).json({
        success: false,
        message: 'Expiry date must be on or after the purchase date.',
      });
    }

    const seatsNum = Number(numberOfSeats);
    if (!Number.isInteger(seatsNum) || seatsNum < 1) {
      return res.status(400).json({
        success: false,
        message: 'Number of seats must be a whole number of at least 1.',
      });
    }

    const normalizedKey = String(licenseKey).trim().toUpperCase();
    const duplicate = await SoftwareLicense.findOne({ licenseKey: normalizedKey });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'A software license with this License Key already exists.',
      });
    }

    const initialStatus = classifyLicenseStatus(parsedExpiry);

    const created = await SoftwareLicense.create({
      softwareName: String(softwareName).trim(),
      licenseKey: normalizedKey,
      licenseType,
      vendor: String(vendor || '').trim(),
      purchaseDate: parsedPurchase,
      expiryDate: parsedExpiry,
      numberOfSeats: seatsNum,
      licenseStatus: initialStatus,
      statusOverride: false,
      notes: String(notes || '').trim(),
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    await created.populate('createdBy', 'fullName username role');
    await created.populate('updatedBy', 'fullName username role');

    res.status(201).json({
      success: true,
      message: 'Software license added successfully.',
      license: enrichLicenseWithExpiry(created),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/licenses/:id (Admin only)
 */
export async function updateLicense(req, res, next) {
  try {
    const existing = await SoftwareLicense.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Software license not found.',
      });
    }

    const {
      softwareName,
      licenseKey,
      licenseType,
      vendor,
      purchaseDate,
      expiryDate,
      numberOfSeats,
      licenseStatus,
      statusMode,
      notes,
    } = req.body;

    if (softwareName !== undefined) {
      const trimmed = String(softwareName).trim();
      if (!trimmed) {
        return res.status(400).json({
          success: false,
          message: 'Software name cannot be empty.',
        });
      }
      existing.softwareName = trimmed;
    }

    if (licenseKey !== undefined) {
      const normalizedKey = String(licenseKey).trim().toUpperCase();
      if (!normalizedKey) {
        return res.status(400).json({
          success: false,
          message: 'License key cannot be empty.',
        });
      }
      if (normalizedKey !== existing.licenseKey) {
        const duplicate = await SoftwareLicense.findOne({
          licenseKey: normalizedKey,
          _id: { $ne: existing._id },
        });
        if (duplicate) {
          return res.status(409).json({
            success: false,
            message: 'A software license with this License Key already exists.',
          });
        }
        existing.licenseKey = normalizedKey;
      }
    }

    if (licenseType !== undefined) {
      if (!LICENSE_TYPES.includes(licenseType)) {
        return res.status(400).json({
          success: false,
          message: `Invalid license type. Allowed values: ${LICENSE_TYPES.join(', ')}.`,
        });
      }
      existing.licenseType = licenseType;
    }

    if (vendor !== undefined) {
      existing.vendor = String(vendor).trim();
    }

    if (notes !== undefined) {
      existing.notes = String(notes).trim();
    }

    const nextPurchase =
      purchaseDate !== undefined ? parseValidDate(purchaseDate) : existing.purchaseDate;
    const nextExpiry =
      expiryDate !== undefined ? parseValidDate(expiryDate) : existing.expiryDate;

    if (!nextPurchase || !nextExpiry) {
      return res.status(400).json({
        success: false,
        message: 'Purchase date and expiry date must be valid dates.',
      });
    }

    if (nextExpiry < nextPurchase) {
      return res.status(400).json({
        success: false,
        message: 'Expiry date must be on or after the purchase date.',
      });
    }

    existing.purchaseDate = nextPurchase;
    existing.expiryDate = nextExpiry;

    if (numberOfSeats !== undefined) {
      const seatsNum = Number(numberOfSeats);
      if (!Number.isInteger(seatsNum) || seatsNum < 1) {
        return res.status(400).json({
          success: false,
          message: 'Number of seats must be a whole number of at least 1.',
        });
      }
      existing.numberOfSeats = seatsNum;
    }

    const computedStatus = classifyLicenseStatus(existing.expiryDate);

    if (statusMode === 'auto' || licenseStatus === 'Auto') {
      existing.licenseStatus = computedStatus;
      existing.statusOverride = false;
    } else if (licenseStatus !== undefined) {
      if (!LICENSE_STATUSES.includes(licenseStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid license status. Allowed values: ${LICENSE_STATUSES.join(', ')}.`,
        });
      }
      existing.licenseStatus = licenseStatus;
      existing.statusOverride = licenseStatus !== computedStatus;
    } else if (!existing.statusOverride || expiryDate !== undefined) {
      existing.licenseStatus = computedStatus;
      existing.statusOverride = false;
    }

    existing.updatedBy = req.user._id;
    await existing.save();

    await existing.populate('createdBy', 'fullName username role');
    await existing.populate('updatedBy', 'fullName username role');

    res.json({
      success: true,
      message: 'Software license updated successfully.',
      license: enrichLicenseWithExpiry(existing),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/licenses/:id (Admin only)
 */
export async function deleteLicense(req, res, next) {
  try {
    const deleted = await SoftwareLicense.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Software license not found.',
      });
    }

    res.json({
      success: true,
      message: `License "${deleted.softwareName}" deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
}
