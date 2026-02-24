import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import User from '@/models/User';

const navItems = [
    { label: 'Home', path: '/dashboard' },
    { label: 'Me / Attendance', path: '/dashboard/attendance' },
    { label: 'My Team', path: '/dashboard/team' },
    { label: 'Inbox', path: '/dashboard/inbox' },
    { label: 'Organization', path: '/dashboard/organization' },
    { label: 'Tasks', path: '/dashboard/tasks' },
    { label: 'Performance', path: '/dashboard/performance' },
    { label: 'Settings / Edit Profile', path: '/dashboard/settings' },
];

export async function GET(request: NextRequest) {
    try {
        await requireAuth();
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const q = searchParams.get('q')?.trim();

        if (!q || q.length < 2) {
            return NextResponse.json({ employees: [], pages: [] });
        }

        const regex = new RegExp(q, 'i');

        // Search employees
        const employees = await User.find({
            isActive: true,
            $or: [{ name: regex }, { email: regex }, { employeeId: regex }],
        })
            .select('name email employeeId department designation')
            .limit(10);

        // Search navigation items
        const pages = navItems.filter((item) => item.label.toLowerCase().includes(q.toLowerCase()));

        return NextResponse.json({ employees, pages });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Search error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
