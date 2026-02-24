import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import Holiday from '@/models/Holiday';
import bcrypt from 'bcryptjs';

export async function POST() {
    try {
        await dbConnect();

        // Clear existing data
        await User.deleteMany({});
        await Holiday.deleteMany({});

        const hashedPassword = await bcrypt.hash('password123', 12);

        // Create users
        const users = await User.insertMany([
            {
                name: 'Admin User',
                email: 'admin@interior.com',
                password: hashedPassword,
                employeeId: 'EMP001',
                role: 'admin',
                department: 'Management',
                designation: 'Studio Director',
                joinDate: new Date('2022-01-15'),
                dateOfBirth: new Date('1985-03-20'),
                isActive: true,
            },
            {
                name: 'Priya Sharma',
                email: 'priya@interior.com',
                password: hashedPassword,
                employeeId: 'EMP002',
                role: 'employee',
                department: 'Design',
                designation: 'Senior Interior Designer',
                joinDate: new Date('2022-06-01'),
                dateOfBirth: new Date('1990-07-15'),
                isActive: true,
            },
            {
                name: 'Rahul Patel',
                email: 'rahul@interior.com',
                password: hashedPassword,
                employeeId: 'EMP003',
                role: 'employee',
                department: 'Design',
                designation: 'Junior Designer',
                joinDate: new Date('2023-03-10'),
                dateOfBirth: new Date('1995-11-25'),
                isActive: true,
            },
            {
                name: 'Sneha Reddy',
                email: 'sneha@interior.com',
                password: hashedPassword,
                employeeId: 'EMP004',
                role: 'employee',
                department: 'Operations',
                designation: 'Project Manager',
                joinDate: new Date('2022-09-20'),
                dateOfBirth: new Date('1992-02-14'),
                isActive: true,
            },
            {
                name: 'Arjun Nair',
                email: 'arjun@interior.com',
                password: hashedPassword,
                employeeId: 'EMP005',
                role: 'employee',
                department: 'Marketing',
                designation: 'Marketing Lead',
                joinDate: new Date('2023-01-05'),
                dateOfBirth: new Date('1993-08-30'),
                isActive: true,
            },
        ]);

        // Create holidays
        const holidays = await Holiday.insertMany([
            {
                name: 'Republic Day',
                date: new Date('2026-01-26'),
                type: 'public',
                description: 'National holiday celebrating the Constitution of India',
            },
            {
                name: 'Holi',
                date: new Date('2026-03-17'),
                type: 'public',
                description: 'Festival of Colors',
            },
            {
                name: 'Good Friday',
                date: new Date('2026-04-03'),
                type: 'public',
                description: 'Christian religious holiday',
            },
            {
                name: 'May Day',
                date: new Date('2026-05-01'),
                type: 'public',
                description: 'International Workers Day',
            },
            {
                name: 'Independence Day',
                date: new Date('2026-08-15'),
                type: 'public',
                description: 'Indian Independence Day',
            },
            {
                name: 'Diwali',
                date: new Date('2026-10-20'),
                type: 'public',
                description: 'Festival of Lights',
            },
            {
                name: 'Christmas',
                date: new Date('2026-12-25'),
                type: 'public',
                description: 'Christmas Day',
            },
            {
                name: 'Company Foundation Day',
                date: new Date('2026-06-15'),
                type: 'company',
                description: 'Annual company celebration',
            },
        ]);

        return NextResponse.json({
            message: 'Database seeded successfully',
            users: users.length,
            holidays: holidays.length,
            credentials: {
                admin: { email: 'admin@interior.com', password: 'password123' },
                employee: { email: 'priya@interior.com', password: 'password123' },
            },
        });
    } catch (error: any) {
        console.error('Seed error:', error);
        return NextResponse.json({ error: 'Failed to seed database: ' + error.message }, { status: 500 });
    }
}
