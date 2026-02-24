import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import LeaveBalance from '@/models/LeaveBalance';

export async function GET() {
    try {
        const user = await requireAuth();
        await dbConnect();

        const year = new Date().getFullYear();

        let balance = await LeaveBalance.findOne({ userId: user.id, year });

        if (!balance) {
            // Check carryforward from previous year
            const prevBalance = await LeaveBalance.findOne({ userId: user.id, year: year - 1 });
            const carriedForward = prevBalance
                ? prevBalance.totalLeaves + prevBalance.carriedForward - prevBalance.usedLeaves
                : 0;

            balance = await LeaveBalance.create({
                userId: user.id,
                year,
                totalLeaves: 12,
                usedLeaves: 0,
                carriedForward: Math.max(0, carriedForward),
            });
        }

        const available = balance.totalLeaves + balance.carriedForward - balance.usedLeaves;

        return NextResponse.json({
            year: balance.year,
            totalLeaves: balance.totalLeaves,
            usedLeaves: balance.usedLeaves,
            carriedForward: balance.carriedForward,
            available,
        });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Leave balance error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
