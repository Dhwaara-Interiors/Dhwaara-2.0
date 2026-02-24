'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
    Clock,
    Play,
    Square,
    Calendar,
    TrendingUp,
    ChevronLeft,
    ChevronRight,
    Plus,
    FileText,
    X,
} from 'lucide-react';

interface AttendanceSession {
    clockInTime: string;
    clockOutTime?: string;
    hours: number;
}

interface AttendanceLog {
    _id: string;
    sessions: AttendanceSession[];
    totalHours: number;
    status: string;
    date: string;
}

interface AttendanceStats {
    totalDays: number;
    presentDays: number;
    totalHours: number;
    avgHoursPerDay: number;
    onTimePercentage: number;
}

interface LeaveBalance {
    totalLeaves: number;
    usedLeaves: number;
    carriedForward: number;
    available: number;
}

export default function AttendancePage() {
    const { data: session } = useSession();
    const [activeTab, setActiveTab] = useState<'attendance' | 'calendar' | 'leave'>('attendance');
    const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
    const [stats, setStats] = useState<AttendanceStats | null>(null);
    const [isClockedIn, setIsClockedIn] = useState(false);
    const [sessionsToday, setSessionsToday] = useState(0);
    const [hoursToday, setHoursToday] = useState(0);
    const [loading, setLoading] = useState(true);
    const [clockLoading, setClockLoading] = useState(false);
    const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);

    // Calendar state
    const [calMonth, setCalMonth] = useState(new Date().getMonth());
    const [calYear, setCalYear] = useState(new Date().getFullYear());

    // Leave form
    const [showLeaveForm, setShowLeaveForm] = useState(false);
    const [leaveForm, setLeaveForm] = useState({
        startDate: '',
        endDate: '',
        leaveType: 'casual',
        reason: '',
    });
    const [leaveError, setLeaveError] = useState('');
    const [leaveSuccess, setLeaveSuccess] = useState('');

    const fetchData = async () => {
        try {
            const [logsRes, statsRes, currentRes, balanceRes] = await Promise.all([
                fetch('/api/attendance?limit=60'),
                fetch('/api/attendance/stats?period=month'),
                fetch('/api/attendance/current'),
                fetch('/api/leaves/balance'),
            ]);

            if (logsRes.ok) {
                const data = await logsRes.json();
                setAttendanceLogs(data.records);
            }
            if (statsRes.ok) {
                const data = await statsRes.json();
                setStats(data);
            }
            if (currentRes.ok) {
                const data = await currentRes.json();
                setIsClockedIn(data.isClockedIn);
                setSessionsToday(data.sessionsCount);
                setHoursToday(data.totalHours);
            }
            if (balanceRes.ok) {
                const data = await balanceRes.json();
                setLeaveBalance(data);
            }
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleClockAction = async () => {
        setClockLoading(true);
        try {
            const action = isClockedIn ? 'clock-out' : 'clock-in';
            let location: any = {};
            try {
                const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
                    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
                );
                location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
            } catch { }

            const res = await fetch('/api/attendance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, ...location }),
            });

            if (res.ok) {
                fetchData();
            } else {
                const err = await res.json();
                alert(err.error);
            }
        } catch {
            alert('Failed to process clock action');
        } finally {
            setClockLoading(false);
        }
    };

    const handleLeaveSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLeaveError('');
        setLeaveSuccess('');

        try {
            const res = await fetch('/api/leaves', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(leaveForm),
            });
            const data = await res.json();
            if (res.ok) {
                setLeaveSuccess('Leave request submitted successfully!');
                setLeaveForm({ startDate: '', endDate: '', leaveType: 'casual', reason: '' });
                setShowLeaveForm(false);
                fetchData();
            } else {
                setLeaveError(data.error);
            }
        } catch {
            setLeaveError('Failed to submit leave request');
        }
    };

    const formatTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        });
    };

    const formatHours = (hours: number) => {
        const h = Math.floor(hours);
        const m = Math.round((hours - h) * 60);
        return `${h}h ${m}m`;
    };

    // Calendar helpers
    const getDaysInMonth = (month: number, year: number) => new Date(year, month + 1, 0).getDate();
    const getFirstDayOfMonth = (month: number, year: number) => new Date(year, month, 1).getDay();

    const getAttendanceForDate = (day: number) => {
        const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return attendanceLogs.find((log) => {
            const logDate = new Date(log.date).toISOString().slice(0, 10);
            return logDate === dateStr;
        });
    };

    const calStatusColor = (att: AttendanceLog | undefined) => {
        if (!att) return '';
        if (att.status === 'on-leave') return 'bg-red-100 text-red-700';
        if (att.sessions && att.sessions.length > 0) return 'bg-green-100 text-green-700';
        return 'bg-yellow-100 text-yellow-700';
    };

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
    ];

    if (loading) {
        return <div className="p-6 text-center text-slate-600">Loading...</div>;
    }

    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold text-slate-900 mb-6">Me</h1>

            {/* Tabs */}
            <div className="flex gap-2 mb-6">
                {[
                    { key: 'attendance', label: 'Attendance', icon: Clock },
                    { key: 'calendar', label: 'Calendar', icon: Calendar },
                    { key: 'leave', label: 'Leave', icon: FileText },
                ].map((tab) => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key as any)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${activeTab === tab.key
                                ? 'bg-amber-600 text-white'
                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                            }`}
                    >
                        <tab.icon size={16} />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* ========== ATTENDANCE TAB ========== */}
            {activeTab === 'attendance' && (
                <>
                    {/* Stats & Clock Action */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                        <div className="bg-white rounded-xl shadow p-4">
                            <p className="text-xs text-slate-500 mb-1">Today&apos;s Sessions</p>
                            <p className="text-2xl font-bold text-slate-900">{sessionsToday}</p>
                            <p className="text-xs text-slate-400">{formatHours(hoursToday)} total</p>
                        </div>
                        <div className="bg-white rounded-xl shadow p-4">
                            <p className="text-xs text-slate-500 mb-1">This Month</p>
                            <p className="text-2xl font-bold text-slate-900">{stats?.presentDays || 0} days</p>
                            <p className="text-xs text-slate-400">of {stats?.totalDays || 0} recorded</p>
                        </div>
                        <div className="bg-white rounded-xl shadow p-4">
                            <p className="text-xs text-slate-500 mb-1">Avg Hours/Day</p>
                            <p className="text-2xl font-bold text-slate-900">{stats?.avgHoursPerDay || 0}</p>
                            <p className="text-xs text-slate-400">{formatHours(stats?.totalHours || 0)} total</p>
                        </div>
                        <div className="bg-white rounded-xl shadow p-4 flex items-center justify-center">
                            <button
                                onClick={handleClockAction}
                                disabled={clockLoading}
                                className={`flex items-center gap-3 px-6 py-3 rounded-xl font-medium transition text-sm ${isClockedIn
                                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                                    } disabled:opacity-50`}
                            >
                                {isClockedIn ? <Square size={18} /> : <Play size={18} />}
                                {clockLoading ? 'Processing...' : isClockedIn ? 'Clock Out' : 'Clock In'}
                            </button>
                        </div>
                    </div>

                    {/* Attendance Logs */}
                    <div className="bg-white rounded-xl shadow p-6">
                        <h2 className="text-lg font-semibold text-slate-900 mb-4">Recent Attendance</h2>
                        <div className="space-y-3">
                            {attendanceLogs.slice(0, 15).map((log) => (
                                <div key={log._id} className="border border-slate-100 rounded-lg p-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-sm font-medium text-slate-900">
                                            {new Date(log.date).toLocaleDateString('en-US', {
                                                weekday: 'short',
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </p>
                                        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                                            {formatHours(log.totalHours)}
                                        </span>
                                    </div>
                                    {log.sessions && log.sessions.length > 0 ? (
                                        <div className="space-y-1">
                                            {log.sessions.map((s, i) => (
                                                <div key={i} className="flex items-center gap-2 text-xs text-slate-500">
                                                    <span className="w-14">Session {i + 1}:</span>
                                                    <span className="text-green-600">{formatTime(s.clockInTime)}</span>
                                                    <span>→</span>
                                                    <span className="text-red-600">
                                                        {s.clockOutTime ? formatTime(s.clockOutTime) : 'Active'}
                                                    </span>
                                                    {s.hours > 0 && (
                                                        <span className="text-slate-400">({formatHours(s.hours)})</span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-400">No sessions recorded</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}

            {/* ========== CALENDAR TAB ========== */}
            {activeTab === 'calendar' && (
                <div className="bg-white rounded-xl shadow p-6">
                    <div className="flex items-center justify-between mb-6">
                        <button
                            onClick={() => {
                                if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); }
                                else setCalMonth(calMonth - 1);
                            }}
                            className="p-2 hover:bg-slate-100 rounded-lg"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <h2 className="text-lg font-semibold text-slate-900">
                            {monthNames[calMonth]} {calYear}
                        </h2>
                        <button
                            onClick={() => {
                                if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); }
                                else setCalMonth(calMonth + 1);
                            }}
                            className="p-2 hover:bg-slate-100 rounded-lg"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>

                    {/* Legend */}
                    <div className="flex gap-4 mb-4 text-xs">
                        <div className="flex items-center gap-1.5">
                            <div className="w-3 h-3 rounded bg-green-400" />
                            <span className="text-slate-600">Present</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="w-3 h-3 rounded bg-red-400" />
                            <span className="text-slate-600">Leave</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="w-3 h-3 rounded bg-yellow-400" />
                            <span className="text-slate-600">Half day</span>
                        </div>
                    </div>

                    {/* Calendar grid */}
                    <div className="grid grid-cols-7 gap-1">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                            <div key={d} className="text-center text-xs font-medium text-slate-400 py-2">
                                {d}
                            </div>
                        ))}
                        {Array.from({ length: getFirstDayOfMonth(calMonth, calYear) }).map((_, i) => (
                            <div key={`e-${i}`} />
                        ))}
                        {Array.from({ length: getDaysInMonth(calMonth, calYear) }).map((_, i) => {
                            const day = i + 1;
                            const att = getAttendanceForDate(day);
                            const isToday =
                                day === new Date().getDate() &&
                                calMonth === new Date().getMonth() &&
                                calYear === new Date().getFullYear();

                            return (
                                <div
                                    key={day}
                                    className={`text-center py-2 rounded-lg text-sm transition cursor-default ${calStatusColor(att)
                                        } ${isToday ? 'ring-2 ring-amber-500 font-bold' : ''} ${!att ? 'text-slate-400' : ''
                                        }`}
                                    title={
                                        att
                                            ? `${att.status} — ${formatHours(att.totalHours)}`
                                            : ''
                                    }
                                >
                                    {day}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ========== LEAVE TAB ========== */}
            {activeTab === 'leave' && (
                <>
                    {/* Leave Balance */}
                    {leaveBalance && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                            <div className="bg-white rounded-xl shadow p-4">
                                <p className="text-xs text-slate-500 mb-1">Total Leaves</p>
                                <p className="text-2xl font-bold text-amber-600">{leaveBalance.totalLeaves}</p>
                            </div>
                            <div className="bg-white rounded-xl shadow p-4">
                                <p className="text-xs text-slate-500 mb-1">Used</p>
                                <p className="text-2xl font-bold text-red-600">{leaveBalance.usedLeaves}</p>
                            </div>
                            <div className="bg-white rounded-xl shadow p-4">
                                <p className="text-xs text-slate-500 mb-1">Carried Forward</p>
                                <p className="text-2xl font-bold text-blue-600">{leaveBalance.carriedForward}</p>
                            </div>
                            <div className="bg-white rounded-xl shadow p-4">
                                <p className="text-xs text-slate-500 mb-1">Available</p>
                                <p className="text-2xl font-bold text-green-600">{leaveBalance.available}</p>
                            </div>
                        </div>
                    )}

                    <div className="bg-white rounded-xl shadow p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-slate-900">Leave Requests</h2>
                            <button
                                onClick={() => setShowLeaveForm(!showLeaveForm)}
                                className="flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700 transition text-sm"
                            >
                                <Plus size={16} />
                                Apply Leave
                            </button>
                        </div>

                        {leaveSuccess && (
                            <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">
                                {leaveSuccess}
                            </div>
                        )}

                        {/* Leave Form */}
                        {showLeaveForm && (
                            <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="text-sm font-semibold text-slate-700">New Leave Request</h3>
                                    <button onClick={() => setShowLeaveForm(false)} className="p-0.5 hover:bg-slate-200 rounded">
                                        <X size={16} />
                                    </button>
                                </div>
                                <form onSubmit={handleLeaveSubmit} className="space-y-3">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <div>
                                            <label className="block text-xs font-medium text-slate-600 mb-1">From</label>
                                            <input
                                                type="date"
                                                value={leaveForm.startDate}
                                                onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-slate-600 mb-1">To</label>
                                            <input
                                                type="date"
                                                value={leaveForm.endDate}
                                                onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
                                            <select
                                                value={leaveForm.leaveType}
                                                onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
                                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                            >
                                                <option value="casual">Casual</option>
                                                <option value="sick">Sick</option>
                                                <option value="personal">Personal</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 mb-1">Reason</label>
                                        <textarea
                                            value={leaveForm.reason}
                                            onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                                            rows={2}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                            required
                                        />
                                    </div>
                                    {leaveError && (
                                        <div className="text-sm text-red-600 bg-red-50 p-2 rounded">{leaveError}</div>
                                    )}
                                    <button
                                        type="submit"
                                        className="bg-amber-600 text-white px-6 py-2 rounded-lg hover:bg-amber-700 transition text-sm font-medium"
                                    >
                                        Submit Request
                                    </button>
                                </form>
                            </div>
                        )}

                        <p className="text-sm text-slate-500">
                            Your leave requests will appear in the admin&apos;s inbox for approval.
                            View your request history in the Inbox section.
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}
