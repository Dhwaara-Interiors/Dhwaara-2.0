import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import Attendance from '@/models/Attendance';
import { normalizeDate } from '@/lib/utils';

export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth();
        await dbConnect();

        const { action, latitude, longitude } = await request.json();

        if (!action || !['clock-in', 'clock-out'].includes(action)) {
            return NextResponse.json({ error: 'Invalid action. Use clock-in or clock-out' }, { status: 400 });
        }

        const today = normalizeDate(new Date());

        if (action === 'clock-in') {
            let attendance = await Attendance.findOne({ userId: user.id, date: today });

            if (!attendance) {
                attendance = new Attendance({
                    userId: user.id,
                    date: today,
                    status: 'present',
                    sessions: [],
                });
            }

            // Check if there's an open session (clocked in but not clocked out)
            const openSession = attendance.sessions.find((s: any) => s.clockInTime && !s.clockOutTime);
            if (openSession) {
                return NextResponse.json({ error: 'You have an active session. Please clock out first.' }, { status: 400 });
            }

            // Add a new session
            const session: any = { clockInTime: new Date() };
            if (latitude !== undefined && longitude !== undefined) {
                session.clockInLocation = { lat: latitude, lng: longitude };
            }
            attendance.sessions.push(session);

            await attendance.save();

            return NextResponse.json({
                message: 'Clocked in successfully',
                attendance,
            });
        }

        if (action === 'clock-out') {
            const attendance = await Attendance.findOne({ userId: user.id, date: today });

            if (!attendance || attendance.sessions.length === 0) {
                return NextResponse.json({ error: 'You must clock in first' }, { status: 400 });
            }

            // Find the open session
            const openSession = attendance.sessions.find((s: any) => s.clockInTime && !s.clockOutTime);
            if (!openSession) {
                return NextResponse.json({ error: 'No active session. Please clock in first.' }, { status: 400 });
            }

            openSession.clockOutTime = new Date();
            if (latitude !== undefined && longitude !== undefined) {
                openSession.clockOutLocation = { lat: latitude, lng: longitude };
            }

            // Calculate hours for this session
            const clockIn = new Date(openSession.clockInTime).getTime();
            const clockOut = new Date(openSession.clockOutTime).getTime();
            openSession.hours = Math.round(((clockOut - clockIn) / (1000 * 60 * 60)) * 100) / 100;

            // Recalculate total hours across all sessions
            attendance.totalHours = attendance.sessions.reduce((sum: number, s: any) => sum + (s.hours || 0), 0);

            await attendance.save();

            return NextResponse.json({
                message: 'Clocked out successfully',
                attendance,
            });
        }
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Attendance POST error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth();
        await dbConnect();

        const { searchParams } = new URL(request.url);
        let userId = searchParams.get('userId') || user.id;
        const startDate = searchParams.get('startDate');
        const endDate = searchParams.get('endDate');
        const limit = parseInt(searchParams.get('limit') || '30', 10);

        if (userId !== user.id && user.role !== 'admin') {
            return NextResponse.json({ error: 'Admin access required to view other users' }, { status: 403 });
        }

        const query: any = { userId };

        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        const records = await Attendance.find(query)
            .sort({ date: -1 })
            .limit(limit)
            .populate('userId', 'name email employeeId');

        return NextResponse.json({ records });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Attendance GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
