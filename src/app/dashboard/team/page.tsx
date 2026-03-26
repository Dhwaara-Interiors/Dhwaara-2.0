'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, ExternalLink } from 'lucide-react';
import { Suspense } from 'react';

interface TeamMember {
    _id: string;
    name: string;
    email: string;
    employeeId: string;
    department: string;
    designation: string;
    phone: string;
    profilePicture?: string;
    todayStatus: 'in' | 'out' | 'leave' | 'not-in';
}

const statusConfig: Record<string, { label: string; dotColor: string; bg: string }> = {
    'in':     { label: 'In',          dotColor: 'bg-green-500',  bg: 'bg-green-100 text-green-700' },
    'out':    { label: 'Out',         dotColor: 'bg-slate-400',  bg: 'bg-slate-100 text-slate-600' },
    'leave':  { label: 'On Leave',    dotColor: 'bg-blue-400',   bg: 'bg-blue-100 text-blue-700' },
    'not-in': { label: 'Not In Yet',  dotColor: 'bg-amber-400',  bg: 'bg-amber-100 text-amber-700' },
};

function TeamPageContent() {
    const router = useRouter();
    const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchTeam() {
            try {
                const res = await fetch('/api/team');
                if (res.ok) {
                    const data = await res.json();
                    setTeamMembers(data.team);
                }
            } catch (e) { console.error(e); }
            finally { setLoading(false); }
        }
        fetchTeam();
    }, []);

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold text-slate-900 mb-5">My Team</h1>

            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                <div className="flex items-center gap-2 mb-5">
                    <Users size={18} className="text-amber-600" />
                    <h2 className="text-base font-semibold text-slate-800">
                        {teamMembers.length} Team Member{teamMembers.length !== 1 ? 's' : ''}
                    </h2>
                </div>

                {loading ? (
                    <div className="text-center py-10 text-slate-500">Loading…</div>
                ) : teamMembers.length === 0 ? (
                    <div className="text-center py-10 text-slate-400">
                        <Users size={36} className="mx-auto mb-3 opacity-30" />
                        <p>No team members found.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {teamMembers.map(member => {
                            const st = statusConfig[member.todayStatus] || statusConfig['not-in'];
                            return (
                                <div key={member._id}
                                    className="border border-slate-200 rounded-xl p-4 hover:shadow-md transition bg-white">
                                    <div className="flex items-start gap-3">
                                        {/* Avatar */}
                                        <div className="relative flex-shrink-0">
                                            <div className="w-11 h-11 rounded-full overflow-hidden bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
                                                {member.profilePicture
                                                    ? <img src={member.profilePicture} alt={member.name} className="w-full h-full object-cover" />
                                                    : <span className="text-white font-bold text-lg">{member.name.charAt(0).toUpperCase()}</span>}
                                            </div>
                                            <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ${st.dotColor} border-2 border-white`} />
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-slate-900 text-sm truncate">{member.name}</p>
                                            {member.designation && <p className="text-xs text-slate-500 truncate">{member.designation}</p>}
                                            {member.department  && <p className="text-xs text-slate-400 truncate">{member.department}</p>}

                                            <div className="flex items-center gap-2 mt-2 flex-wrap">
                                                <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${st.bg}`}>
                                                    {st.label}
                                                </span>
                                                <button
                                                    onClick={() => router.push(`/dashboard/employee/${member._id}`)}
                                                    className="text-[11px] px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-full hover:bg-amber-100 hover:text-amber-700 transition flex items-center gap-1"
                                                >
                                                    View Profile <ExternalLink size={10} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default function TeamPage() {
    return (
        <Suspense fallback={<div className="p-6 text-center text-slate-500">Loading…</div>}>
            <TeamPageContent />
        </Suspense>
    );
}
