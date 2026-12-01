# Software License Management System (SLMS)

A complete MERN stack (**MongoDB, Express.js, React.js + Vite, Node.js**) application for managing organizational software licenses, user roles, seat allocations, and automated license expiry monitoring.

---

## Features Implemented

1. **Role-Based Authentication & Separate Dashboards**
   - Log in using **email or username** and password (`POST /api/auth/login`).
   - JWT-secured sessions with role-based permissions (`admin` vs `user`).
   - **Administrator Dashboard**: Full CRUD governance (Add, Update, Renew, Delete licenses, plus Team Account provisioning).
   - **Standard User Dashboard**: Read-only Software License Directory with search, filtering, copy-to-clipboard keys, detail modal, and expiry notices.

2. **Add Software License (Admin Only)**
   - Create licenses with **Software Name, License Key, License Type, Purchase Date, Expiry Date, and Number of Seats** (plus optional Vendor and Notes).
   - Enforces unique License Keys (normalized uppercase + MongoDB unique index + `409 Conflict` duplicate protection).

3. **View, Search & Filter Licenses**
   - Search licenses by **Software Name**, **License Key**, or **Vendor**.
   - Filter by status: `All`, `Active`, `Expiring Soon`, `Expired`, or `Suspended`.

4. **Automatic License Expiry Management**
   - Automatically classifies licenses into **Active**, **Expiring Soon** (within 30 days by default, configurable via `EXPIRING_SOON_DAYS`), and **Expired**.
   - Displays actionable expiry warnings in the **Expiry Notifications** panel and license table.

5. **Update Software License (Admin Only)**
   - Update existing license details including **Expiry Date, License Type, Number of Seats, and License Status** (either automatic expiry classification or explicit status override).

---

## Project Structure

```text
Software License Management System/
├── .gitignore
├── README.md
├── backend/
│   ├── .env                  # Your local environment variables (ignored by git)
│   ├── .env.example          # Environment variable template
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/seed.js
│   │   └── utils/licenseExpiry.js
│   └── tests/slms.test.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── context/AuthContext.jsx
        ├── services/api.js
        ├── components/
        └── pages/
```

---

## Setup & Installation

### 1. Prerequisites
- **Node.js** v18+ (tested with Node v24)
- **MongoDB Atlas** cluster (or local MongoDB instance)

### 2. Configure MongoDB & Environment Variables
Open `backend/.env` (or copy `backend/.env.example` to `backend/.env`) and insert your MongoDB Atlas connection string:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/slms?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_random_jwt_secret
JWT_EXPIRES_IN=7d
EXPIRING_SOON_DAYS=30
CLIENT_URL=http://localhost:5173
```

> **Note:** `.env` is listed in `.gitignore` so your database credentials are never committed to GitHub.

### 3. Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 4. (Optional) Seed Initial Accounts & Sample Licenses
Once `MONGO_URI` is configured in `backend/.env`, you can populate your database with starter Admin/User accounts and sample licenses:

```bash
cd backend
npm run seed
```

Seeded accounts:
- **Admin:** `admin@slms.local` (or username `admin`) / `AdminPassword123!`
- **Standard User:** `user@slms.local` (or username `staffuser`) / `UserPassword123!`

> Alternatively, if your database starts completely empty, open the frontend and use the **Create Account** tab — initial setup automatically allows creating the first Administrator account.

### 5. Run the Application

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend React App (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

Visit `http://localhost:5173` in your browser.

---

## Running Automated Tests

The backend includes a full integration test suite covering all 5 SRS requirements using Node's built-in test runner, Supertest, Mongoose, and `mongodb-memory-server`:

```bash
cd backend
npm test
```

## Production Build

```bash
cd frontend
npm run build
```

---

## REST API Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check |
| `GET` | `/api/auth/setup-status` | Public | Check whether initial admin exists |
| `POST` | `/api/auth/register` | Public | Register User (or first Admin during initial setup) |
| `POST` | `/api/auth/login` | Public | Login with email or username & password |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `GET` | `/api/auth/users` | Admin | List registered accounts |
| `POST` | `/api/auth/users` | Admin | Provision a new User or Admin account |
| `GET` | `/api/licenses` | Authenticated | List, search (`?search=`), filter (`?status=`), summary & expiry notifications |
| `GET` | `/api/licenses/:id` | Authenticated | Get single software license details |
| `POST` | `/api/licenses` | Admin | Add software license (prevents duplicate keys) |
| `PUT` | `/api/licenses/:id` | Admin | Update license details, seats, expiry date, or status |
| `DELETE` | `/api/licenses/:id` | Admin | Delete software license |
