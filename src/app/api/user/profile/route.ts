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

// PATCH /api/user/profile — update profile fields
export async function PATCH(req: NextRequest) {
    try {
        const authUser = await requireAuth();
        const body = await req.json();
        const { name, phone, about, jobLove, hobbies, profilePicture } = body;

        if (name !== undefined && (!name || name.trim().length === 0)) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 });
        }

        await dbConnect();

        const updateFields: Record<string, any> = {};
        if (name          !== undefined) updateFields.name          = name.trim();
        if (phone         !== undefined) updateFields.phone         = phone?.trim() || '';
        if (about         !== undefined) updateFields.about         = about?.trim() || '';
        if (jobLove       !== undefined) updateFields.jobLove       = jobLove?.trim() || '';
        if (hobbies       !== undefined) updateFields.hobbies       = hobbies?.trim() || '';
        if (profilePicture !== undefined) updateFields.profilePicture = profilePicture;

        const user = await User.findByIdAndUpdate(
            authUser.id,
            { $set: updateFields },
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
