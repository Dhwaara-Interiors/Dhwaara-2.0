import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/auth';
import Attendance from '@/models/Attendance';
import User from '@/models/User';

/**
 * GET /api/admin/attendance-report
 * Query params:
 *   startDate (YYYY-MM-DD)  — defaults to first day of current month
 *   endDate   (YYYY-MM-DD)  — defaults to today
 *   search    (string)      — employee name or email partial match
 */
export async function GET(request: NextRequest) {
    try {
        await requireAdmin();
        await dbConnect();

        const { searchParams } = new URL(request.url);

        // --- Date range (default: current month) ---
        const now = new Date();
        const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const defaultEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0); // last day of month

        const startDate = searchParams.get('startDate')
            ? new Date(searchParams.get('startDate')!)
            : defaultStart;
        const endDate = searchParams.get('endDate')
            ? new Date(searchParams.get('endDate')!)
            : defaultEnd;

        // Normalize end to include the whole day
        endDate.setHours(23, 59, 59, 999);
        startDate.setHours(0, 0, 0, 0);

        // --- Employee filter ---
        const search = searchParams.get('search')?.trim() || '';
        const userQuery: any = { isActive: true };
        if (search) {
            userQuery.$or = [
                { name:  { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
            ];
        }

        const users = await User.find(userQuery)
            .select('name email employeeId department designation')
            .sort({ name: 1 });

        if (users.length === 0) {
            return NextResponse.json({ rows: [], startDate, endDate });
        }

        const userIds = users.map((u: any) => u._id);

        // Pull attendance records within range for matched users
        const records = await Attendance.find({
            userId: { $in: userIds },
            date: { $gte: startDate, $lte: endDate },
        }).sort({ date: 1 });

        // Build a map: userId -> { date -> record }
        const recordMap = new Map<string, Map<string, any>>();
        for (const rec of records) {
            const uid = rec.userId.toString();
            if (!recordMap.has(uid)) recordMap.set(uid, new Map());
            const dateKey = new Date(rec.date).toISOString().slice(0, 10);
            recordMap.get(uid)!.set(dateKey, rec);
        }

        // Generate all calendar dates in range
        const dates: string[] = [];
        const cur = new Date(startDate);
        while (cur <= endDate) {
            dates.push(cur.toISOString().slice(0, 10));
            cur.setDate(cur.getDate() + 1);
        }

        // Build flattened rows: one row per (employee × day)
        const rows: any[] = [];
        for (const user of users) {
            const uid = (user as any)._id.toString();
            const dayMap = recordMap.get(uid) || new Map();

            for (const dateKey of dates) {
                const dow = new Date(dateKey).getDay();
                if (dow === 0) continue; // Skip Sundays

                const rec = dayMap.get(dateKey);
                let status = 'Absent';
                let totalHours = 0;
                let clockIn = '';
                let clockOut = '';

                if (rec) {
                    if (rec.status === 'on-leave') {
                        status = 'On Leave';
                    } else if (rec.sessions && rec.sessions.length > 0) {
                        const first = rec.sessions[0];
                        const last  = rec.sessions[rec.sessions.length - 1];
                        clockIn  = first.clockInTime
                            ? new Date(first.clockInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata', hour12: true })
                            : '';
                        clockOut = last.clockOutTime
                            ? new Date(last.clockOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata', hour12: true })
                            : 'Active';
                        totalHours = rec.totalHours || 0;
                        status = 'Present';
                    }
                }

                rows.push({
                    employeeName: (user as any).name,
                    employeeId:   (user as any).employeeId || 'N/A',
                    email:        (user as any).email,
                    department:   (user as any).department || '',
                    date:         dateKey,
                    dayOfWeek:    new Date(dateKey).toLocaleDateString('en-IN', { weekday: 'short' }),
                    status,
                    clockIn,
                    clockOut,
                    totalHours: totalHours ? `${Math.floor(totalHours)}h ${Math.round((totalHours % 1) * 60)}m` : '',
                });
            }
        }

        return NextResponse.json({
            rows,
            startDate: startDate.toISOString().slice(0, 10),
            endDate:   endDate.toISOString().slice(0, 10),
            total:     rows.length,
        });
    } catch (error: any) {
        if (error.message === 'Authentication required' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        console.error('Attendance report error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
