import dns from "dns";

dns.setServers([
    "8.8.8.8",
    "8.8.4.4"
]);
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import SoftwareLicense from '../models/SoftwareLicense.js';
import { classifyLicenseStatus } from '../utils/licenseExpiry.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function daysFromToday(offsetDays) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date;
}

async function seedDatabase() {
  try {
    await connectDB();

    const adminEmail = 'admin@slms.local';
    const userEmail = 'user@slms.local';

    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        fullName: 'System Administrator',
        username: 'admin',
        email: adminEmail,
        password: 'AdminPassword123!',
        role: 'admin',
      });
      console.log('Seeded Admin user:', admin.email);
    }

    let standardUser = await User.findOne({ email: userEmail });
    if (!standardUser) {
      standardUser = await User.create({
        fullName: 'Standard Staff User',
        username: 'staffuser',
        email: userEmail,
        password: 'UserPassword123!',
        role: 'user',
      });
      console.log('Seeded Standard user:', standardUser.email);
    }

    const sampleLicenses = [
      {
        softwareName: 'Microsoft 365 Enterprise E5',
        licenseKey: 'MS365-ENT5-9941-ABCD-2026',
        licenseType: 'Enterprise',
        vendor: 'Microsoft',
        purchaseDate: daysFromToday(-200),
        expiryDate: daysFromToday(165),
        numberOfSeats: 120,
        notes: 'Core productivity & security suite across engineering and operations.',
      },
      {
        softwareName: 'JetBrains All Products Pack',
        licenseKey: 'JBRN-ALLP-7820-DEVX-8841',
        licenseType: 'Subscription',
        vendor: 'JetBrains',
        purchaseDate: daysFromToday(-345),
        expiryDate: daysFromToday(14),
        numberOfSeats: 35,
        notes: 'Renewal quote requested from procurement.',
      },
      {
        softwareName: 'Adobe Creative Cloud Teams',
        licenseKey: 'ADBE-CCTM-4410-DSGN-3319',
        licenseType: 'Subscription',
        vendor: 'Adobe',
        purchaseDate: daysFromToday(-360),
        expiryDate: daysFromToday(5),
        numberOfSeats: 18,
        notes: 'Used by brand and product design teams.',
      },
      {
        softwareName: 'Atlassian Jira Software Data Center',
        licenseKey: 'ATLS-JIRA-1129-PROJ-5502',
        licenseType: 'Volume',
        vendor: 'Atlassian',
        purchaseDate: daysFromToday(-400),
        expiryDate: daysFromToday(-12),
        numberOfSeats: 80,
        notes: 'Expired license awaiting budget sign-off.',
      },
      {
        softwareName: 'Figma Organization Plan',
        licenseKey: 'FIGM-ORGZ-6302-UXUI-9014',
        licenseType: 'Enterprise',
        vendor: 'Figma',
        purchaseDate: daysFromToday(-90),
        expiryDate: daysFromToday(275),
        numberOfSeats: 25,
        notes: 'Annual enterprise design collaboration seats.',
      },
      {
        softwareName: 'VMware Workstation Pro',
        licenseKey: 'VMWR-PROX-5120-VRTZ-7740',
        licenseType: 'Perpetual',
        vendor: 'Broadcom / VMware',
        purchaseDate: daysFromToday(-500),
        expiryDate: daysFromToday(-45),
        numberOfSeats: 15,
        notes: 'Support and upgrade maintenance term expired.',
      },
    ];

    let insertedCount = 0;
    for (const item of sampleLicenses) {
      const exists = await SoftwareLicense.findOne({ licenseKey: item.licenseKey });
      if (!exists) {
        await SoftwareLicense.create({
          ...item,
          licenseStatus: classifyLicenseStatus(item.expiryDate),
          statusOverride: false,
          createdBy: admin._id,
          updatedBy: admin._id,
        });
        insertedCount += 1;
      }
    }

    console.log(`Seed complete. Added ${insertedCount} sample license(s).`);
    await mongoose.disconnect();
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
}

seedDatabase();
