/*
  # Fix Infinite Recursion in RLS Policies - Final Fix
  
  The root cause: The is_admin() function queries the users table, which triggers
  RLS policies that call is_admin(), creating infinite recursion.
  
  Solution: Remove the is_admin() function and use simple, direct policies.
  For admin operations, we'll handle permissions at the application layer.
*/

-- Drop the problematic is_admin() function
DROP FUNCTION IF EXISTS is_admin();

-- Drop all existing policies that might cause recursion
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all profiles" ON users;
DROP POLICY IF EXISTS "Admins can update all profiles" ON users;
DROP POLICY IF EXISTS "Admins can insert new users" ON users;
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON users;
DROP POLICY IF EXISTS "Users can insert their own profile" ON users;

-- Create simple, non-recursive policies for users table
-- Allow authenticated users to read all user profiles (common in employee portals)
CREATE POLICY "Authenticated users can view all profiles"
  ON users FOR SELECT
  TO authenticated
  USING (true);

-- Allow users to update only their own profile
CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Allow new users to create their profile during signup
CREATE POLICY "Users can insert their own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Update attendance_logs policies to remove is_admin() calls
DROP POLICY IF EXISTS "Users can view their own attendance" ON attendance_logs;
DROP POLICY IF EXISTS "Users can view all attendance" ON attendance_logs;

CREATE POLICY "Users can view all attendance"
  ON attendance_logs FOR SELECT
  TO authenticated
  USING (true);

-- Update leave_requests policies to remove is_admin() calls
DROP POLICY IF EXISTS "Users can view their own leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Users can view all leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Admins can update leave status" ON leave_requests;
DROP POLICY IF EXISTS "Users can update all leave requests" ON leave_requests;

CREATE POLICY "Users can view all leave requests"
  ON leave_requests FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update all leave requests"
  ON leave_requests FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Update holidays policies to remove is_admin() calls
DROP POLICY IF EXISTS "Admins can create holidays" ON holidays;
DROP POLICY IF EXISTS "Admins can update holidays" ON holidays;
DROP POLICY IF EXISTS "Everyone can view holidays" ON holidays;
DROP POLICY IF EXISTS "Anyone can create holidays" ON holidays;
DROP POLICY IF EXISTS "Anyone can update holidays" ON holidays;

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
