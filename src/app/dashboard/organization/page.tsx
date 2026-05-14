'use client';

import { useState, useEffect, useCallback } from 'react';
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
    Download,
    Search,
    ChevronLeft,
    ChevronRight,
    Clock,
    CheckCircle2,
    XCircle,
    FileX,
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
        joinDate: '',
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

    // ── Dashboard metrics state ──
    const [metrics, setMetrics] = useState({ totalEmployees: 0, presentToday: 0, onLeave: 0 });
    const [metricsLoading, setMetricsLoading] = useState(false);

    const fetchMetrics = async () => {
        setMetricsLoading(true);
        try {
            const [teamRes, dashRes] = await Promise.all([
                fetch('/api/team'),
                fetch('/api/dashboard'),
            ]);
            const teamData = teamRes.ok ? await teamRes.json() : { team: [] };
            const dashData = dashRes.ok ? await dashRes.json() : { onLeave: [], workingRemotely: [] };

            const allTeam: any[] = teamData.team || [];
            const activeTeam = allTeam.filter((m: any) => !m.isExited);
            const presentToday = allTeam.filter((m: any) =>
                m.todayStatus === 'in' || m.todayStatus === 'out'
            ).length;

            setMetrics({
                totalEmployees: activeTeam.length,
                presentToday,
                onLeave: (dashData.onLeave || []).length,
            });
        } catch (e) { console.error(e); }
        finally { setMetricsLoading(false); }
    };

    useEffect(() => {
        if (isAdmin) fetchMetrics();
    }, [isAdmin]);

    // ── Reports state ──
    const todayStr = new Date().toISOString().slice(0, 10);
    const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
    const [reportTab,    setReportTab]    = useState<'attendance'|'tasks'>('attendance');
    const [rStartDate,   setRStartDate]   = useState(firstOfMonth);
    const [rEndDate,     setREndDate]     = useState(todayStr);
    const [rSearch,      setRSearch]      = useState('');
    const [reportRows,   setReportRows]   = useState<any[]>([]);
    const [rLoading,     setRLoading]     = useState(false);
    const [rPage,        setRPage]        = useState(1);
    const PAGE_SIZE = 15;

    const fetchReport = useCallback(async () => {
        setRLoading(true);
        try {
            const params = new URLSearchParams({
                startDate: rStartDate,
                endDate:   rEndDate,
                search:    rSearch,
            });
            const res = await fetch(`/api/admin/attendance-report?${params}`);
            if (res.ok) {
                const data = await res.json();
                setReportRows(data.rows || []);
                setRPage(1);
            }
        } catch (e) { console.error(e); }
        finally { setRLoading(false); }
    }, [rStartDate, rEndDate, rSearch]);

    const downloadCSV = () => {
        if (!reportRows.length) return;
        const headers = ['Employee Name','Employee ID','Email','Department','Date','Day','Status','Clock In','Clock Out','Total Hours'];
        const rows = reportRows.map(r => [
            r.employeeName, r.employeeId, r.email, r.department,
            r.date, r.dayOfWeek, r.status, r.clockIn, r.clockOut, r.totalHours,
        ]);
        const csv = [headers, ...rows].map(r => r.map((c: any) => `"${c ?? ''}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `attendance_${rStartDate}_to_${rEndDate}.csv`;
        a.click(); URL.revokeObjectURL(url);
    };

    useEffect(() => {
        if (activeTab === 'reports' && isAdmin) fetchReport();
    }, [activeTab, isAdmin, fetchReport]);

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
                setEmpForm({ name: '', email: '', dateOfBirth: '', joinDate: '', department: '', designation: '', phone: '', role: 'employee' });
                fetchMetrics();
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
                                    <p className="text-3xl font-bold text-slate-900">
                                        {metricsLoading ? '…' : metrics.totalEmployees}
                                    </p>
                                </div>
                                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
                                    <Building2 size={24} className="text-green-600 mb-2" />
                                    <p className="text-slate-600 text-sm mb-1">Present Today</p>
                                    <p className="text-3xl font-bold text-slate-900">
                                        {metricsLoading ? '…' : metrics.presentToday}
                                    </p>
                                </div>
                                <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-6">
                                    <Calendar size={24} className="text-orange-600 mb-2" />
                                    <p className="text-slate-600 text-sm mb-1">On Leave</p>
                                    <p className="text-3xl font-bold text-slate-900">
                                        {metricsLoading ? '…' : metrics.onLeave}
                                    </p>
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
                        <div className="space-y-4">
                            {/* Sub-tab nav */}
                            <div className="flex gap-2 border-b border-slate-100 pb-3">
                                {(['attendance', 'tasks'] as const).map(t => (
                                    <button key={t}
                                        onClick={() => setReportTab(t)}
                                        className={`px-5 py-2 rounded-full text-sm font-medium transition ${
                                            reportTab === t
                                                ? 'bg-amber-500 text-white shadow-sm'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}>
                                        {t === 'attendance' ? 'Attendance Report' : 'Tasks'}{t === 'tasks' && <span className="ml-1.5 text-[10px] bg-slate-300 text-white px-1.5 py-0.5 rounded">Soon</span>}
                                    </button>
                                ))}
                            </div>

                            {reportTab === 'tasks' && (
                                <div className="text-center py-16 text-slate-400">
                                    <ClipboardList size={44} className="mx-auto mb-3 opacity-30" />
                                    <p className="font-semibold text-slate-500">Tasks Report</p>
                                    <p className="text-sm mt-1">Coming Soon</p>
                                </div>
                            )}

                            {reportTab === 'attendance' && (
                                <div className="space-y-4">
                                    {/* Controls */}
                                    <div className="flex flex-wrap items-end gap-3 bg-slate-50 rounded-xl p-4">
                                        <div>
                                            <label className="block text-xs font-medium text-slate-600 mb-1">From</label>
                                            <input type="date" value={rStartDate}
                                                onChange={e => setRStartDate(e.target.value)}
                                                className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-slate-600 mb-1">To</label>
                                            <input type="date" value={rEndDate}
                                                onChange={e => setREndDate(e.target.value)}
                                                className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500" />
                                        </div>
                                        <div className="flex-1 min-w-[180px]">
                                            <label className="block text-xs font-medium text-slate-600 mb-1">Search Employee</label>
                                            <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 bg-white focus-within:ring-2 focus-within:ring-amber-500">
                                                <Search size={14} className="text-slate-400 shrink-0" />
                                                <input type="text" placeholder="Name or email…" value={rSearch}
                                                    onChange={e => setRSearch(e.target.value)}
                                                    onKeyDown={e => e.key === 'Enter' && fetchReport()}
                                                    className="bg-transparent outline-none text-sm w-full" />
                                            </div>
                                        </div>
                                        <button onClick={fetchReport}
                                            className="bg-amber-500 hover:bg-amber-600 text-white px-5 py-2 rounded-lg text-sm font-medium transition">
                                            Apply
                                        </button>
                                        <button onClick={downloadCSV} disabled={!reportRows.length}
                                            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition disabled:opacity-40">
                                            <Download size={15} /> Download CSV
                                        </button>
                                    </div>

                                    {/* Summary strip */}
                                    {!rLoading && reportRows.length > 0 && (
                                        <div className="flex flex-wrap gap-3 text-xs">
                                            {[{ label: 'Total Records', val: reportRows.length, color: 'bg-slate-100 text-slate-700' },
                                              { label: 'Present', val: reportRows.filter(r => r.status === 'Present').length, color: 'bg-teal-50 text-teal-700' },
                                              { label: 'Absent',  val: reportRows.filter(r => r.status === 'Absent').length,  color: 'bg-red-50 text-red-700' },
                                              { label: 'On Leave', val: reportRows.filter(r => r.status === 'On Leave').length, color: 'bg-blue-50 text-blue-700' },
                                            ].map(s => (
                                                <div key={s.label} className={`px-3 py-1.5 rounded-lg font-medium ${s.color}`}>
                                                    {s.label}: <strong>{s.val}</strong>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Table */}
                                    {rLoading ? (
                                        <div className="text-center py-12 text-slate-400">Loading report…</div>
                                    ) : reportRows.length === 0 ? (
                                        <div className="text-center py-12 text-slate-400">
                                            <FileX size={36} className="mx-auto mb-2 opacity-30" />
                                            <p>No data for the selected range</p>
                                        </div>
                                    ) : (() => {
                                        const totalPages = Math.ceil(reportRows.length / PAGE_SIZE);
                                        const paged = reportRows.slice((rPage - 1) * PAGE_SIZE, rPage * PAGE_SIZE);
                                        return (
                                            <div>
                                                <div className="overflow-x-auto rounded-xl border border-slate-100">
                                                    <table className="w-full text-xs min-w-[700px]">
                                                        <thead>
                                                            <tr className="bg-slate-50 border-b border-slate-100">
                                                                {['Employee','Emp ID','Department','Date','Day','Status','Clock In','Clock Out','Hours'].map(h => (
                                                                    <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {paged.map((row, i) => {
                                                                const badge = row.status === 'Present'
                                                                    ? <span className="flex items-center gap-1 text-teal-700"><CheckCircle2 size={12}/> Present</span>
                                                                    : row.status === 'On Leave'
                                                                    ? <span className="flex items-center gap-1 text-blue-700"><Clock size={12}/> On Leave</span>
                                                                    : <span className="flex items-center gap-1 text-red-500"><XCircle size={12}/> Absent</span>;
                                                                return (
                                                                    <tr key={i} className={`border-b border-slate-50 ${i % 2 === 0 ? '' : 'bg-slate-50/50'} hover:bg-amber-50/30 transition`}>
                                                                        <td className="px-4 py-2.5 font-medium text-slate-800 whitespace-nowrap">{row.employeeName}</td>
                                                                        <td className="px-4 py-2.5 text-slate-500">{row.employeeId}</td>
                                                                        <td className="px-4 py-2.5 text-slate-500">{row.department || '—'}</td>
                                                                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{row.date}</td>
                                                                        <td className="px-4 py-2.5 text-slate-400">{row.dayOfWeek}</td>
                                                                        <td className="px-4 py-2.5 font-medium">{badge}</td>
                                                                        <td className="px-4 py-2.5 text-slate-600">{row.clockIn || '—'}</td>
                                                                        <td className="px-4 py-2.5 text-slate-600">{row.clockOut || '—'}</td>
                                                                        <td className="px-4 py-2.5 text-slate-600">{row.totalHours || '—'}</td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>

                                                {/* Pagination */}
                                                <div className="flex items-center justify-between mt-4 text-sm">
                                                    <span className="text-slate-500 text-xs">
                                                        Showing {(rPage - 1) * PAGE_SIZE + 1}–{Math.min(rPage * PAGE_SIZE, reportRows.length)} of {reportRows.length} rows
                                                    </span>
                                                    <div className="flex items-center gap-2">
                                                        <button onClick={() => setRPage(p => Math.max(1, p - 1))} disabled={rPage === 1}
                                                            className="p-1.5 hover:bg-slate-100 rounded-lg transition disabled:opacity-30">
                                                            <ChevronLeft size={16} />
                                                        </button>
                                                        <span className="text-slate-700 font-medium px-2">{rPage} / {totalPages}</span>
                                                        <button onClick={() => setRPage(p => Math.min(totalPages, p + 1))} disabled={rPage === totalPages}
                                                            className="p-1.5 hover:bg-slate-100 rounded-lg transition disabled:opacity-30">
                                                            <ChevronRight size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            )}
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
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Date of Joining</label>
                                        <input
                                            type="date"
                                            value={empForm.joinDate}
                                            onChange={(e) => setEmpForm({ ...empForm, joinDate: e.target.value })}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                        />
                                        <p className="text-[10px] text-slate-400 mt-0.5">Defaults to today if left blank</p>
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
