import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import Attendance from '@/models/Attendance';
import { normalizeDate } from '@/lib/utils';

export async function GET() {
    try {
        await requireAuth();
        await dbConnect();

        const today = normalizeDate(new Date());

        const onLeaveRecords = await Attendance.find({
            date: today,
            status: 'on-leave',
        }).populate('userId', 'name');

        const remoteRecords = await Attendance.find({
            date: today,
            status: 'working-remotely',
        }).populate('userId', 'name');

        const onLeave = onLeaveRecords.map((r: any) => ({
            name: r.userId?.name || 'Unknown',
        }));

        const workingRemotely = remoteRecords.map((r: any) => ({
            name: r.userId?.name || 'Unknown',
        }));

        return NextResponse.json({ onLeave, workingRemotely });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Dashboard error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
