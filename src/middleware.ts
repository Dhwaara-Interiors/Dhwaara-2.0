import { getToken } from 'next-auth/jwt';
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

// Paths that don't require any authentication  
const publicPaths = ['/login', '/change-password', '/api/auth', '/api/seed', '/api/register', '/api/admin/bootstrap', '/careers', '/api/careers'];

export default async function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;

    // 1. Allow public paths
    if (publicPaths.some(p => pathname.startsWith(p))) {
        return NextResponse.next();
    }

    // 2. Check for Mobile App Bearer Token (JWT from /api/auth/mobile-login)
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        try {
            // Verify mobile JWT — jose is Edge Runtime compatible (unlike jsonwebtoken)
            const secretStr = process.env.NEXTAUTH_SECRET || 'fallback-secret-key-123';
            const secretKey = new TextEncoder().encode(secretStr);
            const { payload } = await jwtVerify(token, secretKey);

            // Pass the user id downstream via a custom header
            const requestHeaders = new Headers(req.headers);
            requestHeaders.set('x-user-id', String((payload as any).id ?? ''));
            return NextResponse.next({
                request: { headers: requestHeaders }
            });
        } catch (error) {
            // Invalid Bearer token
            return NextResponse.json({ error: 'Unauthorized token' }, { status: 401 });
        }
    }

    // 3. Fallback to NextAuth Session Cookie (for web browser users)
    const sessionToken = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

    // If no session and trying to access protected route -> redirect to login (or 401 for API)
    if (!sessionToken) {
        if (pathname.startsWith('/api/')) {
            return NextResponse.json({ error: 'Unauthorized session' }, { status: 401 });
        }
        return NextResponse.redirect(new URL('/login', req.url));
    }

    // If user must change password
    if (
        sessionToken?.mustChangePassword &&
        pathname !== '/change-password' &&
        !pathname.startsWith('/api/')
    ) {
        return NextResponse.redirect(new URL('/change-password', req.url));
    }

    // Redirect authenticated web users away from login
    if (pathname === '/login' && sessionToken) {
        return NextResponse.redirect(new URL('/dashboard', req.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|public).*)'],
};
