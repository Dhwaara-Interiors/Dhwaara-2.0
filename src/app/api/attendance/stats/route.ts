import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import Attendance from '@/models/Attendance';
import { getCurrentWeekRange, getCurrentMonthRange, isOnTime } from '@/lib/utils';

export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth();
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const period = searchParams.get('period') || 'week';

        let dateRange;
        if (period === 'month') {
            dateRange = getCurrentMonthRange();
        } else {
            dateRange = getCurrentWeekRange();
        }

        const records = await Attendance.find({
            userId: user.id,
            date: {
                $gte: dateRange.start,
                $lte: dateRange.end,
            },
        });

        const totalDays = records.length;
        const presentDays = records.filter(
            (r) => r.status === 'present' || r.status === 'working-remotely'
        ).length;
        const totalHours = records.reduce((sum, r) => sum + (r.totalHours || 0), 0);
        const avgHoursPerDay = totalDays > 0 ? Math.round((totalHours / totalDays) * 100) / 100 : 0;

        // Use first session's clockInTime for on-time calculation
        const onTimeDays = records.filter((r) => {
            const firstSession = r.sessions?.[0];
            return firstSession?.clockInTime && isOnTime(firstSession.clockInTime);
        }).length;
        const daysWithClockIn = records.filter((r) => r.sessions?.length > 0).length;
        const onTimePercentage =
            daysWithClockIn > 0 ? Math.round((onTimeDays / daysWithClockIn) * 100) : 0;

        return NextResponse.json({
            totalDays,
            presentDays,
            totalHours: Math.round(totalHours * 100) / 100,
            avgHoursPerDay,
            onTimePercentage,
        });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Attendance stats error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
