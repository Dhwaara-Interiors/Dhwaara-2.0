import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';

export async function POST(request: NextRequest) {
    try {
        await dbConnect();

        const { name, email, password, employeeId, role, department, designation } = await request.json();

        if (!name || !email || !password) {
            return NextResponse.json(
                { error: 'Name, email, and password are required' },
                { status: 400 }
            );
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
        }

        // Generate employeeId if not provided
        const finalEmployeeId = employeeId || `EMP${Date.now().toString().slice(-6)}`;

        const user = await User.create({
            name,
            email: email.toLowerCase(),
            password, // Will be hashed by the pre-save hook in the User model
            employeeId: finalEmployeeId,
            role: role || 'admin',
            department: department || 'Management',
            designation: designation || 'Director',
            isActive: true,
        });

        return NextResponse.json(
            {
                message: 'User registered successfully',
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    employeeId: user.employeeId,
                    role: user.role,
                },
            },
            { status: 201 }
        );
    } catch (error: any) {
        console.error('Register error:', error);
        return NextResponse.json(
            { error: 'Failed to register user: ' + error.message },
            { status: 500 }
        );
    }
}
