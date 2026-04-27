'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
    Mail, Phone, MapPin, Briefcase, Hash, Building2,
    Download, ChevronLeft, User, Clock, CheckCircle2, AlertCircle, Minus, UserX,
} from 'lucide-react';

/* ─── Types ─────────────────────────────────────────────────── */
interface EmployeeProfile {
    _id: string; name: string; email: string; employeeId: string;
    department: string; designation: string; role: string;
    phone: string; joinDate?: string; dateOfBirth?: string;
    profilePicture: string; location: string; businessUnit: string;
    about: string; jobLove: string; hobbies: string; todayStatus: string;
    isExited: boolean; exitDate?: string;
}
interface AttendanceRecord {
    _id: string; date: string; totalHours: number; status: string;
    sessions: { clockInTime: string; clockOutTime?: string; hours: number }[];
}

/* ─── Helpers ────────────────────────────────────────────────── */
function formatHours(h: number) {
    const hrs = Math.floor(h), mins = Math.round((h - hrs) * 60);
    return `${hrs}h ${mins}m`;
}
function fmtDate(d?: string) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtTime(d: string) {
    return new Date(d).toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
    });
}

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
    'in':      { label: 'In',         color: 'bg-green-500',  bg: 'bg-green-100 text-green-700' },
    'out':     { label: 'Out',        color: 'bg-slate-400',  bg: 'bg-slate-100 text-slate-600' },
    'leave':   { label: 'On Leave',   color: 'bg-blue-400',   bg: 'bg-blue-100 text-blue-700' },
    'not-in':  { label: 'Not In Yet', color: 'bg-amber-400',  bg: 'bg-amber-100 text-amber-700' },
    'exited':  { label: 'Exited',     color: 'bg-red-400',    bg: 'bg-red-100 text-red-700' },
};

/* ─── Timeline events ────────────────────────────────────────── */
function buildTimeline(joinDate?: string, name?: string) {
    if (!joinDate) return [];
    const join = new Date(joinDate);
    const events: { date: Date; type: string; label: string; badge?: string }[] = [
        { date: join, type: 'join', label: `Joined Dhwaara Interiors` },
    ];
    const now = new Date();
    for (let y = 1; y <= 10; y++) {
        const ann = new Date(join);
        ann.setFullYear(join.getFullYear() + y);
        if (ann <= now) {
            events.push({ date: ann, type: 'anniversary', label: 'Work Anniversary', badge: `${y}${y===1?'st':y===2?'nd':y===3?'rd':'th'} Work Anniversary` });
        }
    }
    return events.sort((a, b) => b.date.getTime() - a.date.getTime());
}

const typeConfig: Record<string, { bg: string; icon: string }> = {
    'join':        { bg: 'bg-teal-400',   icon: '🌊' },
    'anniversary': { bg: 'bg-amber-400',  icon: '🏆' },
};

