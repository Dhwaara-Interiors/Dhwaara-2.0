import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/auth';
import LeaveRequest from '@/models/LeaveRequest';
import LeaveBalance from '@/models/LeaveBalance';
import Attendance from '@/models/Attendance';
import { normalizeDate } from '@/lib/utils';

export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const admin = await requireAdmin();
        await dbConnect();

        const { status, reviewNotes } = await request.json();

        if (!status || !['approved', 'rejected'].includes(status)) {
            return NextResponse.json({ error: 'Status must be approved or rejected' }, { status: 400 });
        }

        const leave = await LeaveRequest.findById(params.id);
        if (!leave) {
            return NextResponse.json({ error: 'Leave request not found' }, { status: 404 });
        }

        if (leave.status !== 'pending') {
            return NextResponse.json({ error: 'Leave request already processed' }, { status: 400 });
        }

        leave.status = status;
        leave.reviewedBy = admin.id as any;
        if (reviewNotes) leave.reviewNotes = reviewNotes;
        await leave.save();

        if (status === 'approved') {
            const start = new Date(leave.startDate);
            const end = new Date(leave.endDate);
            const leaveDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

            const year = start.getFullYear();
            await LeaveBalance.findOneAndUpdate(
                { userId: leave.userId, year },
                { $inc: { usedLeaves: leaveDays } }
            );

            // Create/upsert Attendance record with status 'on-leave' for every leave day
            // This ensures dashboard, team page, and employee profile all see the correct status.
            const current = new Date(start);
            while (current <= end) {
                const dayOfWeek = current.getDay();
                if (dayOfWeek !== 0) { // skip Sundays (weekly off)
                    const dateKey = normalizeDate(new Date(current));
                    await Attendance.findOneAndUpdate(
                        { userId: leave.userId, date: dateKey },
                        {
                            $setOnInsert: { sessions: [], totalHours: 0 },
                            $set: { status: 'on-leave' },
                        },
                        { upsert: true, new: true }
                    );
                }
                current.setDate(current.getDate() + 1);
            }
        }

        return NextResponse.json({ leave });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        console.error('Leave review error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
