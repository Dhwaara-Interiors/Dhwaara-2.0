import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import LeaveRequest from '@/models/LeaveRequest';
import LeaveBalance from '@/models/LeaveBalance';

async function getOrCreateBalance(userId: string, year: number) {
    let balance = await LeaveBalance.findOne({ userId, year });
    if (!balance) {
        // Check for previous year carryforward
        const prevBalance = await LeaveBalance.findOne({ userId, year: year - 1 });
        const carriedForward = prevBalance
            ? prevBalance.totalLeaves + prevBalance.carriedForward - prevBalance.usedLeaves
            : 0;

        balance = await LeaveBalance.create({
            userId,
            year,
            totalLeaves: 12,
            usedLeaves: 0,
            carriedForward: Math.max(0, carriedForward),
        });
    }
    return balance;
}

export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth();
        await dbConnect();

        const { startDate, endDate, leaveType, reason } = await request.json();

        if (!startDate || !endDate || !reason) {
            return NextResponse.json(
                { error: 'Start date, end date, and reason are required' },
                { status: 400 }
            );
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        if (end < start) {
            return NextResponse.json({ error: 'End date must be after start date' }, { status: 400 });
        }

        // Calculate number of leave days
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const leaveDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        const year = start.getFullYear();

        // WFH is not a leave — skip balance check
        const isWFH = leaveType === 'wfh';

        if (!isWFH) {
            const balance = await getOrCreateBalance(user.id, year);
            const available = balance.totalLeaves + balance.carriedForward - balance.usedLeaves;
            if (leaveDays > available) {
                return NextResponse.json(
                    { error: `Insufficient leave balance. Available: ${available}, Requested: ${leaveDays}` },
                    { status: 400 }
                );
            }
        }

        const leaveRequest = await LeaveRequest.create({
            userId: user.id,
            startDate: start,
            endDate: end,
            leaveType: leaveType || 'casual',
            reason,
        });

        return NextResponse.json({ leaveRequest }, { status: 201 });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Leave request error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth();
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const status = searchParams.get('status');

        let query: any;

        if (user.role === 'admin') {
            // Admin gets all leave requests, optionally filtered by status
            query = status ? { status } : {};
        } else {
            // Employee gets only their own
            query = { userId: user.id };
            if (status) query.status = status;
        }

        const leaves = await LeaveRequest.find(query)
            .sort({ createdAt: -1 })
            .populate('userId', 'name email employeeId department')
            .populate('reviewedBy', 'name');

        return NextResponse.json({ leaves });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Leave list error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
