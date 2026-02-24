/*
  # Employee Management System - Complete Setup with Fixed RLS Policies
  
  This migration combines table creation with non-recursive RLS policies
  to avoid the "infinite recursion" error.
*/

-- ============================================================================
-- TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  designation text,
  phone text,
  profile_picture_url text,
  date_of_birth date,
  date_of_joining date NOT NULL DEFAULT CURRENT_DATE,
  role text NOT NULL DEFAULT 'employee' CHECK (role IN ('admin', 'employee')),
  is_active boolean NOT NULL DEFAULT true,
  department text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  date date NOT NULL,
  description text,
  icon_type text DEFAULT 'calendar',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content text NOT NULL,
  likes_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS announcement_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id uuid NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS announcement_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id uuid NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(announcement_id, user_id)
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  clock_in_time timestamptz NOT NULL,
  clock_out_time timestamptz,
  clock_in_latitude numeric(10, 8),
  clock_in_longitude numeric(11, 8),
  clock_out_latitude numeric(10, 8),
  clock_out_longitude numeric(11, 8),
  effective_hours numeric(5, 2),
  gross_hours numeric(5, 2),
  status text NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'absent', 'half_day', 'work_from_home')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance_logs(user_id, clock_in_time);
CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(date);
CREATE INDEX IF NOT EXISTS idx_announcements_created ON announcements(created_at);
CREATE INDEX IF NOT EXISTS idx_leave_requests_user ON leave_requests(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY - NON-RECURSIVE POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;

-- USERS TABLE: Simple policies without recursion
-- Allow all authenticated users to read all profiles (common in employee portals)
CREATE POLICY "Authenticated users can view all profiles"
  ON users FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Allow profile creation during signup
CREATE POLICY "Users can insert their own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- HOLIDAYS TABLE
CREATE POLICY "Everyone can view holidays"
  ON holidays FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Anyone can create holidays"
  ON holidays FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update holidays"
  ON holidays FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ANNOUNCEMENTS TABLE
CREATE POLICY "Everyone can view announcements"
  ON announcements FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Anyone can create announcements"
  ON announcements FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can delete their own announcements"
  ON announcements FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- ANNOUNCEMENT COMMENTS TABLE
CREATE POLICY "Everyone can view comments"
  ON announcement_comments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Anyone can create comments"
  ON announcement_comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ANNOUNCEMENT LIKES TABLE
CREATE POLICY "Everyone can view likes"
  ON announcement_likes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can like announcements"
  ON announcement_likes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their own likes"
  ON announcement_likes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ATTENDANCE LOGS TABLE
CREATE POLICY "Users can view all attendance"
  ON attendance_logs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create attendance logs"
  ON attendance_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own attendance"
  ON attendance_logs FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- LEAVE REQUESTS TABLE
CREATE POLICY "Users can view all leave requests"
  ON leave_requests FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create leave requests"
  ON leave_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update all leave requests"
  ON leave_requests FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
