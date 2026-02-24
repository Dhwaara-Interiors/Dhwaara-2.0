import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import User from '@/models/User';

export async function POST(request: NextRequest) {
    try {
        const sessionUser = await requireAuth();
        await dbConnect();

        const { currentPassword, newPassword } = await request.json();

        if (!newPassword) {
            return NextResponse.json({ error: 'New password is required' }, { status: 400 });
        }

        // Validate strong password
        const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
        if (!strongRegex.test(newPassword)) {
            return NextResponse.json(
                {
                    error:
                        'Password must be at least 8 characters with uppercase, lowercase, number, and special character',
                },
                { status: 400 }
            );
        }

        const user = await User.findById(sessionUser.id).select('+password');
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // If not first login, verify current password
        if (!user.mustChangePassword) {
            if (!currentPassword) {
                return NextResponse.json({ error: 'Current password is required' }, { status: 400 });
            }
            const isValid = await user.comparePassword(currentPassword);
            if (!isValid) {
                return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
            }
        }

        user.password = newPassword; // Will be hashed by pre-save hook
        user.mustChangePassword = false;
        await user.save();

        return NextResponse.json({ message: 'Password changed successfully' });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Change password error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
