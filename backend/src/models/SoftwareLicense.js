import mongoose from 'mongoose';
import { LICENSE_STATUSES } from '../utils/licenseExpiry.js';

export const LICENSE_TYPES = [
  'Subscription',
  'Perpetual',
  'Enterprise',
  'Volume',
  'OEM',
  'Trial',
];

const softwareLicenseSchema = new mongoose.Schema(
  {
    softwareName: {
      type: String,
      required: [true, 'Software name is required'],
      trim: true,
      maxlength: [150, 'Software name cannot exceed 150 characters'],
    },
    licenseKey: {
      type: String,
      required: [true, 'License key is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [120, 'License key cannot exceed 120 characters'],
    },
    licenseType: {
      type: String,
      required: [true, 'License type is required'],
      enum: {
        values: LICENSE_TYPES,
        message: `License type must be one of: ${LICENSE_TYPES.join(', ')}`,
      },
    },
    vendor: {
      type: String,
      trim: true,
      maxlength: [120, 'Vendor name cannot exceed 120 characters'],
      default: '',
    },
    purchaseDate: {
      type: Date,
      required: [true, 'Purchase date is required'],
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required'],
      validate: {
        validator: function validateExpiryAfterPurchase(value) {
          if (!this.purchaseDate || !value) return true;
          return new Date(value) >= new Date(this.purchaseDate);
        },
        message: 'Expiry date must be on or after the purchase date',
      },
    },
    numberOfSeats: {
      type: Number,
      required: [true, 'Number of seats is required'],
      min: [1, 'Number of seats must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Number of seats must be a whole number',
      },
    },
    licenseStatus: {
      type: String,
      enum: {
        values: LICENSE_STATUSES,
        message: `License status must be one of: ${LICENSE_STATUSES.join(', ')}`,
      },
      default: 'Active',
    },
    statusOverride: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

softwareLicenseSchema.index({ softwareName: 1 });
softwareLicenseSchema.index({ licenseStatus: 1 });
softwareLicenseSchema.index({ expiryDate: 1 });

softwareLicenseSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const SoftwareLicense = mongoose.model('SoftwareLicense', softwareLicenseSchema);
export default SoftwareLicense;
