import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import User from '@/models/User';

// GET /api/user/profile — get current user's full profile
export async function GET() {
    try {
        const authUser = await requireAuth();
        await dbConnect();

        const user = await User.findById(authUser.id).select('-password');
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({ user });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Profile GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// PATCH /api/user/profile — update name and phone
export async function PATCH(req: NextRequest) {
    try {
        const authUser = await requireAuth();
        const { name, phone } = await req.json();

        if (!name || name.trim().length === 0) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 });
        }

        await dbConnect();

        const user = await User.findByIdAndUpdate(
            authUser.id,
            { $set: { name: name.trim(), phone: phone?.trim() || '' } },
            { new: true, select: '-password' }
        );

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({ user, message: 'Profile updated successfully' });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Profile PATCH error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
