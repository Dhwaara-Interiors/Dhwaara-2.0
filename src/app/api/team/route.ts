import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import User from '@/models/User';
import Attendance from '@/models/Attendance';
import { normalizeDate } from '@/lib/utils';

export async function GET() {
    try {
        const authUser = await requireAuth();
        await dbConnect();

        const isAdmin = authUser.role === 'admin';
        const query = isAdmin
            ? { isActive: true }
            : { isActive: true, $or: [{ isExited: false }, { isExited: { $exists: false } }] };

        const users = await User.find(query).select(
            'name email employeeId department designation phone dateOfBirth joinDate profilePicture location businessUnit isExited exitDate'
        );

        const today = normalizeDate(new Date());

        // Get today's attendance for all users
        const attendances = await Attendance.find({ date: today });

        const team = users.map((user) => {
            const att = attendances.find((a) => a.userId.toString() === user._id.toString());
            let todayStatus = 'not-in';
            if (att) {
                if (att.status === 'on-leave') {
                    todayStatus = 'leave';
                } else if (att.sessions && att.sessions.length > 0) {
                    const hasOpen = att.sessions.some((s: any) => s.clockInTime && !s.clockOutTime);
                    todayStatus = hasOpen ? 'in' : 'out';
                }
            }

            return {
                _id: user._id,
                name: user.name,
                email: user.email,
                employeeId: user.employeeId,
                department: user.department,
                designation: user.designation,
                phone: (user as any).phone || '',
                dateOfBirth: user.dateOfBirth,
                joinDate: user.joinDate,
                profilePicture: (user as any).profilePicture || '',
                location: (user as any).location || '',
                businessUnit: (user as any).businessUnit || 'Dhwaara Interiors',
                isExited: (user as any).isExited || false,
                exitDate: (user as any).exitDate || null,
                todayStatus,
            };
        });

        return NextResponse.json({ team });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Team list error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
