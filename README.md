# 🏥 Druk Global Health Services — v2
**GMC Bhutan · Admin-Assigned Home Visit Platform**

---

## ✅ New Booking Flow (v2)

```
Patient books → Admin reviews → Admin assigns staff → Staff confirms → Visit happens
```

1. **Patient** submits a booking with symptoms + address + preferred time
2. **Admin** sees the booking in "Assign Staff" tab, picks a verified health professional and assigns them
3. **Assigned staff** gets the booking in "My Assignments", confirms or declines
4. **Patient** sees status updates in real-time on their bookings page

---

## 🚀 Setup in 5 Steps

### Step 1 — Install dependencies
```bash
npm install
```

### Step 2 — Create Supabase project
1. Go to [supabase.com](https://supabase.com) → New Project
2. Pick a name, set a database password, choose a region close to Bhutan (Singapore is good)
3. Wait for it to spin up (~1 min)

### Step 3 — Run the schema
1. In Supabase dashboard → **SQL Editor** → **New query**
2. Paste the entire contents of `supabase_schema.sql`
3. Click **Run** — you should see "Success. No rows returned"

### Step 4 — Add environment variables
```bash
cp .env.example .env
```
Open `.env` and fill in:
```
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```
Find these in: Supabase → **Project Settings** → **API**
- `URL` = Project URL
- `anon public` key = Anon Key

### Step 5 — Start the app
```bash
npm run dev
```
Visit `http://localhost:5173`

---

## 👑 How to Create the Admin Account

This is simple — two steps:

**Step 1:** Register on the app as normal (use your real email, pick "Patient" — doesn't matter which role you pick).

**Step 2:** Go to Supabase → **Table Editor** → **profiles** table → find your row → click the pencil/edit icon → change `role` from `patient` to `admin` → click **Save**.

Done! Sign out and sign back in. You'll now land on the Admin Dashboard.

> 💡 Tip: Disable email confirmation for easier testing.
> Supabase → **Authentication** → **Settings** → turn off "Enable email confirmations"

---

## 👥 User Roles

### 🤒 Patient
- Register with email + phone
- Book home visits: symptoms, address, dzongkhag, urgency, date/time
- Track booking status: pending → assigned → confirmed → completed
- See admin & staff notes on their booking

### 👨‍⚕️ Health Staff
- Register with email + phone
- Fill registration form: staff type, qualification, license number, phone, experience
- Wait for admin to call and verify (no document upload needed)
- Once verified: see bookings assigned to them, confirm or decline
- Toggle availability on/off

### 👨‍💼 Admin
- **Overview** — stats dashboard + quick-action tables
- **Assign Staff** — see all unassigned bookings, assign verified staff with a note
- **All Bookings** — filterable table of every booking with full details
- **Health Staff** — see all registered staff, call them to verify, approve/reject
- **Patients** — list of all patient accounts with booking counts

---

## 📁 Project Structure

```
druk-health/
├── src/
│   ├── context/
│   │   └── AuthContext.jsx       Auth state + signIn/signUp/signOut
│   ├── lib/
│   │   └── supabase.js           Supabase client
│   ├── components/
│   │   └── Layout.jsx            Sidebar + page navigation (PageCtx)
│   ├── pages/
│   │   ├── Landing.jsx           Public homepage
│   │   ├── AuthPage.jsx          Login + Register
│   │   ├── PatientDashboard.jsx  Book, track, profile
│   │   ├── StaffDashboard.jsx    Assignments, registration, profile
│   │   └── AdminDashboard.jsx    Overview, assign, bookings, staff, patients
│   ├── App.jsx                   Routes + protected route guard
│   ├── main.jsx                  Entry point
│   └── index.css                 Full dark theme CSS
├── supabase_schema.sql            Run once in Supabase SQL Editor
├── .env.example                   Copy to .env and fill in keys
├── vite.config.js
├── package.json
└── index.html
```

---

## 🗄️ Database Tables

| Table | Purpose |
|-------|---------|
| `profiles` | All users (patient, health_staff, admin) — linked to Supabase Auth |
| `health_staff` | Extra details for health staff: qualification, license, availability, verification |
| `bookings` | All visit requests — status goes: pending → assigned → confirmed → completed |

---

## 🔐 Security

- Supabase Row Level Security (RLS) on all tables
- Patients can only read/write their own bookings
- Staff can only see bookings assigned to them
- Admin has full access via the `is_admin()` helper function
- No sensitive data exposed through the API

---

*Built for GMC Bhutan 🇧🇹 — Druk Global Health Services*
