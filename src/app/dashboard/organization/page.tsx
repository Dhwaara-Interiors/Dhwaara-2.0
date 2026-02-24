'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import {
    Building2,
    Users,
    Calendar,
    ClipboardList,
    Plus,
    Trash2,
    UserPlus,
    X,
} from 'lucide-react';

interface Holiday {
    _id: string;
    name: string;
    date: string;
    type: string;
    description?: string;
}

export default function OrganizationPage() {
    const { data: session } = useSession();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [loadingHolidays, setLoadingHolidays] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showCreateEmployee, setShowCreateEmployee] = useState(false);
    const [createResult, setCreateResult] = useState<{ name: string; email: string; password: string } | null>(null);
    const [createError, setCreateError] = useState('');
    const [createLoading, setCreateLoading] = useState(false);
    const [empForm, setEmpForm] = useState({
        name: '',
        email: '',
        dateOfBirth: '',
        department: '',
        designation: '',
        phone: '',
        role: 'employee',
    });
    const [formData, setFormData] = useState({
        name: '',
        date: '',
        description: '',
        type: 'public',
    });

    const isAdmin = (session?.user as any)?.role === 'admin';

    useEffect(() => {
        if (activeTab === 'holidays' && isAdmin) {
            fetchHolidays();
        }
    }, [activeTab, isAdmin]);

    const fetchHolidays = async () => {
        setLoadingHolidays(true);
        try {
            const res = await fetch('/api/holidays');
            if (res.ok) {
                const data = await res.json();
                setHolidays(data.holidays || []);
            }
        } catch (error) {
            console.error('Error fetching holidays:', error);
        } finally {
            setLoadingHolidays(false);
        }
    };

    const handleAddHoliday = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name || !formData.date) {
            alert('Please fill in required fields');
            return;
        }

        try {
            const res = await fetch('/api/holidays', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (res.ok) {
                setFormData({ name: '', date: '', description: '', type: 'public' });
                setShowAddModal(false);
                fetchHolidays();
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to add holiday');
            }
        } catch (error) {
            alert('Error adding holiday');
        }
    };

    const handleDeleteHoliday = async (id: string) => {
        if (!window.confirm('Are you sure?')) return;

        try {
            const res = await fetch(`/api/holidays?id=${id}`, { method: 'DELETE' });
            if (res.ok) {
                fetchHolidays();
            } else {
                alert('Error deleting holiday');
            }
        } catch (error) {
            alert('Error deleting holiday');
        }
    };

    const handleCreateEmployee = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreateError('');
        setCreateResult(null);
        setCreateLoading(true);

        try {
            const res = await fetch('/api/admin/create-employee', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(empForm),
            });
            const data = await res.json();
            if (res.ok) {
                setCreateResult({
                    name: data.user.name,
                    email: data.user.email,
                    password: data.generatedPassword,
                });
                setEmpForm({ name: '', email: '', dateOfBirth: '', department: '', designation: '', phone: '', role: 'employee' });
            } else {
                setCreateError(data.error);
            }
        } catch {
            setCreateError('Failed to create employee');
        } finally {
            setCreateLoading(false);
        }
    };

    if (!isAdmin) {
        return (
            <div className="p-6">
                <h1 className="text-3xl font-bold text-brand-secondary mb-6">Organization</h1>
                <div className="bg-white rounded-xl shadow p-12 text-center">
                    <Building2 size={48} className="mx-auto mb-4 opacity-30 text-brand-primary" />
                    <p className="text-slate-600">This section is for administrators only</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold text-slate-900 mb-6">Organization Management</h1>

            <div className="bg-white rounded-xl shadow">
                <div className="flex border-b border-slate-200 overflow-x-auto">
                    {[
                        { key: 'dashboard', icon: Building2, label: 'Dashboard' },
                        { key: 'holidays', icon: Calendar, label: 'Holidays' },
                        { key: 'reports', icon: ClipboardList, label: 'Reports' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-6 py-4 font-medium transition flex items-center gap-2 whitespace-nowrap ${activeTab === tab.key
                                ? 'text-brand-primary border-b-2 border-brand-primary'
                                : 'text-slate-600 hover:text-brand-secondary'
                                }`}
                        >
                            <tab.icon size={18} />
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="p-6">
                    {activeTab === 'dashboard' && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
                                    <Users size={24} className="text-blue-600 mb-2" />
                                    <p className="text-slate-600 text-sm mb-1">Total Employees</p>
                                    <p className="text-3xl font-bold text-slate-900">5</p>
                                </div>
                                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
                                    <Building2 size={24} className="text-green-600 mb-2" />
                                    <p className="text-slate-600 text-sm mb-1">Present Today</p>
                                    <p className="text-3xl font-bold text-slate-900">0</p>
                                </div>
                                <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-6">
                                    <Calendar size={24} className="text-orange-600 mb-2" />
                                    <p className="text-slate-600 text-sm mb-1">On Leave</p>
                                    <p className="text-3xl font-bold text-slate-900">0</p>
                                </div>
                            </div>

                            <div className="bg-slate-50 rounded-lg p-6">
                                <h3 className="font-semibold text-slate-900 mb-4">Quick Actions</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <button
                                        onClick={() => setActiveTab('holidays')}
                                        className="bg-white border border-slate-200 hover:border-brand-primary px-4 py-3 rounded-full transition text-left font-medium text-brand-secondary"
                                    >
                                        Manage Holidays
                                    </button>
                                    <button
                                        onClick={() => setShowCreateEmployee(true)}
                                        className="bg-white border border-slate-200 hover:border-brand-primary px-4 py-3 rounded-full transition text-left font-medium text-brand-secondary flex items-center gap-2"
                                    >
                                        <UserPlus size={18} className="text-brand-primary" />
                                        Create Employee
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'holidays' && (
                        <div>
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-brand-secondary">Holiday Management</h2>
                                <button
                                    onClick={() => setShowAddModal(true)}
                                    className="bg-brand-primary hover:bg-brand-primary/90 text-white px-6 py-2 rounded-full font-medium flex items-center gap-2 transition"
                                >
                                    <Plus size={18} />
                                    Add Holiday
                                </button>
                            </div>

                            {loadingHolidays ? (
                                <div className="text-center py-8 text-slate-600">Loading...</div>
                            ) : holidays.length === 0 ? (
                                <div className="text-center py-12 text-slate-600">
                                    <Calendar size={40} className="mx-auto mb-4 opacity-30" />
                                    <p>No holidays added yet</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {holidays.map((holiday) => (
                                        <div
                                            key={holiday._id}
                                            className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
                                        >
                                            <div>
                                                <h3 className="font-semibold text-slate-900">{holiday.name}</h3>
                                                <p className="text-sm text-slate-600">
                                                    {new Date(holiday.date).toLocaleDateString('en-US', {
                                                        weekday: 'long',
                                                        month: 'long',
                                                        day: 'numeric',
                                                        year: 'numeric',
                                                    })}
                                                </p>
                                                {holiday.description && (
                                                    <p className="text-xs text-slate-500 mt-1">{holiday.description}</p>
                                                )}
                                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded mt-1 inline-block">
                                                    {holiday.type}
                                                </span>
                                            </div>
                                            <button
                                                onClick={() => handleDeleteHoliday(holiday._id)}
                                                className="p-2 hover:bg-red-50 rounded-lg transition"
                                            >
                                                <Trash2 size={18} className="text-red-600" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'reports' && (
                        <div className="text-center py-12 text-slate-600">
                            <ClipboardList size={40} className="mx-auto mb-4 opacity-30" />
                            <p>Reports section coming soon</p>
                        </div>
                    )}
                </div>
            </div>

            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
                        <h2 className="text-2xl font-bold text-slate-900 mb-6">Add New Holiday</h2>

                        <form onSubmit={handleAddHoliday} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Holiday Name
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g., Diwali"
                                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Date</label>
                                <input
                                    type="date"
                                    value={formData.date}
                                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">Type</label>
                                <select
                                    value={formData.type}
                                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                                >
                                    <option value="public">Public</option>
                                    <option value="company">Company</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Description
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Optional description"
                                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                                    rows={3}
                                />
                            </div>

                            <div className="flex gap-3 mt-6">
                                <button
                                    type="submit"
                                    className="flex-1 bg-brand-primary hover:bg-brand-primary/90 text-white font-medium py-2 rounded-full transition"
                                >
                                    Add Holiday
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 bg-slate-200 hover:bg-slate-300 text-brand-secondary font-medium py-2 rounded-full transition"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Create Employee Modal */}
            {showCreateEmployee && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xl font-bold text-slate-900">Create Employee Account</h2>
                            <button
                                onClick={() => { setShowCreateEmployee(false); setCreateResult(null); setCreateError(''); }}
                                className="p-1 hover:bg-slate-100 rounded"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {createResult ? (
                            <div className="space-y-4">
                                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                    <p className="text-green-700 font-medium mb-2">Employee created successfully!</p>
                                    <div className="space-y-1 text-sm">
                                        <p><span className="text-slate-500">Name:</span> <strong>{createResult.name}</strong></p>
                                        <p><span className="text-slate-500">Email:</span> <strong>{createResult.email}</strong></p>
                                        <p><span className="text-slate-500">Password:</span>{' '}
                                            <code className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded text-sm font-mono">
                                                {createResult.password}
                                            </code>
                                        </p>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-3">
                                        The employee will be required to change this password on their first login.
                                    </p>
                                </div>
                                <button
                                    onClick={() => { setShowCreateEmployee(false); setCreateResult(null); }}
                                    className="w-full bg-amber-600 text-white py-2 rounded-lg hover:bg-amber-700 transition font-medium"
                                >
                                    Done
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleCreateEmployee} className="space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
                                        <input
                                            value={empForm.name}
                                            onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                            required
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                                        <input
                                            type="email"
                                            value={empForm.email}
                                            onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth *</label>
                                        <input
                                            type="date"
                                            value={empForm.dateOfBirth}
                                            onChange={(e) => setEmpForm({ ...empForm, dateOfBirth: e.target.value })}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                                        <input
                                            value={empForm.phone}
                                            onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
                                        <input
                                            value={empForm.department}
                                            onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Designation</label>
                                        <input
                                            value={empForm.designation}
                                            onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                                        <select
                                            value={empForm.role}
                                            onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                        >
                                            <option value="employee">Employee</option>
                                            <option value="admin">Admin</option>
                                        </select>
                                    </div>
                                </div>

                                {createError && (
                                    <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg">{createError}</div>
                                )}

                                <p className="text-xs text-slate-500">
                                    Password will be auto-generated as <strong>Name@DDMMYYYY</strong> (using DOB). The employee must change it on first login.
                                </p>

                                <button
                                    type="submit"
                                    disabled={createLoading}
                                    className="w-full bg-brand-primary text-white py-2 rounded-full hover:bg-brand-primary/90 transition font-medium disabled:opacity-50"
                                >
                                    {createLoading ? 'Creating...' : 'Create Employee'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
