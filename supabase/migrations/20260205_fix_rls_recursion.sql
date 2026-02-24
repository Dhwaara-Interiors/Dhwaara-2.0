/*
  # Fix Infinite Recursion in RLS Policies
  
  The problem: RLS policies were querying the users table to check roles,
  which caused infinite recursion when trying to access the users table.
  
  The solution: Use simpler policies that don't create circular dependencies.
  We'll allow authenticated users to read their own profile and admin operations
  will be handled at the application level.
*/

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all profiles" ON users;
DROP POLICY IF EXISTS "Admins can update user profiles" ON users;

-- Create new, simpler policies without recursion
CREATE POLICY "Users can view their own profile"
  ON users FOR SELECT
  TO authenticated  
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- For admin access, we'll create a function that checks the role without recursion
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    SELECT role = 'admin'
    FROM users
    WHERE id = auth.uid()
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Now create admin policies using the function
CREATE POLICY "Admins can view all profiles"
  ON users FOR SELECT
  TO authenticated
  USING (is_admin() = true);

CREATE POLICY "Admins can update all profiles"
  ON users FOR UPDATE
  TO authenticated
  USING (is_admin() = true)
  WITH CHECK (is_admin() = true);

CREATE POLICY "Admins can insert new users"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (is_admin() = true);

-- Update attendance_logs policies
DROP POLICY IF EXISTS "Users can view their own attendance" ON attendance_logs;
CREATE POLICY "Users can view their own attendance"
  ON attendance_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR is_admin() = true);

-- Update leave_requests policies  
DROP POLICY IF EXISTS "Users can view their own leave requests" ON leave_requests;
CREATE POLICY "Users can view their own leave requests"
  ON leave_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR is_admin() = true);

DROP POLICY IF EXISTS "Admins can update leave status" ON leave_requests;
CREATE POLICY "Admins can update leave status"
  ON leave_requests FOR UPDATE
  TO authenticated
  USING (is_admin() = true)
  WITH CHECK (is_admin() = true);

-- Update holidays policies
DROP POLICY IF EXISTS "Admins can create holidays" ON holidays;
DROP POLICY IF EXISTS "Admins can update holidays" ON holidays;

CREATE POLICY "Admins can create holidays"
  ON holidays FOR INSERT
  TO authenticated
  WITH CHECK (is_admin() = true);

CREATE POLICY "Admins can update holidays"
  ON holidays FOR UPDATE
  TO authenticated
  USING (is_admin() = true)
  WITH CHECK (is_admin() = true);
