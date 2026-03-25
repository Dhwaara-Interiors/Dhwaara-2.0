import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import jwt from 'jsonwebtoken';

export async function POST(request: Request) {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return NextResponse.json({ error: 'Please enter email and password' }, { status: 400 });
        }

        await dbConnect();

        const user = await User.findOne({
            email: email.toLowerCase(),
            isActive: true,
        }).select('+password');

        if (!user) {
            return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
        }

        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
        }

        // Sign a JWT token for the mobile app
        const secret = process.env.NEXTAUTH_SECRET || 'fallback-secret-key-123';

        // Create token payload containing public user info
        const payload = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
            employeeId: user.employeeId,
            department: user.department,
        };

        const token = jwt.sign(payload, secret, { expiresIn: '30d' });

        return NextResponse.json({
            token,
            user: payload
        });

    } catch (error: any) {
        console.error('Mobile Login Error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
