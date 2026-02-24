import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';

export interface SessionUser {
    id: string;
    name: string;
    email: string;
    role: 'employee' | 'admin';
    employeeId: string;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
    const session = await getServerSession(authOptions);
    if (!session?.user) return null;
    return session.user as SessionUser;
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
