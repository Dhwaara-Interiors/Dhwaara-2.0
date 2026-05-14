import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/auth';
import User from '@/models/User';
import LeaveBalance from '@/models/LeaveBalance';

export async function POST(request: NextRequest) {
    try {
        await requireAdmin();
        await dbConnect();

        const { name, email, dateOfBirth, joinDate, department, designation, role, phone } = await request.json();

        if (!name || !email || !dateOfBirth) {
            return NextResponse.json(
                { error: 'Name, email, and date of birth are required' },
                { status: 400 }
            );
        }

        // Check duplicate email — allow reuse if previous user was marked as exited
        const existing = await User.findOne({ email: email.toLowerCase(), isExited: { $ne: true } });
        if (existing) {
            return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
        }

        // Generate password: Name@DDMMYYYY (first letter capital)
        const dob = new Date(dateOfBirth);
        const dd = String(dob.getDate()).padStart(2, '0');
        const mm = String(dob.getMonth() + 1).padStart(2, '0');
        const yyyy = dob.getFullYear();
        const firstName = name.trim().split(' ')[0];
        const password = `${firstName.charAt(0).toUpperCase()}${firstName.slice(1).toLowerCase()}@${dd}${mm}${yyyy}`;

        // Generate employee ID
        const count = await User.countDocuments();
        const employeeId = `EMP${String(count + 1).padStart(4, '0')}`;

        const user = await User.create({
            name,
            email: email.toLowerCase(),
            password,
            employeeId,
            role: role || 'employee',
            department: department || '',
            designation: designation || '',
            phone: phone || '',
            dateOfBirth: dob,
            joinDate: joinDate ? new Date(joinDate) : new Date(),
            mustChangePassword: true,
            isActive: true,
        });

        // Create leave balance for this year
        const year = new Date().getFullYear();
        await LeaveBalance.create({
            userId: user._id,
            year,
            totalLeaves: 12,
            usedLeaves: 0,
            carriedForward: 0,
        });

        return NextResponse.json(
            {
                message: 'Employee created successfully',
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    employeeId: user.employeeId,
                    role: user.role,
                },
                generatedPassword: password,
            },
            { status: 201 }
        );
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        console.error('Create employee error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
