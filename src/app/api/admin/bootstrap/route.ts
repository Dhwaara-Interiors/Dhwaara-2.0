import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import bcrypt from 'bcryptjs';

/**
 * POST /api/admin/bootstrap
 * One-time route to create the first admin account in a fresh database.
 * Safe to call multiple times — it does NOTHING if an admin already exists.
 * Protected by a BOOTSTRAP_SECRET env variable.
 */
export async function POST(req: NextRequest) {
    try {
        const { secret, name, email, password } = await req.json();

        // Protect with a secret key set in Vercel env vars
        if (!process.env.BOOTSTRAP_SECRET || secret !== process.env.BOOTSTRAP_SECRET) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        if (!name || !email || !password) {
            return NextResponse.json({ error: 'name, email and password are required' }, { status: 400 });
        }

        await dbConnect();

        // Safety check — refuse if an admin already exists
        const existingAdmin = await User.findOne({ role: 'admin' });
        if (existingAdmin) {
            return NextResponse.json({ error: 'An admin account already exists. Bootstrap is disabled.' }, { status: 409 });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const admin = await User.create({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            role: 'admin',
            employeeId: 'EMP001',
            department: 'Management',
            designation: 'Studio Director',
            isActive: true,
            joinDate: new Date(),
        });

        return NextResponse.json({
            message: 'Admin account created successfully. You can now log in.',
            email: admin.email,
        });
            } catch (error: any) {
        console.error('Bootstrap error:', error);
        return NextResponse.json({ error: 'Internal server error: ' + error.message }, { status: 500 });
    }
}

