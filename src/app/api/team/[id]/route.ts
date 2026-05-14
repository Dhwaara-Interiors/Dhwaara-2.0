import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth, requireAdmin } from '@/lib/auth';
import User from '@/models/User';
import Attendance from '@/models/Attendance';
import { normalizeDate } from '@/lib/utils';

export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const authUser = await requireAuth();
        await dbConnect();

        const user = await User.findById(params.id).select(
            'name email employeeId department designation phone dateOfBirth joinDate profilePicture location businessUnit about jobLove hobbies role isExited exitDate'
        );

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const today = normalizeDate(new Date());
        const att = await Attendance.findOne({ userId: params.id, date: today });

        let todayStatus = 'not-in';
        if ((user as any).isExited) {
            todayStatus = 'exited';
        } else if (att) {
            if (att.status === 'on-leave') {
                todayStatus = 'leave';
            } else if (att.sessions && att.sessions.length > 0) {
                const hasOpen = att.sessions.some((s: any) => s.clockInTime && !s.clockOutTime);
                todayStatus = hasOpen ? 'in' : 'out';
            }
        }

        // Admin: also fetch attendance history
        let attendanceHistory: any[] = [];
        if (authUser.role === 'admin') {
            attendanceHistory = await Attendance.find({ userId: params.id })
                .sort({ date: -1 })
                .limit(90)
                .lean();
        }

        return NextResponse.json({
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                employeeId: user.employeeId,
                department: user.department,
                designation: user.designation,
                role: user.role,
                phone: (user as any).phone || '',
                dateOfBirth: user.dateOfBirth,
                joinDate: user.joinDate,
                profilePicture: (user as any).profilePicture || '',
                location: (user as any).location || '',
                businessUnit: (user as any).businessUnit || '',
                about: (user as any).about || '',
                jobLove: (user as any).jobLove || '',
                hobbies: (user as any).hobbies || '',
                todayStatus,
                isExited: (user as any).isExited || false,
                exitDate: (user as any).exitDate || null,
            },
            attendanceHistory,
        });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Team member error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

/* ── Mark as Exit (admin only) ─────────────────────────────── */
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const adminUser = await requireAdmin();
        await dbConnect();

        // Prevent admin from marking their own account as exited
        if (adminUser.id === params.id) {
            return NextResponse.json(
                { error: 'You cannot mark your own account as exited' },
                { status: 403 }
            );
        }

        // Find the user first to get their current email
        const targetUser = await User.findById(params.id);
        if (!targetUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // Suffix email with _exited_<timestamp> to free up the unique email slot for future reuse
        const exitedEmail = `${targetUser.email}_exited_${Date.now()}`;

        const user = await User.findByIdAndUpdate(
            params.id,
            {
                $set: {
                    isExited: true,
                    isActive: false,
                    exitDate: new Date(),
                    email: exitedEmail,
                },
            },
            { new: true }
        );

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Employee marked as exited', user });
    } catch (error: any) {
        if (error.message === 'Authentication required' || error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        console.error('Mark exit error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
