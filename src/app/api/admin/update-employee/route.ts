import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/auth';
import User from '@/models/User';

export async function PATCH(request: NextRequest) {
    try {
        await requireAdmin();
        await dbConnect();

        const { id, name, email, phone, department, designation, joinDate } = await request.json();

        if (!id) {
            return NextResponse.json({ error: 'Employee ID is required' }, { status: 400 });
        }

        // If email is being changed, ensure no other active user has that email
        if (email) {
            const conflict = await User.findOne({
                email: email.toLowerCase(),
                _id: { $ne: id },
                isExited: { $ne: true },
            });
            if (conflict) {
                return NextResponse.json({ error: 'Another active user already has this email' }, { status: 409 });
            }
        }

        const updateFields: Record<string, any> = {};
        if (name)       updateFields.name       = name.trim();
        if (email)      updateFields.email      = email.toLowerCase().trim();
        if (phone  !== undefined) updateFields.phone      = phone;
        if (department  !== undefined) updateFields.department  = department;
        if (designation !== undefined) updateFields.designation = designation;
        if (joinDate)   updateFields.joinDate   = new Date(joinDate);

        const user = await User.findByIdAndUpdate(
            id,
            { $set: updateFields },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Employee updated successfully', user });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        console.error('Update employee error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
