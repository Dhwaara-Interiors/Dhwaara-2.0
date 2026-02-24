'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Lock, Eye, EyeOff, Check, X as XIcon } from 'lucide-react';

export default function ChangePasswordPage() {
    const { data: session, update } = useSession();
    const router = useRouter();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const mustChange = (session?.user as any)?.mustChangePassword;

    const passwordChecks = [
        { label: 'At least 8 characters', check: newPassword.length >= 8 },
        { label: 'One uppercase letter', check: /[A-Z]/.test(newPassword) },
        { label: 'One lowercase letter', check: /[a-z]/.test(newPassword) },
        { label: 'One number', check: /\d/.test(newPassword) },
        { label: 'One special character (@$!%*?&#)', check: /[@$!%*?&#]/.test(newPassword) },
    ];

    const allValid = passwordChecks.every((c) => c.check) && newPassword === confirmPassword;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (!allValid) {
            setError('Please meet all password requirements');
            return;
        }

        setLoading(true);
        try {
            const body: any = { newPassword };
            if (!mustChange) body.currentPassword = currentPassword;

            const res = await fetch('/api/user/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            const data = await res.json();
            if (res.ok) {
                // Update session to remove mustChangePassword
                await update({ mustChangePassword: false });
                // Redirect to dashboard with welcome message
                router.push('/dashboard?welcome=1');
            } else {
                setError(data.error);
            }
        } catch {
            setError('Failed to change password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-amber-50 to-slate-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="bg-white rounded-2xl shadow-xl p-8">
                    <div className="text-center mb-8">
                        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Lock className="text-amber-600" size={28} />
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900 mb-2">
                            {mustChange ? 'Set Your New Password' : 'Change Password'}
                        </h1>
                        <p className="text-slate-600 text-sm">
                            {mustChange
                                ? 'Welcome! For security, please create a strong password to continue.'
                                : 'Enter your current password and choose a new one.'}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {!mustChange && (
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Current Password
                                </label>
                                <input
                                    type="password"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500"
                                    required
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                New Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg px-4 py-2.5 pr-10 outline-none focus:ring-2 focus:ring-amber-500"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-3 text-slate-400"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {/* Password requirements */}
                        {newPassword && (
                            <div className="space-y-1.5">
                                {passwordChecks.map((item, i) => (
                                    <div key={i} className="flex items-center gap-2 text-xs">
                                        {item.check ? (
                                            <Check size={14} className="text-green-500" />
                                        ) : (
                                            <XIcon size={14} className="text-red-400" />
                                        )}
                                        <span className={item.check ? 'text-green-600' : 'text-slate-500'}>
                                            {item.label}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                Confirm New Password
                            </label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500"
                                required
                            />
                            {confirmPassword && newPassword !== confirmPassword && (
                                <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
                            )}
                        </div>

                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || !allValid}
                            className="w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg transition"
                        >
                            {loading ? 'Saving...' : 'Set Password'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
