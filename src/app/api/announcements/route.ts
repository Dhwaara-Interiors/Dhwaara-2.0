import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import User from '@/models/User';

export async function GET() {
    try {
        await requireAuth();
        await dbConnect();

        const now = new Date();
        const currentMonth = now.getMonth(); // 0-indexed

        // Find all users with dateOfBirth set
        const users = await User.find({
            dateOfBirth: { $exists: true, $ne: null },
            isActive: true,
        }).select('name dateOfBirth');

        const birthdays = users
            .filter((user) => {
                const dob = new Date(user.dateOfBirth);
                return dob.getMonth() === currentMonth;
            })
            .map((user) => ({
                userId: user._id,
                name: user.name,
                date: user.dateOfBirth,
                type: 'birthday' as const,
            }));

        return NextResponse.json(birthdays);
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Announcements error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
