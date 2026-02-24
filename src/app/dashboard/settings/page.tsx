'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { Save } from 'lucide-react';

export default function SettingsPage() {
    const { data: session } = useSession();
    const [formData, setFormData] = useState({
        name: session?.user?.name || '',
        email: session?.user?.email || '',
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        alert('Settings updated successfully!');
    };

    return (
        <div className="p-6 max-w-2xl">
            <h1 className="text-3xl font-bold text-slate-900 mb-6">Settings</h1>

            <div className="bg-white rounded-xl shadow p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Full Name</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                        <input
                            type="email"
                            value={formData.email}
                            disabled
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Role</label>
                        <input
                            type="text"
                            value={(session?.user as any)?.role || 'employee'}
                            disabled
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Employee ID</label>
                        <input
                            type="text"
                            value={(session?.user as any)?.employeeId || ''}
                            disabled
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50"
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-amber-600 hover:bg-amber-700 text-white font-medium py-2 rounded-lg transition flex items-center justify-center gap-2"
                    >
                        <Save size={18} />
                        Save Changes
                    </button>
                </form>
            </div>
        </div>
    );
}
