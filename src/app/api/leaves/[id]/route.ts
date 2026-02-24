import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/auth';
import LeaveRequest from '@/models/LeaveRequest';
import LeaveBalance from '@/models/LeaveBalance';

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

        // If approved, update leave balance
        if (status === 'approved') {
            const start = new Date(leave.startDate);
            const end = new Date(leave.endDate);
            const leaveDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

            const year = start.getFullYear();
            await LeaveBalance.findOneAndUpdate(
                { userId: leave.userId, year },
                { $inc: { usedLeaves: leaveDays } }
            );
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