/* ─── CSV Download ───────────────────────────────────────────── */
function downloadCSV(records: AttendanceRecord[], name: string) {
    const headers = ['Date', 'Status', 'Total Hours', 'Sessions'];
    const rows = records.map(r => [
        new Date(r.date).toLocaleDateString('en-IN'),
        r.status,
        formatHours(r.totalHours),
        r.sessions.length,
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `attendance_${name.replace(/\s+/g,'_')}.csv`; a.click();
    URL.revokeObjectURL(url);
}

/* ─── Main Component ─────────────────────────────────────────── */
export default function EmployeeProfilePage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const { data: session } = useSession();
    const [profile, setProfile] = useState<EmployeeProfile | null>(null);
    const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'summary' | 'timeline' | 'attendance'>('summary');

    const isAdmin = (session?.user as any)?.role === 'admin';
    const currentUserId = (session?.user as any)?.id;
    const [exitLoading, setExitLoading] = useState(false);

    const markAsExit = async () => {
        if (!profile) return;
        // Prevent admin from marking themselves as exited
        if (profile._id === currentUserId) {
            alert('You cannot mark your own account as exited.');
            return;
        }
        if (!confirm(`Mark ${profile.name} as Exited? This cannot be undone.`)) return;
        setExitLoading(true);
        try {
            const res = await fetch(`/api/team/${params.id}`, { method: 'PATCH' });
            if (res.ok) {
                setProfile(prev => prev ? { ...prev, isExited: true, todayStatus: 'exited' } : prev);
            }
        } catch (e) { console.error(e); }
        finally { setExitLoading(false); }
    };

    useEffect(() => {
        async function load() {
            try {
                const res = await fetch(`/api/team/${params.id}`);
                if (res.ok) {
                    const data = await res.json();
                    setProfile(data.user);
                    setAttendance(data.attendanceHistory || []);
                }
            } catch (e) { console.error(e); }
            finally { setLoading(false); }
        }
        load();
    }, [params.id]);

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="text-slate-500">Loading profile…</div>
        </div>
    );
    if (!profile) return <div className="p-8 text-slate-500">Employee not found.</div>;

    const status = statusConfig[profile.todayStatus] || statusConfig['not-in'];
    const timeline = buildTimeline(profile.joinDate, profile.name);

    /* Year groups for timeline */
    const yearGroups: Record<number, typeof timeline> = {};
    timeline.forEach(ev => {
        const y = ev.date.getFullYear();
        if (!yearGroups[y]) yearGroups[y] = [];
        yearGroups[y].push(ev);
    });
    const years = Object.keys(yearGroups).map(Number).sort((a,b) => b - a);

    return (
        <div className="min-h-screen bg-slate-50">
            {/* ── Back nav */}
            <div className="px-6 pt-4">
                <button onClick={() => router.back()}
                    className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition">
                    <ChevronLeft size={16} /> Back to My Team
                </button>
            </div>

            {/* ── Hero banner */}
            <div className="relative mx-6 mt-3 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 min-h-[130px]">
                {/* Decorative blobs */}
                <div className="absolute top-0 right-0 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl" />
                <div className="absolute bottom-0 left-20 w-40 h-40 rounded-full bg-teal-500/10 blur-2xl" />

                <div className="relative z-10 flex items-end gap-6 px-8 pb-6 pt-8">
                    {/* Profile pic */}
                    <div className="w-20 h-20 rounded-full border-4 border-white/30 flex-shrink-0 overflow-hidden bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
                        {profile.profilePicture
                            ? <img src={profile.profilePicture} alt={profile.name} className="w-full h-full object-cover" />
                            : <span className="text-white text-3xl font-bold">{profile.name.charAt(0).toUpperCase()}</span>}
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white leading-tight">{profile.name}</h1>
                        <p className="text-slate-300 text-sm mt-0.5 flex items-center gap-1.5">
                            <Briefcase size={13} className="opacity-70" />{profile.designation || 'Employee'}
                        </p>
                    </div>
                </div>
            </div>

            {/* ── Info bar */}
            <div className="mx-6 mt-0 bg-white border border-slate-100 rounded-b-xl px-8 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 shadow-sm">
                <a href={`mailto:${profile.email}`} className="flex items-center gap-1.5 hover:text-amber-600 transition">
                    <Mail size={14} className="text-slate-400" />{profile.email}
                </a>
                {profile.phone && (
                    <span className="flex items-center gap-1.5"><Phone size={14} className="text-slate-400" />{profile.phone}</span>
                )}
                {profile.location && (
                    <span className="flex items-center gap-1.5"><MapPin size={14} className="text-slate-400" />{profile.location}</span>
                )}
                <span className="flex items-center gap-1.5"><Hash size={14} className="text-slate-400" />{profile.employeeId}</span>
                <span className={`px-3 py-0.5 rounded-full text-xs font-medium ${status.bg}`}>{status.label}</span>
                {/* Mark as Exit button — admin only, only if not already exited, and not their own account */}
                {isAdmin && !profile.isExited && profile._id !== currentUserId && (
                    <button
                        onClick={markAsExit}
                        disabled={exitLoading}
                        className="ml-auto flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-4 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                    >
                        <UserX size={14} />
                        {exitLoading ? 'Processing…' : 'Mark as Exit'}
                    </button>
                )}
                {profile.isExited && (
                    <span className="ml-auto text-xs text-red-500 font-medium">
                        Exited {profile.exitDate ? `on ${fmtDate(profile.exitDate)}` : ''}
                    </span>
                )}
            </div>

            {/* ── Exited Banner */}
            {profile.isExited && (
                <div className="mx-6 mt-3 flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-5 py-3">
                    <UserX size={18} className="text-red-500 shrink-0" />
                    <p className="text-sm text-red-700">
                        <strong>{profile.name}</strong> has been marked as <strong>Exited</strong>
                        {profile.exitDate ? ` on ${fmtDate(profile.exitDate)}` : ''}.
                        Their data is retained for records but they no longer appear in the team directory for other employees.
                    </p>
                </div>
            )}

            {/* ── Meta row */}
            <div className="mx-6 mt-3 grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                    { label: 'Business Unit', value: profile.businessUnit || '—' },
                    { label: 'Department',    value: profile.department || '—' },
                    { label: 'Join Date',     value: fmtDate(profile.joinDate) },
                ].map(c => (
                    <div key={c.label} className="bg-white rounded-xl border border-slate-100 px-4 py-3 shadow-sm">
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{c.label}</p>
                        <p className="text-sm font-semibold text-slate-800">{c.value}</p>
                    </div>
                ))}
            </div>

            {/* ── Tabs */}
            <div className="mx-6 mt-4 border-b border-slate-200">
                <div className="flex gap-0">
                    {([
                        { key: 'summary',    label: 'Summary' },
                        { key: 'timeline',   label: 'Timeline' },
                        ...(isAdmin ? [{ key: 'attendance', label: 'Attendance' }] : []),
                    ] as { key: typeof activeTab; label: string }[]).map(t => (
                        <button key={t.key} onClick={() => setActiveTab(t.key)}
                            className={`px-5 py-2.5 text-sm font-medium border-b-2 transition ${activeTab === t.key
                                ? 'border-amber-600 text-amber-700'
                                : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── Tab Content */}
            <div className="mx-6 mt-4 mb-10">

                {/* Summary */}
                {activeTab === 'summary' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* About card */}
                        <div className="md:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-5">
                            <div>
                                <h3 className="text-base font-bold text-slate-900 mb-1">About</h3>
                                <p className="text-sm text-slate-500 italic">
                                    {profile.about || '- No response added yet -'}
                                </p>
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900 mb-1">What I love about my job?</h3>
                                <p className="text-sm text-slate-500 italic">
                                    {profile.jobLove || '- No response added yet -'}
                                </p>
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900 mb-1">My interests and hobbies</h3>
                                <p className="text-sm text-slate-500 italic">
                                    {profile.hobbies || '- No response added yet -'}
                                </p>
                            </div>
                        </div>

                        {/* Info card */}
                        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-3">
                            <h3 className="text-base font-bold text-slate-900 mb-2">Details</h3>
                            {[
                                { label: 'Employee ID', value: profile.employeeId },
                                { label: 'Role',        value: profile.role === 'admin' ? 'Admin' : 'Employee' },
                                { label: 'Department',  value: profile.department || '—' },
                                { label: 'Business Unit', value: profile.businessUnit || '—' },
                                { label: 'Location',    value: profile.location || '—' },
                                { label: 'Date of Birth', value: fmtDate(profile.dateOfBirth) },
                            ].map(r => (
                                <div key={r.label} className="border-b border-slate-50 pb-2 last:border-0">
                                    <p className="text-[10px] text-slate-400 uppercase font-semibold">{r.label}</p>
                                    <p className="text-sm text-slate-800">{r.value}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Timeline */}
                {activeTab === 'timeline' && (
                    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-8 max-w-2xl">
                        <h3 className="text-lg font-bold text-slate-900 mb-6">Timeline</h3>
                        {timeline.length === 0
                            ? <p className="text-slate-400 italic text-sm">No timeline data available.</p>
                            : (
                                <div className="relative">
                                    {years.map(year => (
                                        <div key={year}>
                                            {/* Year badge */}
                                            <div className="mb-4">
                                                <span className="inline-block bg-slate-700 text-white text-xs font-bold px-3 py-1 rounded-full">{year}</span>
                                            </div>
                                            {/* Events for this year */}
                                            {yearGroups[year].map((ev, i) => {
                                                const cfg = typeConfig[ev.type] || typeConfig['join'];
                                                return (
                                                    <div key={i} className="flex gap-4 mb-6 ml-2">
                                                        {/* Timeline line + dot */}
                                                        <div className="flex flex-col items-center">
                                                            <div className={`w-10 h-10 rounded-full ${cfg.bg} flex items-center justify-center text-lg flex-shrink-0`}>
                                                                {cfg.icon}
                                                            </div>
                                                            <div className="w-px flex-1 bg-slate-200 mt-1" />
                                                        </div>
                                                        {/* Content */}
                                                        <div className="pt-1 pb-4">
                                                            <p className="text-sm font-semibold text-slate-900">{ev.label}</p>
                                                            <p className="text-xs text-slate-400 mb-2">
                                                                {ev.date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                            </p>
                                                            {ev.badge && (
                                                                <span className="inline-block border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-600 bg-slate-50">
                                                                    {ev.badge}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ))}
                                </div>
                            )}
                    </div>
                )}

                {/* Attendance (admin only) */}
                {activeTab === 'attendance' && isAdmin && (
                    <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                            <h3 className="text-base font-bold text-slate-900">
                                Attendance History — {profile.name}
                            </h3>
                            <button
                                onClick={() => downloadCSV(attendance, profile.name)}
                                className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition text-sm font-medium"
                            >
                                <Download size={15} /> Download CSV
                            </button>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-100">
                                        <th className="px-6 py-2.5 text-left font-semibold text-slate-400 uppercase tracking-wide w-28">Date</th>
                                        <th className="px-4 py-2.5 text-left font-semibold text-slate-400 uppercase tracking-wide">Status</th>
                                        <th className="px-4 py-2.5 text-left font-semibold text-slate-400 uppercase tracking-wide">Gross Hours</th>
                                        <th className="px-4 py-2.5 text-left font-semibold text-slate-400 uppercase tracking-wide">First In</th>
                                        <th className="px-4 py-2.5 text-left font-semibold text-slate-400 uppercase tracking-wide">Last Out</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {attendance.length === 0 ? (
                                        <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400 italic">No attendance records found.</td></tr>
                                    ) : attendance.map(rec => {
                                        const firstIn  = rec.sessions?.[0]?.clockInTime;
                                        const allOuts  = rec.sessions?.map(s => s.clockOutTime).filter(Boolean);
                                        const lastOut  = allOuts?.[allOuts.length - 1];
                                        const isFullDay = rec.totalHours >= 8.5;
                                        return (
                                            <tr key={rec._id} className="border-b border-slate-50 hover:bg-slate-50/50 transition">
                                                <td className="px-6 py-2.5 text-slate-600 font-medium">
                                                    {new Date(rec.date).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize
                                                        ${rec.status === 'present' ? 'bg-teal-100 text-teal-700'
                                                        : rec.status === 'on-leave' ? 'bg-blue-100 text-blue-700'
                                                        : 'bg-slate-100 text-slate-500'}`}>
                                                        {rec.status === 'on-leave' ? 'On Leave' : rec.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <div className="flex items-center gap-1.5">
                                                        {rec.totalHours > 0 && (
                                                            isFullDay
                                                                ? <CheckCircle2 size={13} className="text-teal-500" />
                                                                : <AlertCircle  size={13} className="text-amber-400" />
                                                        )}
                                                        <span className="text-slate-700">{rec.totalHours > 0 ? formatHours(rec.totalHours) : '—'}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-2.5 text-slate-600">{firstIn ? fmtTime(firstIn) : '—'}</td>
                                                <td className="px-4 py-2.5 text-slate-600">{lastOut ? fmtTime(lastOut) : '—'}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
