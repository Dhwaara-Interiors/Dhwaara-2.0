'use client';

import { useEffect, useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import {
    Clock,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Plus,
    FileText,
    X,
    MapPin,
    Info,
    Monitor,
    Home as HomeIcon,
    BookOpen,
    CheckCircle2,
    AlertCircle,
    Minus,
    Square,
} from 'lucide-react';

/* ─── Constants ─────────────────────────────────────────────── */
const SHIFT_START_H = 9,  SHIFT_START_M = 30;   // 09:30
const SHIFT_END_H   = 18, SHIFT_END_M   = 30;   // 18:30
const SHIFT_DURATION_H = 9;
const SHIFT_START_MIN = SHIFT_START_H * 60 + SHIFT_START_M; // 570
const SHIFT_END_MIN   = SHIFT_END_H   * 60 + SHIFT_END_M;   // 1110
const SHIFT_TOTAL_MIN = SHIFT_END_MIN - SHIFT_START_MIN;     // 540

interface AttendanceSession {
    _id?: string;
    clockInTime: string;
    clockOutTime?: string;
    hours: number;
    clockInLocation?: { lat: number; lng: number };
    clockOutLocation?: { lat: number; lng: number };
}
interface AttendanceLog {
    _id: string;
    sessions: AttendanceSession[];
    totalHours: number;
    status: string;
    date: string;
}
interface AttendanceStats {
    totalDays: number; presentDays: number; totalHours: number;
    avgHoursPerDay: number; onTimePercentage: number;
}
interface LeaveBalance {
    totalLeaves: number; usedLeaves: number; carriedForward: number; available: number;
}
interface HolidayItem {
    _id: string; name: string; date: string; type: string;
}

/* ─── Helpers ───────────────────────────────────────────────── */
function toIST(d: Date | string): Date {
    const date = typeof d === 'string' ? new Date(d) : d;
    return new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
}
function formatTimeShort(dateStr: string): string {
    return new Date(dateStr).toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
    });
}
function formatHours(hours: number): string {
    const h = Math.floor(hours), m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
}
function lateMinutes(clockInTime: string): number {
    const ci = toIST(clockInTime);
    const shiftStart = new Date(ci);
    shiftStart.setHours(SHIFT_START_H, SHIFT_START_M, 0, 0);
    return Math.floor((ci.getTime() - shiftStart.getTime()) / 60000);
}
function formatLate(minutes: number): string {
    if (minutes <= 0) return 'On time';
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:00 late` : `0:${String(m).padStart(2, '0')}:00 late`;
}
function isSunday(dateStr: string): boolean { return new Date(dateStr).getDay() === 0; }

/* ─── Attendance Timeline (improved) ────────────────────────── */
const RANGE_START_MIN = SHIFT_START_MIN - 60;  // 8:30 AM
const RANGE_END_MIN   = SHIFT_END_MIN   + 90;  // 8:00 PM
const RANGE_WIDTH_MIN = RANGE_END_MIN - RANGE_START_MIN;

function toTimeMins(timeStr: string, useNow?: boolean): number {
    const t = toIST(useNow ? new Date() : timeStr);
    return t.getHours() * 60 + t.getMinutes();
}

function toTimelinePct(mins: number): number {
    return Math.max(0, Math.min(100, ((mins - RANGE_START_MIN) / RANGE_WIDTH_MIN) * 100));
}

const HOUR_LABELS = [9, 12, 15, 18].filter(
    h => h * 60 >= RANGE_START_MIN && h * 60 <= RANGE_END_MIN
);

function AttendanceRuler({ log }: { log: AttendanceLog }) {
    const [tooltip, setTooltip] = useState<{ text: string; cx: number } | null>(null);

    interface Seg { inMins: number; outMins: number; active: boolean; label: string; }
    const segs: Seg[] = log.sessions.map(s => {
        const inMins  = toTimeMins(s.clockInTime);
        const outMins = s.clockOutTime
            ? toTimeMins(s.clockOutTime)
            : Math.min(toTimeMins('', true), RANGE_END_MIN);
        return {
            inMins,
            outMins: Math.max(inMins + 2, outMins),
            active: !s.clockOutTime,
            label: `${formatTimeShort(s.clockInTime)} → ${s.clockOutTime ? formatTimeShort(s.clockOutTime) : 'Active'}`,
        };
    });

    // Hour grid positions
    const hourMins: number[] = [];
    for (let h = Math.ceil(RANGE_START_MIN / 60); h <= Math.floor(RANGE_END_MIN / 60); h++) {
        hourMins.push(h * 60);
    }

    return (
        <div className="w-full" onMouseLeave={() => setTooltip(null)}>
            {/* Timeline bar */}
            <div className="relative h-5 bg-slate-100 rounded overflow-hidden border border-slate-200">
                {/* Dashed hour grid lines */}
                {hourMins.map(hm => (
                    <div key={hm}
                        className="absolute top-0 h-full border-l border-dashed border-slate-300/60"
                        style={{ left: `${toTimelinePct(hm)}%` }}
                    />
                ))}

                {/* Break gaps — lighter overlay between pairs */}
                {segs.length > 1 && segs.slice(0, -1).map((seg, i) => {
                    const next = segs[i + 1];
                    if (seg.active || next.inMins <= seg.outMins) return null;
                    const left  = toTimelinePct(seg.outMins);
                    const right = toTimelinePct(next.inMins);
                    const w = right - left;
                    if (w <= 0) return null;
                    return (
                        <div key={`gap-${i}`}
                            className="absolute top-0 bottom-0 bg-slate-200/70 cursor-default"
                            style={{ left: `${left}%`, width: `${w}%` }}
                            onMouseEnter={e => {
                                const rect = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
                                setTooltip({ text: `Break: ${formatTimeShort(log.sessions[i].clockOutTime!)} → ${formatTimeShort(log.sessions[i + 1].clockInTime)}`, cx: left + w / 2 });
                            }}
                        />
                    );
                })}

                {/* Work segments */}
                {segs.map((seg, i) => {
                    const left = toTimelinePct(seg.inMins);
                    const w    = Math.max(0.5, toTimelinePct(seg.outMins) - left);
                    return (
                        <div key={i}
                            className={`absolute top-0 bottom-0 cursor-default transition-opacity ${
                                seg.active
                                    ? 'bg-teal-400 animate-pulse'
                                    : 'bg-teal-500 hover:bg-teal-600'
                            }`}
                            style={{ left: `${left}%`, width: `${w}%` }}
                            onMouseEnter={() => setTooltip({ text: seg.label, cx: left + w / 2 })}
                        />
                    );
                })}

                {/* Hover tooltip */}
                {tooltip && (
                    <div
                        className="pointer-events-none absolute z-50 bottom-full mb-2 px-2.5 py-1 bg-slate-800 text-white text-[11px] font-medium rounded-lg shadow-xl whitespace-nowrap -translate-x-1/2"
                        style={{ left: `${tooltip.cx}%` }}
                    >
                        {tooltip.text}
                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-[4px] border-x-transparent border-t-[4px] border-t-slate-800" />
                    </div>
                )}
            </div>

            {/* Hour labels below */}
            <div className="relative h-3 mt-0.5">
                {HOUR_LABELS.map(h => {
                    const pos = toTimelinePct(h * 60);
                    const label = h > 12 ? `${h - 12}p` : h === 12 ? '12p' : `${h}a`;
                    return (
                        <span key={h}
                            className="absolute text-[8px] text-slate-400 -translate-x-1/2 leading-none"
                            style={{ left: `${pos}%` }}
                        >{label}</span>
                    );
                })}
            </div>
        </div>
    );
}


/* ─── Log Popup ─────────────────────────────────────────────── */
function LogPopup({ log, onClose }: { log: AttendanceLog; onClose: () => void }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); }
        document.addEventListener('mousedown', h);
        return () => document.removeEventListener('mousedown', h);
    }, [onClose]);

    const dateLabel = new Date(log.date).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata',
    });

    return (
        <div ref={ref} className="absolute right-10 top-0 z-50 bg-white rounded-xl shadow-2xl border border-slate-200 w-72 p-4">
            <div className="flex items-center justify-between mb-2 border-b border-slate-100 pb-2">
                <div>
                    <p className="text-sm font-bold text-slate-900">Dhwaara Shift ({dateLabel})</p>
                    <p className="text-xs text-slate-500">9:30 AM – 6:30 PM</p>
                </div>
                <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded"><X size={14} /></button>
            </div>
            <p className="text-xs font-semibold text-slate-600 mb-2">Dhwaara Interiors</p>
            {log.sessions.length === 0
                ? <p className="text-xs text-slate-400 italic">No sessions recorded</p>
                : (
                    <div className="space-y-1.5">
                        {log.sessions.map((s, i) => (
                            <div key={i} className="grid grid-cols-2 gap-2 text-xs">
                                <div className="flex items-center gap-1.5 text-green-600 font-medium">
                                    <span className="text-green-500 text-base leading-none">↙</span>
                                    {formatTimeShort(s.clockInTime)}
                                </div>
                                <div className="flex items-center gap-1.5 text-red-500 font-medium">
                                    <span className="text-red-400 text-base leading-none">↗</span>
                                    {s.clockOutTime
                                        ? formatTimeShort(s.clockOutTime)
                                        : <span className="text-slate-400">MISSING</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
        </div>
    );
}

/* ─── Attendance Policy Modal ───────────────────────────────── */
function PolicyModal({ onClose }: { onClose: () => void }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <BookOpen size={18} className="text-teal-600" />
                        <h3 className="text-sm font-bold text-slate-900">Attendance Policy</h3>
                    </div>
                    <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
                </div>
                <div className="px-6 py-5 space-y-5 text-sm text-slate-700 max-h-[70vh] overflow-y-auto">
                    {/* Remote Punches */}
                    <div>
                        <h4 className="font-bold text-slate-900 mb-1">Remote Punches / Clock-In</h4>
                        <p className="text-slate-600 text-sm">
                            Your attendance is tracked from clock-in/out done using the Dhwaara web browser portal.
                        </p>
                    </div>
                    {/* WFH */}
                    <div>
                        <h4 className="font-bold text-slate-900 mb-2">Work from Home (WFH)</h4>
                        <ul className="space-y-2 text-slate-600">
                            <li>You cannot apply for WFH on <strong>Holidays &amp; Weekly Offs</strong>.</li>
                            <li>You can request for full day or half-day WFH.</li>
                            <li>
                                You are required to clock-in/out when doing WFH. In case of late clock-in,
                                no clock-in, or less effective/gross hours clocked, the system will penalise
                                based on penalisation policy assigned to you.
                            </li>
                            <li>
                                WFH request requires <strong>1 day(s)</strong> of prior notice, containing
                                at least <strong>1 working day(s)</strong>.
                            </li>
                        </ul>
                        <div className="mt-3 bg-teal-50 border border-teal-200 rounded-lg px-4 py-3 text-sm text-teal-800">
                            No approval is required if WFH request doesn&apos;t exceed 1 time(s) in a Week.
                        </div>
                    </div>
                    {/* Shift */}
                    <div>
                        <h4 className="font-bold text-slate-900 mb-1">Shift Timings</h4>
                        <p className="text-slate-600">
                            Standard shift: <strong>9:30 AM – 6:30 PM</strong> (Mon – Sat). Sunday is a weekly off.
                        </p>
                    </div>
                </div>
                <div className="flex justify-end px-6 py-4 border-t border-slate-100">
                    <button onClick={onClose} className="px-5 py-2 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition font-medium">
                        Got it
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ─── WFH Request Modal ─────────────────────────────────────── */
function WfhModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
    const [form, setForm] = useState({ startDate: '', endDate: '', wfhType: 'full', reason: '' });
    const [error, setError]   = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await fetch('/api/leaves', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    startDate: form.startDate,
                    endDate:   form.endDate || form.startDate,
                    leaveType: 'wfh',
                    reason:    `[WFH ${form.wfhType === 'half' ? 'Half Day' : 'Full Day'}] ${form.reason}`,
                }),
            });
            const data = await res.json();
            if (res.ok) { onSuccess(); onClose(); }
            else setError(data.error || 'Failed to submit request');
        } catch { setError('Network error — please try again'); }
        finally { setLoading(false); }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <HomeIcon size={18} className="text-blue-600" />
                        <h3 className="text-sm font-bold text-slate-900">Work From Home Request</h3>
                    </div>
                    <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
                </div>
                <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
                    <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 text-xs text-blue-700">
                        WFH requires 1 day prior notice. No approval needed if ≤ 1 time/week.
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">From Date</label>
                            <input type="date" required value={form.startDate}
                                onChange={e => setForm({ ...form, startDate: e.target.value })}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-400 outline-none" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">To Date</label>
                            <input type="date" value={form.endDate}
                                onChange={e => setForm({ ...form, endDate: e.target.value })}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-400 outline-none" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">WFH Type</label>
                        <select value={form.wfhType} onChange={e => setForm({ ...form, wfhType: e.target.value })}
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-400 outline-none">
                            <option value="full">Full Day</option>
                            <option value="half">Half Day</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Reason</label>
                        <textarea required rows={3} value={form.reason}
                            onChange={e => setForm({ ...form, reason: e.target.value })}
                            placeholder="Briefly describe your reason for WFH..."
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-400 outline-none resize-none" />
                    </div>
                    {error && <div className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</div>}
                    <div className="flex gap-3 pt-1">
                        <button type="button" onClick={onClose}
                            className="flex-1 py-2 border border-slate-200 text-slate-600 text-sm rounded-lg hover:bg-slate-50 transition">
                            Cancel
                        </button>
                        <button type="submit" disabled={loading}
                            className="flex-1 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50">
                            {loading ? 'Submitting…' : 'Submit Request'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

/* ─── Punch Location Modal (multi-pin) ─────────────────────── */
interface PunchPin { label: string; type: 'in' | 'out'; lat: number; lng: number; }
function PunchLocationModal({ sessions, dateLabel, onClose }: {
    sessions: AttendanceSession[];
    dateLabel: string;
    onClose: () => void;
}) {
    // Build ordered list of all punches
    const pins: PunchPin[] = [];
    sessions.forEach(s => {
        if (s.clockInLocation)  pins.push({ label: '', type: 'in',  lat: s.clockInLocation.lat,  lng: s.clockInLocation.lng });
        if (s.clockOutLocation) pins.push({ label: '', type: 'out', lat: s.clockOutLocation.lat, lng: s.clockOutLocation.lng });
    });
    pins.forEach((p, i) => { p.label = String(i + 1); });

    const [active, setActive] = useState<number>(0);

    if (pins.length === 0) return null;

    const current = pins[active];
    const pad = 0.004;
    const allLats = pins.map(p => p.lat);
    const allLngs = pins.map(p => p.lng);
    const minLat  = Math.min(...allLats) - pad;
    const maxLat  = Math.max(...allLats) + pad;
    const minLng  = Math.min(...allLngs) - pad;
    const maxLng  = Math.max(...allLngs) + pad;

    const mapSrc = pins.length === 1
        ? `https://www.openstreetmap.org/export/embed.html?bbox=${current.lng - pad}%2C${current.lat - pad}%2C${current.lng + pad}%2C${current.lat + pad}&layer=mapnik&marker=${current.lat}%2C${current.lng}`
        : `https://www.openstreetmap.org/export/embed.html?bbox=${minLng}%2C${minLat}%2C${maxLng}%2C${maxLat}&layer=mapnik&marker=${current.lat}%2C${current.lng}`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <MapPin size={18} className="text-amber-600" />
                        <h3 className="text-sm font-semibold text-slate-900">Punch Locations — {dateLabel}</h3>
                    </div>
                    <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg transition"><X size={18} className="text-slate-500" /></button>
                </div>

                {/* Numbered punch legend */}
                <div className="flex flex-wrap gap-2 px-5 py-3 bg-slate-50 border-b border-slate-100">
                    {pins.map((p, i) => (
                        <button key={i} onClick={() => setActive(i)}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition ${
                                active === i
                                    ? p.type === 'in' ? 'bg-teal-500 text-white border-teal-500' : 'bg-rose-500 text-white border-rose-500'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                            }`}>
                            <span className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold"
                                style={{ background: active === i ? 'rgba(255,255,255,0.3)' : p.type === 'in' ? '#14b8a6' : '#f43f5e', color: 'white' }}>
                                {p.label}
                            </span>
                            {p.type === 'in' ? 'Clock-In' : 'Clock-Out'}
                        </button>
                    ))}
                </div>

                {/* Coords bar */}
                <div className="flex items-center gap-4 px-5 py-2 bg-slate-50 border-b border-slate-100 text-xs text-slate-500">
                    <span>Pin <strong className="text-slate-700">#{active + 1}</strong></span>
                    <span>Lat: <strong className="text-slate-700">{current.lat.toFixed(6)}</strong></span>
                    <span>Lng: <strong className="text-slate-700">{current.lng.toFixed(6)}</strong></span>
                    <a href={`https://www.google.com/maps?q=${current.lat},${current.lng}`} target="_blank" rel="noopener noreferrer"
                        className="ml-auto text-amber-600 hover:underline font-medium">Open in Maps ↗</a>
                </div>

                {/* Map */}
                <div className="w-full h-64">
                    <iframe key={active} title="Punch location" width="100%" height="100%" className="border-0"
                        src={mapSrc} />
                </div>

                <div className="flex justify-end px-5 py-3 border-t border-slate-100">
                    <button onClick={onClose} className="px-4 py-2 bg-slate-100 text-slate-700 text-sm rounded-lg hover:bg-slate-200 transition font-medium">Close</button>
                </div>
            </div>
        </div>
    );
}

/* ─── Main Page ─────────────────────────────────────────────── */
export default function AttendancePage() {
    const { data: session } = useSession();

    const [activeTab, setActiveTab] = useState<'attendance' | 'calendar' | 'leave'>('attendance');
    const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
    const [myStats, setMyStats]   = useState<AttendanceStats | null>(null);
    const [teamStats, setTeamStats] = useState<AttendanceStats | null>(null);
    const [isClockedIn, setIsClockedIn] = useState(false);
    const [loading, setLoading]   = useState(true);
    const [clockLoading, setClockLoading] = useState(false);
    const [istTime, setIstTime]   = useState('');
    const [istDate, setIstDate]   = useState('');

    // Modals
    const [logPopupId, setLogPopupId] = useState<string | null>(null);
    const [locationModal, setLocationModal] = useState<{ sessions: AttendanceSession[]; dateLabel: string } | null>(null);
    const [showPolicy, setShowPolicy] = useState(false);
    const [showWfhModal, setShowWfhModal] = useState(false);

    // Calendar
    const [calMonth, setCalMonth] = useState(new Date().getMonth());
    const [calYear,  setCalYear]  = useState(new Date().getFullYear());

    // Leave
    const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
    const [showLeaveForm, setShowLeaveForm] = useState(false);
    const [leaveForm, setLeaveForm] = useState({ startDate: '', endDate: '', leaveType: 'casual', reason: '' });
    const [leaveError,   setLeaveError]   = useState('');
    const [leaveSuccess, setLeaveSuccess] = useState('');

    // Holidays
    const [holidays, setHolidays] = useState<HolidayItem[]>([]);

    /* IST Live Clock */
    useEffect(() => {
        function tick() {
            const opts12 = { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true } as const;
            const optsDate = { timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' } as const;
            setIstTime(new Date().toLocaleTimeString('en-IN', opts12).toUpperCase());
            setIstDate(new Date().toLocaleDateString('en-IN', optsDate));
        }
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, []);

    /* Fetch Data */
    const fetchData = async () => {
        try {
            const [logsRes, statsRes, currentRes, balanceRes, holidaysRes] = await Promise.all([
                fetch('/api/attendance?limit=60'),
                fetch('/api/attendance/stats?period=week'),
                fetch('/api/attendance/current'),
                fetch('/api/leaves/balance'),
                fetch('/api/holidays?all=1'),
            ]);
            if (logsRes.ok)     setAttendanceLogs((await logsRes.json()).records || []);
            if (statsRes.ok)    { const d = await statsRes.json(); setMyStats(d); setTeamStats(d); }
            if (currentRes.ok)  setIsClockedIn((await currentRes.json()).isClockedIn);
            if (balanceRes.ok)  setLeaveBalance(await balanceRes.json());
            if (holidaysRes.ok) setHolidays((await holidaysRes.json()).holidays || []);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };
    useEffect(() => { fetchData(); }, []);

    /* Get device location — returns coords or null if denied/unavailable */
    const getLocation = (): Promise<{ latitude: number; longitude: number } | null> => {
        return new Promise(resolve => {
            if (!navigator.geolocation) { resolve(null); return; }
            navigator.geolocation.getCurrentPosition(
                pos => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
                ()  => resolve(null),  // denied or error — clock-in still works without location
                { timeout: 8000, maximumAge: 0, enableHighAccuracy: true }
            );
        });
    };

    /* Clock Action — Web only */
    const handleClockAction = async () => {
        setClockLoading(true);
        try {
            const action = isClockedIn ? 'clock-out' : 'clock-in';

            // Request location on every clock action (browser will ask for permission if not granted)
            const coords = await getLocation();

            const body: any = { action };
            if (coords) {
                body.latitude  = coords.latitude;
                body.longitude = coords.longitude;
            }

            const res = await fetch('/api/attendance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            if (res.ok) await fetchData();
            else { const err = await res.json(); alert(err.error); }
        } catch { alert('Failed to process clock action'); }
        finally { setClockLoading(false); }
    };

    /* Leave submit */
    const handleLeaveSubmit = async (e: React.FormEvent) => {
        e.preventDefault(); setLeaveError(''); setLeaveSuccess('');
        try {
            const res = await fetch('/api/leaves', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(leaveForm),
            });
            const data = await res.json();
            if (res.ok) { setLeaveSuccess('Leave request submitted!'); setLeaveForm({ startDate: '', endDate: '', leaveType: 'casual', reason: '' }); setShowLeaveForm(false); fetchData(); }
            else setLeaveError(data.error);
        } catch { setLeaveError('Failed to submit leave request'); }
    };

    /* Calendar helpers */
    const getDaysInMonth = (m: number, y: number) => new Date(y, m + 1, 0).getDate();
    const getFirstDay    = (m: number, y: number) => new Date(y, m, 1).getDay();
    const monthNames     = ['January','February','March','April','May','June','July','August','September','October','November','December'];

    const getAttendanceForDate = (day: number) => {
        const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return attendanceLogs.find(log => new Date(log.date).toISOString().slice(0, 10) === dateStr);
    };

    /* Timings card helpers */
    const weekDays     = ['M','T','W','T','F','S','S'];
    const todayDOW     = toIST(new Date()).getDay();
    const todayWeekIdx = todayDOW === 0 ? 6 : todayDOW - 1;

    const todayLog = attendanceLogs.find(l => {
        const d = toIST(new Date(l.date)), n = toIST(new Date());
        return d.getDate() === n.getDate() && d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
    });

    const todayClockedMin = todayLog
        ? todayLog.sessions.reduce((sum, s) => {
            const nt = toIST(new Date());
            const inMin  = (() => { const t = toIST(s.clockInTime);  return t.getHours()*60+t.getMinutes(); })();
            const outMin = s.clockOutTime
                ? (() => { const t = toIST(s.clockOutTime); return t.getHours()*60+t.getMinutes(); })()
                : nt.getHours()*60+nt.getMinutes();
            return sum + Math.max(0, outMin - inMin);
        }, 0) : 0;
    const todayClockedHrs = Math.floor(todayClockedMin / 60);
    const todayClockedMns = todayClockedMin % 60;

    /* Timings card shift bar segments */
    function timingsSegs() {
        if (!todayLog) return [];
        return todayLog.sessions.map(s => {
            const inMin  = (() => { const t = toIST(s.clockInTime);  return t.getHours()*60+t.getMinutes(); })();
            const outMin = s.clockOutTime
                ? (() => { const t = toIST(s.clockOutTime); return t.getHours()*60+t.getMinutes(); })()
                : (() => { const t = toIST(new Date()); return t.getHours()*60+t.getMinutes(); })();
            const cIn  = Math.max(inMin,  SHIFT_START_MIN);
            const cOut = Math.min(outMin, SHIFT_END_MIN);
            if (cOut <= cIn) return null;
            return { left: ((cIn - SHIFT_START_MIN) / SHIFT_TOTAL_MIN) * 100, width: ((cOut - cIn) / SHIFT_TOTAL_MIN) * 100 };
        }).filter(Boolean) as { left: number; width: number }[];
    }

    /* Log status icon */
    function LogStatus({ log }: { log: AttendanceLog }) {
        if (isSunday(log.date) || log.status === 'on-leave') return null;
        const h = log.totalHours;
        if (h >= SHIFT_DURATION_H - 0.5) return <CheckCircle2 size={15} className="text-teal-500" />;
        if (h > 0)                        return <AlertCircle  size={15} className="text-amber-400" />;
        return <Minus size={15} className="text-slate-300" />;
    }

    if (loading) return <div className="p-6 text-center text-slate-500">Loading…</div>;

    /* ─── JSX ─── */
    return (
        <>
        <div className="p-6 space-y-5 bg-slate-50 min-h-screen">

            {/* Tabs */}
            <div className="flex gap-2">
                {[
                    { key: 'attendance', label: 'Attendance', icon: Clock },
                    { key: 'calendar',   label: 'Calendar',   icon: Calendar },
                    { key: 'leave',      label: 'Leave',      icon: FileText },
                ].map(t => (
                    <button key={t.key} onClick={() => setActiveTab(t.key as any)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${activeTab === t.key
                            ? 'bg-amber-600 text-white shadow' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
                        <t.icon size={15} />{t.label}
                    </button>
                ))}
            </div>

            {/* ═══ ATTENDANCE ═══ */}
            {activeTab === 'attendance' && (<>

                {/* Top 3 cards */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                    {/* ① Attendance Stats */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-bold text-slate-800">Attendance Stats</h3>
                            <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded">Last Week</span>
                        </div>
                        <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-x-3 gap-y-1 text-xs mb-1">
                            <div />
                            <span className="text-slate-400 font-semibold uppercase tracking-wide">AVG HRS / DAY</span>
                            <span className="text-slate-400 font-semibold uppercase tracking-wide">ON-TIME</span>
                        </div>
                        {[
                            { label: 'Me',      avatar: (session?.user?.name||'U').charAt(0), color: 'bg-amber-500', stats: myStats },
                            { label: 'My Team', avatar: 'T', color: 'bg-blue-500',  stats: teamStats },
                        ].map(row => (
                            <div key={row.label} className="grid grid-cols-[auto_1fr_1fr] items-center gap-x-3 py-2 border-t border-slate-50">
                                <div className={`w-7 h-7 rounded-full ${row.color} text-white flex items-center justify-center text-xs font-bold`}>
                                    {row.avatar}
                                </div>
                                <span className="text-sm font-bold text-slate-900">
                                    {row.stats ? formatHours(row.stats.avgHoursPerDay) : '—'}
                                </span>
                                <span className="text-sm font-bold text-slate-900">
                                    {row.stats ? `${row.stats.onTimePercentage}%` : '—'}
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* ② Timings */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
                        <h3 className="text-sm font-bold text-slate-800 mb-3">Timings</h3>
                        <div className="flex gap-1.5 mb-4">
                            {weekDays.map((d, i) => {
                                const isSun = i === 6, isToday = i === todayWeekIdx;
                                return (
                                    <div key={i}
                                        className={`w-7 h-7 flex items-center justify-center rounded-full text-xs font-semibold
                                            ${isToday ? 'bg-teal-500 text-white shadow' : isSun ? 'text-slate-300 bg-slate-50' : 'text-slate-500 bg-slate-100'}`}>
                                        {d}
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-xs text-slate-500 mb-1.5">Today (9:30 AM – 6:30 PM)</p>
                        {/* Shift bar */}
                        <div className="relative h-3 bg-slate-100 rounded-full overflow-hidden mb-1">
                            <div className="absolute inset-0 bg-teal-400 rounded-full opacity-10" />
                            {timingsSegs().map((seg, i) => (
                                <div key={i} className="absolute h-full bg-teal-500 rounded-full"
                                    style={{ left: `${seg.left}%`, width: `${seg.width}%` }} />
                            ))}
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                            <span>Duration: {todayClockedHrs}h {todayClockedMns}m</span>
                            <span>0 min OT</span>
                        </div>
                    </div>

                    {/* ③ Actions */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
                        <h3 className="text-sm font-bold text-slate-800 mb-3">Actions</h3>
                        {/* IST clock */}
                        <div className="mb-4">
                            <p className="text-2xl font-bold text-slate-900 font-mono tracking-tight">{istTime}</p>
                            <p className="text-xs text-slate-400">{istDate}</p>
                        </div>
                        <div className="space-y-2">
                            {/* Web Clock-In / Clock-Out */}
                            <button onClick={handleClockAction} disabled={clockLoading}
                                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-50
                                    ${isClockedIn ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-teal-50 text-teal-700 hover:bg-teal-100'}`}>
                                {isClockedIn ? <Square size={15} /> : <Monitor size={15} />}
                                {clockLoading ? 'Processing…' : isClockedIn ? 'Clock Out' : 'Web Clock-In'}
                            </button>
                            {/* Work From Home */}
                            <button onClick={() => setShowWfhModal(true)}
                                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 border border-slate-200 transition">
                                <HomeIcon size={15} className="text-blue-500" />
                                Work From Home
                            </button>
                            {/* Attendance Policy */}
                            <button onClick={() => setShowPolicy(true)}
                                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-50 border border-slate-100 transition">
                                <BookOpen size={15} className="text-purple-400" />
                                Attendance Policy
                            </button>
                        </div>
                    </div>
                </div>

                {/* ─── Logs & Requests ─── */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-100">
                    <div className="px-6 pt-5 pb-0">
                        <h2 className="text-base font-bold text-slate-900">Logs &amp; Requests</h2>
                    </div>
                    <div className="flex gap-1 px-6 pt-3 border-b border-slate-100">
                        <button className="px-4 py-2 text-sm font-semibold text-teal-600 border-b-2 border-teal-500">
                            Attendance Log
                        </button>
                    </div>
                    <div className="px-6 pt-4 pb-2 text-sm font-semibold text-slate-700">Last 30 Days</div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs min-w-[600px]">
                            <thead>
                                <tr className="border-y border-slate-100 bg-slate-50">
                                    <th className="px-6 py-2 text-left font-semibold text-slate-400 uppercase tracking-wide w-32">Date</th>
                                    <th className="px-4 py-2 text-left font-semibold text-slate-400 uppercase tracking-wide">Attendance Visual</th>
                                    <th className="px-4 py-2 text-left font-semibold text-slate-400 uppercase tracking-wide w-28">Gross Hours</th>
                                    <th className="px-4 py-2 text-left font-semibold text-slate-400 uppercase tracking-wide w-40">Arrival</th>
                                    <th className="px-4 py-2 text-right font-semibold text-slate-400 uppercase tracking-wide w-16">Log</th>
                                </tr>
                            </thead>
                            <tbody>
                                {/* Deduplicate by date: if multiple docs share the same date keep the one with more sessions */}
                {(() => {
                    const seen = new Map<string, AttendanceLog>();
                    attendanceLogs.slice(0, 60).forEach(log => {
                        const key = new Date(log.date).toISOString().slice(0, 10);
                        const existing = seen.get(key);
                        if (!existing || log.sessions.length >= existing.sessions.length) {
                            seen.set(key, log);
                        }
                    });
                    const dedupedLogs = Array.from(seen.values())
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .slice(0, 30);
                    return dedupedLogs.map(log => {
                                    const sunday = isSunday(log.date);
                                    const dateLabel = new Date(log.date).toLocaleDateString('en-IN', {
                                        weekday: 'short', day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata',
                                    });
                                    const firstSession = log.sessions?.[0];
                                    const late  = firstSession ? lateMinutes(firstSession.clockInTime) : null;
                                    const isFullDay = log.totalHours >= SHIFT_DURATION_H - 0.5;
                                    const hasLocation = log.sessions.some(s => s.clockInLocation || s.clockOutLocation);

                                    if (sunday) {
                                        return (
                                            <tr key={log._id} className="border-b border-slate-50 bg-slate-50/70">
                                                <td className="px-6 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-slate-400 font-medium">{dateLabel}</span>
                                                        <span className="text-[9px] bg-slate-300 text-white px-1.5 py-0.5 rounded font-bold">W-OFF</span>
                                                    </div>
                                                </td>
                                                <td colSpan={3} className="px-4 py-3">
                                                    <span className="text-slate-400 italic">Full day Weekly-off</span>
                                                </td>
                                                <td className="px-4 py-3 text-right text-slate-300">···</td>
                                            </tr>
                                        );
                                    }

                                    return (
                                        <tr key={log._id} className="border-b border-slate-50 hover:bg-slate-50/60 transition">
                                            {/* Date */}
                                            <td className="px-6 py-3">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-slate-700 font-medium">{dateLabel}</span>
                                                    {log.status === 'on-leave' && (
                                                        <span className="text-[9px] bg-blue-400 text-white px-1.5 py-0.5 rounded font-bold">LEAVE</span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Attendance Visual */}
                                            <td className="px-4 py-3">
                                                {log.status === 'on-leave'
                                                    ? <span className="text-slate-400 italic">Paid Leave</span>
                                                    : log.sessions.length > 0
                                                        ? (
                                                            <div className="flex items-center gap-2">
                                                                <div className="flex-1" style={{ maxWidth: 220 }}>
                                                                    <AttendanceRuler log={log} />
                                                                </div>
                                                                {hasLocation && (
                                                                    <button
                                                                        onClick={() => setLocationModal({ sessions: log.sessions, dateLabel })}
                                                                        title="View punch locations"
                                                                        className="flex-shrink-0 p-1 hover:bg-amber-50 rounded transition"
                                                                    >
                                                                        <MapPin size={14} className="text-amber-500" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )
                                                        : <span className="text-slate-300 italic text-xs">No sessions</span>
                                                }
                                            </td>

                                            {/* Gross Hours */}
                                            <td className="px-4 py-3">
                                                {log.status !== 'on-leave' && log.sessions.length > 0 && (
                                                    <div className="flex items-center gap-1.5">
                                                        <div className={`w-3 h-3 rounded-full flex-shrink-0 ${isFullDay ? 'bg-teal-500' : 'border-2 border-teal-300 bg-white'}`} />
                                                        <span className="text-slate-700 font-medium">{formatHours(log.totalHours)}</span>
                                                        {!isFullDay && <span className="text-slate-400">+</span>}
                                                    </div>
                                                )}
                                            </td>

                                            {/* Arrival */}
                                            <td className="px-4 py-3">
                                                {firstSession && log.status !== 'on-leave' && (
                                                    <div className="flex items-center gap-1.5">
                                                        {late !== null && late <= 0
                                                            ? <span className="text-teal-500 font-bold">✓</span>
                                                            : <span className="text-amber-400">☀</span>}
                                                        <span className={late !== null && late > 0 ? 'text-amber-600 font-medium' : 'text-slate-600'}>
                                                            {formatTimeShort(firstSession.clockInTime)}
                                                        </span>
                                                        {late !== null && late > 0 && (
                                                            <span className="text-amber-500 text-[10px]">{formatLate(late)}</span>
                                                        )}
                                                    </div>
                                                )}
                                            </td>

                                            {/* Log */}
                                            <td className="px-4 py-3 text-right relative">
                                                <button onClick={() => setLogPopupId(logPopupId === log._id ? null : log._id)}
                                                    className="p-1 hover:bg-slate-100 rounded-full transition">
                                                    <Info size={15} className="text-amber-500" />
                                                </button>
                                                {logPopupId === log._id && (
                                                    <LogPopup log={log} onClose={() => setLogPopupId(null)} />
                                                )}
                                            </td>
                                        </tr>
                                    );
                                });
                                })()}

                            </tbody>
                        </table>
                    </div>
                </div>
            </>)}

            {/* ═══ CALENDAR ═══ */}
            {activeTab === 'calendar' && (
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <button onClick={() => { if (calMonth===0){setCalMonth(11);setCalYear(calYear-1);}else setCalMonth(calMonth-1); }} className="p-2 hover:bg-slate-100 rounded-lg"><ChevronLeft size={20} /></button>
                        <h2 className="text-lg font-semibold text-slate-900">{monthNames[calMonth]} {calYear}</h2>
                        <button onClick={() => { if (calMonth===11){setCalMonth(0);setCalYear(calYear+1);}else setCalMonth(calMonth+1); }} className="p-2 hover:bg-slate-100 rounded-lg"><ChevronRight size={20} /></button>
                    </div>
                    <div className="flex flex-wrap gap-3 mb-4 text-xs">
                        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-teal-400"/><span>Present</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-blue-400"/><span>Leave</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-slate-200"/><span>Weekly Off</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-orange-400"/><span>Holiday</span></div>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                            <div key={d} className="text-center text-xs font-medium text-slate-400 py-2">{d}</div>
                        ))}
                        {Array.from({ length: getFirstDay(calMonth,calYear) }).map((_,i)=><div key={`e-${i}`}/>)}
                        {Array.from({ length: getDaysInMonth(calMonth,calYear) }).map((_,i)=>{
                            const day = i+1;
                            const att = getAttendanceForDate(day);
                            const dow = new Date(calYear,calMonth,day).getDay();
                            const isSun = dow===0;
                            const n = toIST(new Date());
                            const isToday = day===n.getDate()&&calMonth===n.getMonth()&&calYear===n.getFullYear();
                            // Check if this day is a holiday
                            const dayStr = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                            const holiday = holidays.find(h => new Date(h.date).toISOString().slice(0,10) === dayStr);
                            let cls = 'text-slate-400';
                            if (holiday)            cls='bg-orange-100 text-orange-700 font-semibold';
                            else if (isSun)         cls='bg-slate-100 text-slate-300';
                            else if (att?.status==='on-leave') cls='bg-blue-100 text-blue-700';
                            else if (att?.sessions?.length)    cls='bg-teal-100 text-teal-700';
                            return (
                                <div key={day} title={holiday?.name}
                                    className={`relative text-center py-2 rounded-lg text-sm ${cls} ${isToday?'ring-2 ring-amber-500 font-bold':''}`}>
                                    {day}
                                    {isSun&&!holiday&&<div className="text-[8px] text-slate-300 leading-none">OFF</div>}
                                    {holiday&&<div className="text-[8px] text-orange-500 leading-none truncate px-0.5">{holiday.name}</div>}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ═══ LEAVE ═══ */}
            {activeTab === 'leave' && (<>
                {leaveBalance && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                            { label:'Total Leaves', val:leaveBalance.totalLeaves, color:'text-amber-600' },
                            { label:'Used',         val:leaveBalance.usedLeaves,  color:'text-red-600'   },
                            { label:'Carried Fwd',  val:leaveBalance.carriedForward, color:'text-blue-600' },
                            { label:'Available',    val:leaveBalance.available,   color:'text-green-600' },
                        ].map(c=>(
                            <div key={c.label} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
                                <p className="text-xs text-slate-500 mb-1">{c.label}</p>
                                <p className={`text-2xl font-bold ${c.color}`}>{c.val}</p>
                            </div>
                        ))}
                    </div>
                )}
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-slate-900">Leave Requests</h2>
                        <button onClick={()=>setShowLeaveForm(!showLeaveForm)}
                            className="flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700 transition text-sm">
                            <Plus size={16}/>Apply Leave
                        </button>
                    </div>
                    {leaveSuccess && <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">{leaveSuccess}</div>}
                    {showLeaveForm && (
                        <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-sm font-semibold text-slate-700">New Leave Request</h3>
                                <button onClick={()=>setShowLeaveForm(false)} className="p-0.5 hover:bg-slate-200 rounded"><X size={16}/></button>
                            </div>
                            <form onSubmit={handleLeaveSubmit} className="space-y-3">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 mb-1">From</label>
                                        <input type="date" value={leaveForm.startDate} onChange={e=>setLeaveForm({...leaveForm,startDate:e.target.value})}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500" required/>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 mb-1">To</label>
                                        <input type="date" value={leaveForm.endDate} onChange={e=>setLeaveForm({...leaveForm,endDate:e.target.value})}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500" required/>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
                                        <select value={leaveForm.leaveType} onChange={e=>setLeaveForm({...leaveForm,leaveType:e.target.value})}
                                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500">
                                            <option value="casual">Casual</option>
                                            <option value="sick">Sick</option>
                                            <option value="personal">Personal</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">Reason</label>
                                    <textarea value={leaveForm.reason} onChange={e=>setLeaveForm({...leaveForm,reason:e.target.value})}
                                        rows={2} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500 resize-none" required/>
                                </div>
                                {leaveError && <div className="text-sm text-red-600 bg-red-50 p-2 rounded">{leaveError}</div>}
                                <button type="submit" className="bg-amber-600 text-white px-6 py-2 rounded-lg hover:bg-amber-700 transition text-sm font-medium">
                                    Submit Request
                                </button>
                            </form>
                        </div>
                    )}
                    <p className="text-sm text-slate-500">Your leave requests will appear in the admin&apos;s inbox for approval.</p>
                </div>
            </>)}

        </div>

        {/* ── Modals (outside scroll container) ── */}
        {showPolicy   && <PolicyModal onClose={() => setShowPolicy(false)} />}
        {showWfhModal && <WfhModal   onClose={() => setShowWfhModal(false)} onSuccess={fetchData} />}
        {locationModal && (
            <PunchLocationModal
                sessions={locationModal.sessions}
                dateLabel={locationModal.dateLabel}
                onClose={() => setLocationModal(null)}
            />
        )}
        </>
    );
}
