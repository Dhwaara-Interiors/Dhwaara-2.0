import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';

export interface SessionUser {
    id: string;
    name: string;
    email: string;
    role: 'employee' | 'admin';
    employeeId: string;
}

import { headers } from 'next/headers';
import User from '@/models/User';
import { dbConnect } from '@/lib/mongodb';

export async function getCurrentUser(): Promise<SessionUser | null> {
    // 1. Check for standard NextAuth session cookie
    const session = await getServerSession(authOptions);
    if (session?.user) {
        return session.user as SessionUser;
    }

    // 2. Check for Mobile JWT custom headers from middleware
    const headersList = headers();
    const userId = headersList.get('x-user-id');

    if (userId) {
        await dbConnect();
        const user = await User.findById(userId);
        if (user) {
            return {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role,
                employeeId: user.employeeId,
            } as SessionUser;
        }
    }

    return null;
}

export async function requireAuth(): Promise<SessionUser> {
    const user = await getCurrentUser();
    if (!user) {
        throw new Error('Authentication required');
    }
    return user;
}

export async function requireAdmin(): Promise<SessionUser> {
    const user = await requireAuth();
    if (user.role !== 'admin') {
        throw new Error('Admin access required');
    }
    return user;
}
