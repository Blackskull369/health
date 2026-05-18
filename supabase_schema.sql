-- ================================================================
-- DRUK GLOBAL HEALTH SERVICES — Supabase Schema v2
-- New flow: Patient books → Admin reviews & assigns staff → Staff confirms
-- Run this entire file in Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- ================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ================================================================
-- TABLE: profiles
-- Stores all users (patients, health_staff, admin)
-- ================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  phone         TEXT,
  role          TEXT NOT NULL CHECK (role IN ('patient', 'health_staff', 'admin')),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================================
-- TABLE: health_staff
-- Extra info for health_staff role users
-- Admin verifies before they appear in assignment list
-- ================================================================
CREATE TABLE IF NOT EXISTS public.health_staff (
  id                  UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id             UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  staff_type          TEXT NOT NULL CHECK (staff_type IN ('doctor', 'nurse', 'paramedic', 'other')),
  qualification       TEXT NOT NULL,
  specialization      TEXT,
  license_number      TEXT NOT NULL,
  phone               TEXT NOT NULL,
  years_experience    INTEGER DEFAULT 0,
  is_available        BOOLEAN DEFAULT TRUE,
  -- Admin sets these after calling the staff member to verify
  is_verified         BOOLEAN DEFAULT FALSE,
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  admin_notes         TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================================
-- TABLE: bookings
-- Flow:
--   1. Patient creates booking (status = 'pending')
--   2. Admin reviews, assigns a staff member (status = 'assigned')
--   3. Assigned staff confirms or rejects (status = 'confirmed' or 'rejected')
--   4. Staff marks visit done (status = 'completed')
-- ================================================================
CREATE TABLE IF NOT EXISTS public.bookings (
  id               UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  patient_id       UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  -- Set by admin when assigning
  staff_id         UUID REFERENCES public.health_staff(id) ON DELETE SET NULL,
  -- Patient details (copied at booking time in case profile changes)
  patient_name     TEXT NOT NULL,
  patient_phone    TEXT NOT NULL,
  -- Visit details
  symptoms         TEXT NOT NULL,
  address          TEXT NOT NULL,
  dzongkhag        TEXT NOT NULL,
  landmark         TEXT,
  preferred_date   DATE NOT NULL,
  preferred_time   TEXT NOT NULL,
  urgency          TEXT DEFAULT 'normal' CHECK (urgency IN ('normal', 'urgent', 'emergency')),
  -- Status lifecycle
  status           TEXT DEFAULT 'pending'
                   CHECK (status IN ('pending', 'assigned', 'confirmed', 'rejected', 'completed', 'cancelled')),
  -- Notes
  admin_notes      TEXT,   -- admin note to staff when assigning
  staff_notes      TEXT,   -- staff note back to patient
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================================
-- ROW LEVEL SECURITY
-- ================================================================

ALTER TABLE public.profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings    ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------
-- Helper: is current user admin?
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ----------------------------------------------------------------
-- profiles policies
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_all"   ON public.profiles;

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR DELETE USING (public.is_admin());

-- ----------------------------------------------------------------
-- health_staff policies
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "hs_insert_own"   ON public.health_staff;
DROP POLICY IF EXISTS "hs_select"       ON public.health_staff;
DROP POLICY IF EXISTS "hs_update_own"   ON public.health_staff;
DROP POLICY IF EXISTS "hs_admin_all"    ON public.health_staff;

-- Staff can register themselves
CREATE POLICY "hs_insert_own" ON public.health_staff
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Staff can read their own row; admin can read all; anyone can read verified staff (for assignment display)
CREATE POLICY "hs_select" ON public.health_staff
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR is_verified = TRUE
  );

-- Staff can update their own availability; admin can update anything
CREATE POLICY "hs_update_own" ON public.health_staff
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "hs_admin_all" ON public.health_staff
  FOR DELETE USING (public.is_admin());

-- ----------------------------------------------------------------
-- bookings policies
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "bk_patient_insert"  ON public.bookings;
DROP POLICY IF EXISTS "bk_patient_select"  ON public.bookings;
DROP POLICY IF EXISTS "bk_patient_cancel"  ON public.bookings;
DROP POLICY IF EXISTS "bk_staff_select"    ON public.bookings;
DROP POLICY IF EXISTS "bk_staff_update"    ON public.bookings;
DROP POLICY IF EXISTS "bk_admin_all"       ON public.bookings;

-- Patients create bookings
CREATE POLICY "bk_patient_insert" ON public.bookings
  FOR INSERT WITH CHECK (patient_id = auth.uid());

-- Patients see their own bookings
CREATE POLICY "bk_patient_select" ON public.bookings
  FOR SELECT USING (patient_id = auth.uid() OR public.is_admin());

-- Patients can cancel their own pending bookings
CREATE POLICY "bk_patient_cancel" ON public.bookings
  FOR UPDATE USING (
    patient_id = auth.uid()
    AND status = 'pending'
  );

-- Verified staff can see bookings assigned to them
CREATE POLICY "bk_staff_select" ON public.bookings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.health_staff hs
      WHERE hs.user_id = auth.uid()
        AND hs.id = bookings.staff_id
        AND hs.is_verified = TRUE
    )
  );

-- Staff can update (confirm/reject/complete) only bookings assigned to them
CREATE POLICY "bk_staff_update" ON public.bookings
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.health_staff hs
      WHERE hs.user_id = auth.uid()
        AND hs.id = bookings.staff_id
        AND hs.is_verified = TRUE
    )
  );

-- Admin has full access
CREATE POLICY "bk_admin_all" ON public.bookings
  FOR ALL USING (public.is_admin());

-- ================================================================
-- TRIGGERS: auto-update updated_at
-- ================================================================
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at    ON public.profiles;
DROP TRIGGER IF EXISTS trg_health_staff_updated_at ON public.health_staff;
DROP TRIGGER IF EXISTS trg_bookings_updated_at     ON public.bookings;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trg_health_staff_updated_at
  BEFORE UPDATE ON public.health_staff
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ================================================================
-- DONE
-- After running this, create your admin account:
--   1. Register on the app normally (any email + password)
--   2. Supabase Dashboard → Table Editor → profiles
--   3. Find your row → edit → set role = 'admin' → Save
-- That user is now admin. Simple!
-- ================================================================
