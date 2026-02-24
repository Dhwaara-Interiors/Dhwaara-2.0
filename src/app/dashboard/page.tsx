'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import {
    Cake,
    Gift,
    Calendar,
    Clock,
    Users,
    Play,
    Square,
    CheckCircle,
} from 'lucide-react';

interface Holiday {
    _id: string;
    name: string;
    date: string;
    type: string;
    description?: string;
}

interface BirthdayAnnouncement {
    userId: string;
    name: string;
    date: string;
    type: string;
}

interface DashboardData {
    onLeave: { name: string }[];
    workingRemotely: { name: string }[];
}

interface CurrentAttendance {
    isClockedIn: boolean;
    clockInTime: string | null;
    attendance: any;
}

function DashboardContent() {
    const { data: session } = useSession();
    const searchParams = useSearchParams();
    const isWelcome = searchParams.get('welcome') === '1';

    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [birthdays, setBirthdays] = useState<BirthdayAnnouncement[]>([]);
    const [dashboardData, setDashboardData] = useState<DashboardData>({
        onLeave: [],
        workingRemotely: [],
    });
    const [currentAttendance, setCurrentAttendance] = useState<CurrentAttendance>({
        isClockedIn: false,
        clockInTime: null,
        attendance: null,
    });
    const [loading, setLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState('');
    const [clockLoading, setClockLoading] = useState(false);
    const [showWelcome, setShowWelcome] = useState(isWelcome);

    useEffect(() => {
        const timer = setInterval(() => {
            const now = new Date();
            setCurrentTime(
                now.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                })
            );
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [holidaysRes, announcementsRes, dashboardRes, attendanceRes] = await Promise.all([
                fetch('/api/holidays'),
                fetch('/api/announcements'),
                fetch('/api/dashboard'),
                fetch('/api/attendance/current'),
            ]);

            if (holidaysRes.ok) {
                const data = await holidaysRes.json();
                setHolidays(data.holidays || []);
            }
            if (announcementsRes.ok) {
                const data = await announcementsRes.json();
                setBirthdays(Array.isArray(data) ? data : []);
            }
            if (dashboardRes.ok) {
                const data = await dashboardRes.json();
                setDashboardData(data);
            }
            if (attendanceRes.ok) {
                const data = await attendanceRes.json();
                setCurrentAttendance(data);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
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
            const position = await new Promise<GeolocationCoordinates>((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(
                    (pos) => resolve(pos.coords),
                    (err) => reject(err)
                );
            });

            const action = currentAttendance.isClockedIn ? 'clock-out' : 'clock-in';
            const res = await fetch('/api/attendance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action,
                    latitude: position.latitude,
                    longitude: position.longitude,
                }),
            });

            if (res.ok) {
                await fetchData();
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to process clock action');
            }
        } catch (error) {
            alert('Failed to get location. Please enable location permissions.');
        } finally {
            setClockLoading(false);
        }
    };

    const userName = session?.user?.name || 'User';
    const nextHoliday = holidays[0];

    // Calculate total hours from sessions
    const sessions = currentAttendance.attendance?.sessions || [];
    const totalMs = sessions.reduce((acc: number, s: any) => {
        const start = new Date(s.clockInTime).getTime();
        const end = s.clockOutTime ? new Date(s.clockOutTime).getTime() : Date.now();
        return acc + (end - start);
    }, 0);
    const totalHrs = Math.floor(totalMs / 3600000);
    const totalMins = Math.floor((totalMs % 3600000) / 60000);

    return (
        <div className="p-6 space-y-6">
            {/* Welcome Banner for first-time users */}
            {showWelcome && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <CheckCircle className="text-green-500" size={24} />
                        <div>
                            <p className="font-semibold text-green-800">
                                Welcome to the team, {userName.split(' ')[0]}! 🎉
                            </p>
                            <p className="text-sm text-green-600">
                                Your password has been updated successfully. You&apos;re all set!
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowWelcome(false)}
                        className="text-green-600 hover:text-green-800 text-sm font-medium"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            <div
                className="rounded-2xl bg-gradient-to-r from-amber-600 to-amber-700 text-white p-8 shadow-lg"
                style={{
                    backgroundImage:
                        'url(https://images.pexels.com/photos/3355173/pexels-photo-3355173.jpeg?auto=compress&cs=tinysrgb&w=600)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundBlendMode: 'overlay',
                }}
            >
                <h1 className="text-4xl font-bold">Welcome {userName.split(' ')[0]}</h1>
                <p className="text-amber-50 mt-2">
                    Great to see you on{' '}
                    {new Date().toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                    })}
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-xl shadow p-6 space-y-4">
                        <h3 className="font-semibold text-slate-900">Quick Links</h3>
                        <div className="space-y-2">
                            <button className="w-full text-left px-4 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition text-sm font-medium">
                                New Learning - Articles By...
                            </button>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-1">
                    <div className="bg-white rounded-xl shadow p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-slate-900">Inbox</h3>
                            <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                0
                            </span>
                        </div>
                        <p className="text-slate-600 text-sm">You have no pending actions</p>
                    </div>
                </div>

                <div className="lg:col-span-2">
                    {nextHoliday && (
                        <div className="bg-white rounded-xl shadow p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-semibold text-slate-900">Upcoming Holidays</h3>
                                <Calendar size={18} className="text-amber-600" />
                            </div>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-lg font-bold text-slate-900">{nextHoliday.name}</p>
                                    <p className="text-sm text-slate-600">
                                        {new Date(nextHoliday.date).toLocaleDateString('en-US', {
                                            month: 'long',
                                            day: 'numeric',
                                            year: 'numeric',
                                        })}
                                    </p>
                                </div>
                                <div className="text-4xl">🎉</div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl shadow p-6">
                    <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                        <Users size={18} className="text-amber-600" />
                        On Leave Today
                    </h3>
                    {dashboardData.onLeave.length > 0 ? (
                        <div className="space-y-2">
                            {dashboardData.onLeave.map((person, i) => (
                                <p key={i} className="text-sm text-slate-700">
                                    {person.name}
                                </p>
                            ))}
                        </div>
                    ) : (
                        <>
                            <p className="text-slate-600 text-sm">Everyone is working today!</p>
                            <p className="text-xs text-slate-500 mt-2">No one is on leave today</p>
                        </>
                    )}
                </div>

                <div className="bg-white rounded-xl shadow p-6">
                    <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                        <Clock size={18} className="text-blue-600" />
                        Working Remotely
                    </h3>
                    {dashboardData.workingRemotely.length > 0 ? (
                        <div className="space-y-2">
                            {dashboardData.workingRemotely.map((person, i) => (
                                <p key={i} className="text-sm text-slate-700">
                                    {person.name}
                                </p>
                            ))}
                        </div>
                    ) : (
                        <>
                            <p className="text-slate-600 text-sm">Everyone is at office!</p>
                            <p className="text-xs text-slate-500 mt-2">No one is working remotely today</p>
                        </>
                    )}
                </div>

                <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-xl shadow p-6">
                    <h3 className="font-semibold mb-2">Current Time</h3>
                    <div className="text-3xl font-bold font-mono mt-4">{currentTime}</div>
                    <p className="text-purple-100 text-sm mt-2">
                        {new Date().toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                        })}
                    </p>

                    {/* Session info */}
                    {sessions.length > 0 && (
                        <div className="mt-3 bg-white/10 rounded-lg px-3 py-2 text-sm">
                            <p>Sessions today: <strong>{sessions.length}</strong></p>
                            <p>Total: <strong>{totalHrs}h {totalMins}m</strong></p>
                        </div>
                    )}

                    <button
                        onClick={handleClockAction}
                        disabled={clockLoading}
                        className={`mt-4 font-medium py-2 px-4 rounded-lg transition disabled:opacity-50 flex items-center gap-2 ${currentAttendance.isClockedIn
                            ? 'bg-orange-500 hover:bg-orange-600 text-white'
                            : 'bg-green-500 hover:bg-green-600 text-white'
                            }`}
                    >
                        {currentAttendance.isClockedIn ? (
                            <>
                                <Square size={16} />
                                Clock-out
                            </>
                        ) : (
                            <>
                                <Play size={16} />
                                Clock-in
                            </>
                        )}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl shadow p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                            <Cake size={18} className="text-red-500" />
                            Birthdays
                        </h3>
                        <span className="text-xs text-slate-500">{birthdays.length} Birthdays</span>
                    </div>
                    {birthdays.length > 0 ? (
                        <div className="space-y-3">
                            {birthdays.slice(0, 3).map((person) => (
                                <div key={person.userId} className="flex items-center justify-between">
                                    <div>
                                        <p className="font-medium text-slate-900">{person.name}</p>
                                        <p className="text-xs text-slate-500">
                                            {new Date(person.date).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </p>
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-500 font-bold text-sm">
                                        {person.name.charAt(0)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-slate-600">No birthdays this month</p>
                    )}
                </div>

                <div className="bg-white rounded-xl shadow p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                            <Gift size={18} className="text-blue-500" />
                            Work Anniversaries
                        </h3>
                        <span className="text-xs text-slate-500">0 Anniversaries</span>
                    </div>
                    <p className="text-sm text-slate-600">No work anniversaries this month</p>
                </div>
            </div>
        </div>
    );
}

export default function DashboardHome() {
    return (
        <Suspense fallback={<div className="p-6">Loading...</div>}>
            <DashboardContent />
        </Suspense>
    );
}
