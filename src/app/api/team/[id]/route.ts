import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import User from '@/models/User';
import Attendance from '@/models/Attendance';
import { normalizeDate } from '@/lib/utils';

export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        await requireAuth();
        await dbConnect();

        const user = await User.findById(params.id).select(
            'name email employeeId department designation phone dateOfBirth joinDate'
        );

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const today = normalizeDate(new Date());
        const att = await Attendance.findOne({ userId: params.id, date: today });

        let todayStatus = 'absent';
        if (att) {
            if (att.status === 'on-leave') {
                todayStatus = 'leave';
            } else if (att.sessions && att.sessions.length > 0) {
                const hasOpen = att.sessions.some((s: any) => s.clockInTime && !s.clockOutTime);
                todayStatus = hasOpen ? 'in' : 'out';
            }
        }

        return NextResponse.json({
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                employeeId: user.employeeId,
                department: user.department,
                designation: user.designation,
                phone: (user as any).phone || '',
                dateOfBirth: user.dateOfBirth,
                joinDate: user.joinDate,
                todayStatus,
            },
        });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Team member error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
