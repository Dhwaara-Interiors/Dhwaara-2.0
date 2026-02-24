'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Users, X, Mail, Phone, Calendar, Briefcase } from 'lucide-react';
import { Suspense } from 'react';

interface TeamMember {
    _id: string;
    name: string;
    email: string;
    employeeId: string;
    department: string;
    designation: string;
    phone: string;
    dateOfBirth?: string;
    todayStatus: 'in' | 'out' | 'leave' | 'absent';
}

interface MemberProfile {
    _id: string;
    name: string;
    email: string;
    employeeId: string;
    department: string;
    designation: string;
    phone: string;
    dateOfBirth?: string;
    joinDate?: string;
    todayStatus: string;
}

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
    in: { label: 'IN', color: 'bg-green-500', bg: 'bg-green-100 text-green-700' },
    out: { label: 'OUT', color: 'bg-slate-400', bg: 'bg-slate-100 text-slate-600' },
    leave: { label: 'Leave', color: 'bg-red-500', bg: 'bg-red-100 text-red-700' },
    absent: { label: 'Absent', color: 'bg-yellow-500', bg: 'bg-yellow-100 text-yellow-700' },
};

function TeamPageContent() {
    const searchParams = useSearchParams();
    const profileId = searchParams.get('profile');
    const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedProfile, setSelectedProfile] = useState<MemberProfile | null>(null);
    const [profileLoading, setProfileLoading] = useState(false);

    useEffect(() => {
        const fetchTeam = async () => {
            try {
                const res = await fetch('/api/team');
                if (res.ok) {
                    const data = await res.json();
                    setTeamMembers(data.team);
                }
            } catch (error) {
                console.error('Error fetching team:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchTeam();
    }, []);

    useEffect(() => {
        if (profileId) {
            openProfile(profileId);
        }
    }, [profileId]);

    const openProfile = async (id: string) => {
        setProfileLoading(true);
        try {
            const res = await fetch(`/api/team/${id}`);
            if (res.ok) {
                const data = await res.json();
                setSelectedProfile(data.user);
            }
        } catch {
        } finally {
            setProfileLoading(false);
        }
    };

    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold text-slate-900 mb-6">My Team</h1>

            <div className="bg-white rounded-xl shadow p-6">
                <div className="flex items-center gap-2 mb-6">
                    <Users size={20} className="text-amber-600" />
                    <h2 className="text-xl font-semibold text-slate-900">
                        {teamMembers.length} Team Members
                    </h2>
                </div>

                {loading ? (
                    <div className="text-center py-8 text-slate-600">Loading...</div>
                ) : teamMembers.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">
                        <Users size={40} className="mx-auto mb-4 opacity-30" />
                        <p>No team members found. Seed the database first.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {teamMembers.map((member) => {
                            const status = statusConfig[member.todayStatus] || statusConfig.absent;
                            return (
                                <div
                                    key={member._id}
                                    className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition"
                                >
                                    <div className="flex items-start gap-4">
                                        <div className="relative">
                                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center font-bold text-lg">
                                                {member.name.charAt(0).toUpperCase()}
                                            </div>
                                            {/* Status bubble */}
                                            <div
                                                className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full ${status.color} border-2 border-white`}
                                                title={status.label}
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-semibold text-slate-900">{member.name}</p>
                                            {member.designation && (
                                                <p className="text-xs text-slate-600 mt-0.5">{member.designation}</p>
                                            )}
                                            {member.department && (
                                                <p className="text-xs text-slate-500">{member.department}</p>
                                            )}
                                            <div className="flex items-center gap-2 mt-2">
                                                <span className={`text-xs px-2 py-0.5 rounded-full ${status.bg}`}>
                                                    {status.label}
                                                </span>
                                                <button
                                                    onClick={() => openProfile(member._id)}
                                                    className="text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition"
                                                >
                                                    View Profile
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

            {/* Profile Modal */}
            {(selectedProfile || profileLoading) && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        {profileLoading ? (
                            <div className="text-center py-8 text-slate-600">Loading profile...</div>
                        ) : selectedProfile ? (
                            <>
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-lg font-bold text-slate-900">Employee Profile</h2>
                                    <button
                                        onClick={() => setSelectedProfile(null)}
                                        className="p-1 hover:bg-slate-100 rounded"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                <div className="flex flex-col items-center mb-6">
                                    <div className="relative mb-3">
                                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center font-bold text-3xl">
                                            {selectedProfile.name.charAt(0).toUpperCase()}
                                        </div>
                                        {/* Status bubble on profile pic */}
                                        <div
                                            className={`absolute bottom-0 right-0 w-6 h-6 rounded-full ${statusConfig[selectedProfile.todayStatus]?.color || 'bg-yellow-500'
                                                } border-3 border-white flex items-center justify-center`}
                                        >
                                            <span className="text-white text-[8px] font-bold">
                                                {statusConfig[selectedProfile.todayStatus]?.label || 'N/A'}
                                            </span>
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900">{selectedProfile.name}</h3>
                                    <p className="text-sm text-slate-500">{selectedProfile.designation || 'Employee'}</p>
                                    <span
                                        className={`mt-2 text-xs px-3 py-1 rounded-full ${statusConfig[selectedProfile.todayStatus]?.bg || 'bg-slate-100 text-slate-600'
                                            }`}
                                    >
                                        {statusConfig[selectedProfile.todayStatus]?.label || 'Unknown'}
                                    </span>
                                </div>

                                <div className="space-y-3">
                                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                        <Mail size={18} className="text-slate-400" />
                                        <div>
                                            <p className="text-xs text-slate-500">Email</p>
                                            <p className="text-sm text-slate-900">{selectedProfile.email}</p>
                                        </div>
                                    </div>
                                    {selectedProfile.phone && (
                                        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                            <Phone size={18} className="text-slate-400" />
                                            <div>
                                                <p className="text-xs text-slate-500">Phone</p>
                                                <p className="text-sm text-slate-900">{selectedProfile.phone}</p>
                                            </div>
                                        </div>
                                    )}
                                    {selectedProfile.dateOfBirth && (
                                        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                            <Calendar size={18} className="text-slate-400" />
                                            <div>
                                                <p className="text-xs text-slate-500">Date of Birth</p>
                                                <p className="text-sm text-slate-900">
                                                    {new Date(selectedProfile.dateOfBirth).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                        <Briefcase size={18} className="text-slate-400" />
                                        <div>
                                            <p className="text-xs text-slate-500">Department</p>
                                            <p className="text-sm text-slate-900">
                                                {selectedProfile.department || 'Not assigned'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                        <Users size={18} className="text-slate-400" />
                                        <div>
                                            <p className="text-xs text-slate-500">Employee ID</p>
                                            <p className="text-sm text-slate-900">{selectedProfile.employeeId}</p>
                                        </div>
                                    </div>
                                </div>
                            </>
                        ) : null}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function TeamPage() {
    return (
        <Suspense fallback={<div className="p-6 text-center text-slate-600">Loading...</div>}>
            <TeamPageContent />
        </Suspense>
    );
}
