import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import Attendance from '@/models/Attendance';
import { normalizeDate } from '@/lib/utils';

export async function GET() {
    try {
        const user = await requireAuth();
        await dbConnect();

        const today = normalizeDate(new Date());

        const attendance = await Attendance.findOne({
            userId: user.id,
            date: today,
        });

        const openSession = attendance?.sessions?.find((s: any) => s.clockInTime && !s.clockOutTime);
        const isClockedIn = !!openSession;

        return NextResponse.json({
            isClockedIn,
            clockInTime: openSession?.clockInTime || null,
            sessionsCount: attendance?.sessions?.length || 0,
            totalHours: attendance?.totalHours || 0,
            attendance: attendance || null,
        });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Current attendance error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
