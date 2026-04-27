import { AuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';

export const authOptions: AuthOptions = {
    providers: [
        CredentialsProvider({
            name: 'Credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    throw new Error('Please enter email and password');
                }

                await dbConnect();

                const user = await User.findOne({
                    email: credentials.email.toLowerCase(),
                    isActive: true,
                    isExited: { $ne: true },
                }).select('+password');

                if (!user) {
                    throw new Error('Invalid email or password');
                }

                const isPasswordValid = await user.comparePassword(credentials.password);

                if (!isPasswordValid) {
                    throw new Error('Invalid email or password');
                }

                return {
                    id: user._id.toString(),
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    employeeId: user.employeeId,
                    mustChangePassword: user.mustChangePassword || false,
                };
            },
        }),
    ],
    session: {
        strategy: 'jwt',
        maxAge: 30 * 24 * 60 * 60, // 30 days
    },
    callbacks: {
        async jwt({ token, user, trigger, session }) {
            if (user) {
                token.id = user.id;
                token.role = (user as any).role;
                token.employeeId = (user as any).employeeId;
                token.mustChangePassword = (user as any).mustChangePassword;
            }
            // Handle session.update() calls — e.g. after forced password change
            if (trigger === 'update' && session !== undefined) {
                if (typeof session.mustChangePassword === 'boolean') {
                    token.mustChangePassword = session.mustChangePassword;
                }
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                (session.user as any).id = token.id;
                (session.user as any).role = token.role;
                (session.user as any).employeeId = token.employeeId;
                (session.user as any).mustChangePassword = token.mustChangePassword;
            }
            return session;
        },
    },
    pages: {
        signIn: '/login',
    },
    secret: process.env.NEXTAUTH_SECRET,
};
