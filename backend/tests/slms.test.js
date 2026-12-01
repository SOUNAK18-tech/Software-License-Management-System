import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import User from '../src/models/User.js';
import SoftwareLicense from '../src/models/SoftwareLicense.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(
  __dirname,
  '../node_modules/.cache/mongodb-binaries'
);

function isoDaysFromToday(offsetDays) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

let mongoServer;

before(async () => {
  process.env.JWT_SECRET = 'test_jwt_secret_for_slms';
  process.env.EXPIRING_SOON_DAYS = '30';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), SoftwareLicense.deleteMany({})]);
});

describe('Software License Management System (SLMS) — Full SRS Integration Suite', () => {
  it('1. User Login & Registration: supports email/username login and enforces role boundaries', async () => {
    // Initially no admin exists
    const setupBefore = await request(app).get('/api/auth/setup-status').expect(200);
    assert.equal(setupBefore.body.hasAdmin, false);

    // Register initial admin
    const adminReg = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Alice Admin',
        username: 'aliceadmin',
        email: 'alice@company.com',
        password: 'Password123!',
        role: 'admin',
      })
      .expect(201);

    assert.equal(adminReg.body.user.role, 'admin');
    assert.ok(adminReg.body.token);

    const setupAfter = await request(app).get('/api/auth/setup-status').expect(200);
    assert.equal(setupAfter.body.hasAdmin, true);

    // Subsequent public admin registration must be blocked
    await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Sneaky Admin',
        username: 'sneaky',
        email: 'sneaky@company.com',
        password: 'Password123!',
        role: 'admin',
      })
      .expect(403);

    // Register standard user
    const userReg = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Bob Staff',
        username: 'bobstaff',
        email: 'bob@company.com',
        password: 'Password123!',
      })
      .expect(201);

    assert.equal(userReg.body.user.role, 'user');

    // Login using email
    const loginEmail = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'alice@company.com', password: 'Password123!' })
      .expect(200);
    assert.equal(loginEmail.body.user.username, 'aliceadmin');

    // Login using username
    const loginUsername = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'bobstaff', password: 'Password123!' })
      .expect(200);
    assert.equal(loginUsername.body.user.email, 'bob@company.com');

    // Reject wrong password
    await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'bobstaff', password: 'WrongPassword!' })
      .expect(401);

    // Role check on admin user list endpoint
    await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${loginUsername.body.token}`)
      .expect(403);

    const usersList = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${loginEmail.body.token}`)
      .expect(200);
    assert.equal(usersList.body.users.length, 2);
  });

  it('2. Add Software License: allows admins, blocks standard users, validates fields, and prevents duplicate keys', async () => {
    const adminRes = await request(app).post('/api/auth/register').send({
      fullName: 'Admin One',
      username: 'admin1',
      email: 'admin1@company.com',
      password: 'Password123!',
      role: 'admin',
    });
    const adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      fullName: 'User One',
      username: 'user1',
      email: 'user1@company.com',
      password: 'Password123!',
    });
    const userToken = userRes.body.token;

    const validPayload = {
      softwareName: 'Microsoft 365 Enterprise',
      licenseKey: 'MS365-ENT-2026-0001',
      licenseType: 'Enterprise',
      vendor: 'Microsoft',
      purchaseDate: isoDaysFromToday(-30),
      expiryDate: isoDaysFromToday(180),
      numberOfSeats: 50,
    };

    // Standard user cannot add license
    await request(app)
      .post('/api/licenses')
      .set('Authorization', `Bearer ${userToken}`)
      .send(validPayload)
      .expect(403);

    // Admin adds license successfully
    const created = await request(app)
      .post('/api/licenses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validPayload)
      .expect(201);

    assert.equal(created.body.license.licenseKey, 'MS365-ENT-2026-0001');
    assert.equal(created.body.license.licenseStatus, 'Active');
    assert.equal(created.body.license.numberOfSeats, 50);

    // Duplicate license key (case-insensitive) must be rejected with 409
    const duplicateRes = await request(app)
      .post('/api/licenses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validPayload,
        softwareName: 'Microsoft 365 Duplicate',
        licenseKey: 'ms365-ent-2026-0001',
      })
      .expect(409);
    assert.match(duplicateRes.body.message, /already exists/i);

    // Invalid expiry date before purchase date must fail with 400
    await request(app)
      .post('/api/licenses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validPayload,
        licenseKey: 'NEW-KEY-0002',
        purchaseDate: isoDaysFromToday(10),
        expiryDate: isoDaysFromToday(5),
      })
      .expect(400);

    // Invalid seats (0) must fail with 400
    await request(app)
      .post('/api/licenses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validPayload,
        licenseKey: 'NEW-KEY-0003',
        numberOfSeats: 0,
      })
      .expect(400);
  });

  it('3 & 4. View, Search, Filter & License Expiry Management: classifies Active, Expiring Soon, Expired and builds warnings', async () => {
    const adminRes = await request(app).post('/api/auth/register').send({
      fullName: 'Admin Two',
      username: 'admin2',
      email: 'admin2@company.com',
      password: 'Password123!',
      role: 'admin',
    });
    const adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      fullName: 'User Two',
      username: 'user2',
      email: 'user2@company.com',
      password: 'Password123!',
    });
    const userToken = userRes.body.token;

    // Seed 3 licenses covering Active, Expiring Soon, and Expired
    await request(app)
      .post('/api/licenses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        softwareName: 'Figma Organization',
        licenseKey: 'FIGMA-ACT-1001',
        licenseType: 'Subscription',
        purchaseDate: isoDaysFromToday(-60),
        expiryDate: isoDaysFromToday(120),
        numberOfSeats: 20,
      })
      .expect(201);

    await request(app)
      .post('/api/licenses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        softwareName: 'JetBrains Rider',
        licenseKey: 'JBRN-EXP-2002',
        licenseType: 'Subscription',
        purchaseDate: isoDaysFromToday(-350),
        expiryDate: isoDaysFromToday(10),
        numberOfSeats: 15,
      })
      .expect(201);

    await request(app)
      .post('/api/licenses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        softwareName: 'Atlassian Jira',
        licenseKey: 'ATLS-OLD-3003',
        licenseType: 'Volume',
        purchaseDate: isoDaysFromToday(-400),
        expiryDate: isoDaysFromToday(-7),
        numberOfSeats: 40,
      })
      .expect(201);

    // Standard user views all licenses & summary
    const allRes = await request(app)
      .get('/api/licenses')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    assert.equal(allRes.body.licenses.length, 3);
    assert.deepEqual(allRes.body.summary, {
      total: 3,
      active: 1,
      expiringSoon: 1,
      expired: 1,
      suspended: 0,
      totalSeats: 75,
    });
    assert.equal(allRes.body.notifications.length, 2);
    assert.equal(allRes.body.notifications[0].licenseStatus, 'Expired');
    assert.match(allRes.body.notifications[0].warning.message, /Expired 7 day/i);
    assert.equal(allRes.body.notifications[1].licenseStatus, 'Expiring Soon');
    assert.match(allRes.body.notifications[1].warning.message, /Expires in 10 day/i);

    // Search by software name
    const searchRes = await request(app)
      .get('/api/licenses?search=JetBrains')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    assert.equal(searchRes.body.licenses.length, 1);
    assert.equal(searchRes.body.licenses[0].softwareName, 'JetBrains Rider');

    // Filter by status
    const expiredFilter = await request(app)
      .get('/api/licenses?status=Expired')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    assert.equal(expiredFilter.body.licenses.length, 1);
    assert.equal(expiredFilter.body.licenses[0].softwareName, 'Atlassian Jira');
    // Summary still reflects full inventory
    assert.equal(expiredFilter.body.summary.total, 3);
  });

  it('5. Update Software License: allows only admins to update details, seats, expiry date, and status', async () => {
    const adminRes = await request(app).post('/api/auth/register').send({
      fullName: 'Admin Three',
      username: 'admin3',
      email: 'admin3@company.com',
      password: 'Password123!',
      role: 'admin',
    });
    const adminToken = adminRes.body.token;

    const userRes = await request(app).post('/api/auth/register').send({
      fullName: 'User Three',
      username: 'user3',
      email: 'user3@company.com',
      password: 'Password123!',
    });
    const userToken = userRes.body.token;

    const created = await request(app)
      .post('/api/licenses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        softwareName: 'Adobe Creative Cloud',
        licenseKey: 'ADBE-CC-4004',
        licenseType: 'Subscription',
        purchaseDate: isoDaysFromToday(-380),
        expiryDate: isoDaysFromToday(-5),
        numberOfSeats: 12,
      })
      .expect(201);

    const licenseId = created.body.license._id;
    assert.equal(created.body.license.licenseStatus, 'Expired');

    // Standard user cannot update license
    await request(app)
      .put(`/api/licenses/${licenseId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ numberOfSeats: 25 })
      .expect(403);

    // Admin renews expiry date, changes licenseType and numberOfSeats -> auto-reclassifies to Active
    const renewed = await request(app)
      .put(`/api/licenses/${licenseId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        expiryDate: isoDaysFromToday(200),
        licenseType: 'Enterprise',
        numberOfSeats: 30,
        statusMode: 'auto',
      })
      .expect(200);

    assert.equal(renewed.body.license.licenseType, 'Enterprise');
    assert.equal(renewed.body.license.numberOfSeats, 30);
    assert.equal(renewed.body.license.licenseStatus, 'Active');

    // Admin manually updates licenseStatus to Suspended
    const suspended = await request(app)
      .put(`/api/licenses/${licenseId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        licenseStatus: 'Suspended',
      })
      .expect(200);

    assert.equal(suspended.body.license.licenseStatus, 'Suspended');

    // Standard user cannot delete license
    await request(app)
      .delete(`/api/licenses/${licenseId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    // Admin can delete license
    await request(app)
      .delete(`/api/licenses/${licenseId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});
