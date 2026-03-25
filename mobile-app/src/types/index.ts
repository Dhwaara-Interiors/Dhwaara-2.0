// TypeScript types matching the MongoDB models in Dhwaara-2.0

export interface User {
    _id: string;
    name: string;
    email: string;
    employeeId: string;
    role: 'employee' | 'admin';
    department: string;
    designation: string;
    phone: string;
    joinDate?: string;
    dateOfBirth?: string;
    isActive: boolean;
    mustChangePassword: boolean;
}

export interface AttendanceSession {
    clockInTime: string;
    clockOutTime?: string;
    hours: number;
}

export interface AttendanceLog {
    _id: string;
    date: string;
    status: string;
    totalHours: number;
    sessions: AttendanceSession[];
}

export interface AttendanceStats {
    totalDays: number;
    presentDays: number;
    totalHours: number;
    avgHoursPerDay: number;
}

export interface CurrentAttendance {
    isClockedIn: boolean;
    clockInTime: string | null;
    sessionsCount: number;
    totalHours: number;
    attendance: AttendanceLog | null;
}

export type LeaveType = 'casual' | 'sick' | 'personal';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface LeaveRequest {
    _id: string;
    userId: { _id: string; name: string; email: string; department: string };
    startDate: string;
    endDate: string;
    leaveType: LeaveType;
    reason: string;
    status: LeaveStatus;
    reviewedBy?: { name: string };
    reviewNotes?: string;
    createdAt: string;
}

export interface LeaveBalance {
    totalLeaves: number;
    usedLeaves: number;
    carriedForward: number;
    available: number;
}

export interface Holiday {
    _id: string;
    name: string;
    date: string;
    type: 'public' | 'company';
    description?: string;
}

export type TaskStatus = 'todo' | 'in-progress' | 'in-review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface TaskComment {
    _id: string;
    userId: { _id: string; name: string } | string;
    text: string;
    createdAt: string;
}

export interface Task {
    _id: string;
    title: string;
    description: string;
    ticketId: string;
    assignedTo: { _id: string; name: string; email: string };
    assignedBy: { _id: string; name: string };
    status: TaskStatus;
    priority: TaskPriority;
    dueDate?: string;
    comments: TaskComment[];
    createdAt: string;
    updatedAt: string;
}

export type TeamMemberStatus = 'in' | 'out' | 'leave' | 'absent';

export interface TeamMember {
    _id: string;
    name: string;
    email: string;
    employeeId: string;
    department: string;
    designation: string;
    phone: string;
    dateOfBirth?: string;
    joinDate?: string;
    todayStatus: TeamMemberStatus;
}

export interface DashboardData {
    onLeave: { name: string }[];
    workingRemotely: { name: string }[];
}

export interface BirthdayAnnouncement {
    userId: string;
    name: string;
    date: string;
    type: string;
}
