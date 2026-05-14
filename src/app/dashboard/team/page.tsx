'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Users, ExternalLink, Pencil, X, CheckCircle2 } from 'lucide-react';
import { Suspense } from 'react';

interface TeamMember {
    _id: string;
    name: string;
    email: string;
    employeeId: string;
    department: string;
    designation: string;
    phone: string;
    joinDate?: string;
    profilePicture?: string;
    todayStatus: 'in' | 'out' | 'leave' | 'not-in';
}

const statusConfig: Record<string, { label: string; dotColor: string; bg: string }> = {
    'in':     { label: 'In',         dotColor: 'bg-green-500',  bg: 'bg-green-100 text-green-700' },
    'out':    { label: 'Out',        dotColor: 'bg-slate-400',  bg: 'bg-slate-100 text-slate-600' },
    'leave':  { label: 'On Leave',   dotColor: 'bg-blue-400',   bg: 'bg-blue-100 text-blue-700' },
    'not-in': { label: 'Not In Yet', dotColor: 'bg-amber-400',  bg: 'bg-amber-100 text-amber-700' },
};

/* ── Edit Modal ─────────────────────────────────────────────── */
interface EditModalProps {
    member: TeamMember;
    onClose: () => void;
    onSaved: (updated: Partial<TeamMember>) => void;
}

function EditProfileModal({ member, onClose, onSaved }: EditModalProps) {
    const [form, setForm] = useState({
        name:        member.name        || '',
        email:       member.email       || '',
        phone:       member.phone       || '',
        department:  member.department  || '',
        designation: member.designation || '',
        joinDate:    member.joinDate
                        ? new Date(member.joinDate).toISOString().slice(0, 10)
                        : '',
    });
    const [loading, setLoading]   = useState(false);
    const [error,   setError]     = useState('');
    const [success, setSuccess]   = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess(false);
        try {
            const res = await fetch('/api/admin/update-employee', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: member._id, ...form }),
            });
            const data = await res.json();
            if (res.ok) {
                setSuccess(true);
                onSaved(form);
            } else {
                setError(data.error || 'Failed to save changes');
            }
        } catch {
            setError('Failed to save changes');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-bold text-sm">{member.name.charAt(0).toUpperCase()}</span>
                        </div>
                        <div>
                            <p className="font-semibold text-slate-900 text-sm leading-tight">Edit Profile</p>
                            <p className="text-xs text-slate-400">{member.employeeId}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 hover:bg-slate-100 rounded-lg transition text-slate-500"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
                    {success && (
                        <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm rounded-xl px-4 py-3">
                            <CheckCircle2 size={15} className="shrink-0" />
                            Changes saved successfully!
                        </div>
                    )}

                    {/* Full Name */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                            Full Name <span className="text-red-400">*</span>
                        </label>
                        <input
                            value={form.name}
                            onChange={e => setForm({ ...form, name: e.target.value })}
                            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition"
                            required
                        />
                    </div>

                    {/* Email */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                            Email <span className="text-red-400">*</span>
                        </label>
                        <input
                            type="email"
                            value={form.email}
                            onChange={e => setForm({ ...form, email: e.target.value })}
                            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition"
                            required
                        />
                    </div>

                    {/* Phone + Join Date */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                                Phone
                            </label>
                            <input
                                value={form.phone}
                                onChange={e => setForm({ ...form, phone: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                                Date of Joining
                            </label>
                            <input
                                type="date"
                                value={form.joinDate}
                                onChange={e => setForm({ ...form, joinDate: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition"
                            />
                        </div>
                    </div>

                    {/* Department + Designation */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                                Department
                            </label>
                            <input
                                value={form.department}
                                onChange={e => setForm({ ...form, department: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                                Designation
                            </label>
                            <input
                                value={form.designation}
                                onChange={e => setForm({ ...form, designation: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                            {error}
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3 pt-1">
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-semibold py-2.5 rounded-xl transition text-sm disabled:opacity-50"
                        >
                            {loading ? 'Saving…' : 'Save Changes'}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition text-sm"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

/* ── Team Page ──────────────────────────────────────────────── */
function TeamPageContent() {
    const router = useRouter();
    const { data: session } = useSession();
    const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingMember, setEditingMember] = useState<TeamMember | null>(null);

    const isAdmin = (session?.user as any)?.role === 'admin';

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

    const handleSaved = (id: string, updated: Partial<TeamMember>) => {
        setTeamMembers(prev =>
            prev.map(m => m._id === id ? { ...m, ...updated } : m)
        );
    };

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

                                                {/* View Profile */}
                                                <button
                                                    onClick={() => router.push(`/dashboard/employee/${member._id}`)}
                                                    className="text-[11px] px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-full hover:bg-amber-100 hover:text-amber-700 transition flex items-center gap-1"
                                                >
                                                    View Profile <ExternalLink size={10} />
                                                </button>

                                                {/* Edit Profile — admin only */}
                                                {isAdmin && (
                                                    <button
                                                        onClick={() => setEditingMember(member)}
                                                        className="text-[11px] px-2.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full hover:bg-amber-100 transition flex items-center gap-1"
                                                    >
                                                        <Pencil size={10} /> Edit
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Edit modal */}
            {editingMember && (
                <EditProfileModal
                    member={editingMember}
                    onClose={() => setEditingMember(null)}
                    onSaved={(updated) => {
                        handleSaved(editingMember._id, updated);
                        setEditingMember(null);
                    }}
                />
            )}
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
