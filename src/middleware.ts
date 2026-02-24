import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
    function middleware(req) {
        const { pathname } = req.nextUrl;
        const token = req.nextauth.token;

        // If user must change password, redirect to change-password page
        if (
            token?.mustChangePassword &&
            pathname !== '/change-password' &&
            !pathname.startsWith('/api/')
        ) {
            return NextResponse.redirect(new URL('/change-password', req.url));
        }

        // Redirect authenticated users away from login
        if (pathname === '/login' && token) {
            return NextResponse.redirect(new URL('/dashboard', req.url));
        }

        return NextResponse.next();
    },
    {
        callbacks: {
            authorized: ({ token, req }) => {
                const { pathname } = req.nextUrl;

                // Allow public paths
                if (
                    pathname === '/login' ||
                    pathname === '/change-password' ||
                    pathname.startsWith('/api/auth') ||
                    pathname.startsWith('/api/seed') ||
                    pathname.startsWith('/api/register')
                ) {
                    return true;
                }

                return !!token;
            },
        },
    }
);

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|public).*)'],
};
