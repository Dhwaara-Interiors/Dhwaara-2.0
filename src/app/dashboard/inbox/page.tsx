'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Mail, Check, X, Clock, AlertCircle, Loader } from 'lucide-react';

interface LeaveRequest {
    _id: string;
    userId: {
        _id: string;
        name: string;
        email: string;
        department: string;
    };
    startDate: string;
    endDate: string;
    leaveType: string;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    reviewedBy?: { name: string };
    reviewNotes?: string;
    createdAt: string;
}

const statusBadge: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    approved: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700',
};

export default function InboxPage() {
    const { data: session } = useSession();
    const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<string>('all');
    const [reviewNotes, setReviewNotes] = useState('');
    const [processingId, setProcessingId] = useState<string | null>(null);

    const isAdmin = (session?.user as any)?.role === 'admin';

    const fetchLeaves = async () => {
        try {
            const statusParam = filter !== 'all' ? `?status=${filter}` : '';
            const res = await fetch(`/api/leaves${statusParam}`);
            if (res.ok) {
                const data = await res.json();
                setLeaves(data.leaves);
            }
        } catch (error) {
            console.error('Error fetching leaves:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLeaves();
    }, [filter]);

    const handleReview = async (id: string, status: 'approved' | 'rejected') => {
        setProcessingId(id);
        try {
            const res = await fetch(`/api/leaves/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status, reviewNotes }),
            });
            if (res.ok) {
                setReviewNotes('');
                fetchLeaves();
            }
        } catch {
        } finally {
            setProcessingId(null);
        }
    };

    const getLeaveDays = (start: string, end: string) => {
        const s = new Date(start);
        const e = new Date(end);
        return Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    };

    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold text-slate-900 mb-6">Inbox</h1>

            {/* Filter tabs */}
            <div className="flex gap-2 mb-6">
                {['all', 'pending', 'approved', 'rejected'].map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition ${filter === f
                                ? 'bg-amber-600 text-white'
                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                            }`}
                    >
                        {f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="text-center py-8">
                    <Loader className="animate-spin mx-auto text-amber-600" size={30} />
                </div>
            ) : leaves.length === 0 ? (
                <div className="bg-white rounded-xl shadow p-12 text-center">
                    <Mail size={48} className="mx-auto mb-4 opacity-30" />
                    <p className="text-slate-600">
                        {isAdmin ? 'No leave requests to review' : 'No leave requests submitted yet'}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {leaves.map((leave) => (
                        <div
                            key={leave._id}
                            className="bg-white rounded-xl shadow border border-slate-100 p-5"
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center font-bold text-sm">
                                        {leave.userId?.name?.charAt(0) || '?'}
                                    </div>
                                    <div>
                                        <p className="font-semibold text-slate-900">{leave.userId?.name}</p>
                                        <p className="text-xs text-slate-500">
                                            {leave.userId?.department || 'No dept'} · {leave.userId?.email}
                                        </p>
                                    </div>
                                </div>
                                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusBadge[leave.status]}`}>
                                    {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
                                </span>
                            </div>

                            <div className="bg-slate-50 rounded-lg p-3 mb-3">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                    <div>
                                        <p className="text-xs text-slate-500">Type</p>
                                        <p className="font-medium text-slate-700 capitalize">
                                            {leave.leaveType === 'wfh' ? 'WFH' : leave.leaveType.charAt(0).toUpperCase() + leave.leaveType.slice(1)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500">From</p>
                                        <p className="font-medium text-slate-700">
                                            {new Date(leave.startDate).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500">To</p>
                                        <p className="font-medium text-slate-700">
                                            {new Date(leave.endDate).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500">Days</p>
                                        <p className="font-medium text-slate-700">
                                            {getLeaveDays(leave.startDate, leave.endDate)}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="mb-3">
                                <p className="text-xs text-slate-500 mb-1">Reason</p>
                                <p className="text-sm text-slate-700">{leave.reason}</p>
                            </div>

                            {leave.reviewNotes && (
                                <div className="mb-3 p-2 bg-blue-50 rounded text-sm text-blue-700">
                                    <strong>Review Note:</strong> {leave.reviewNotes}
                                </div>
                            )}

                            {leave.reviewedBy && (
                                <p className="text-xs text-slate-400 mb-3">
                                    Reviewed by {leave.reviewedBy.name}
                                </p>
                            )}

                            {/* Admin actions */}
                            {isAdmin && leave.status === 'pending' && (
                                <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                                    <input
                                        value={reviewNotes}
                                        onChange={(e) => setReviewNotes(e.target.value)}
                                        placeholder="Add review note (optional)"
                                        className="flex-1 text-sm border border-slate-300 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-amber-500"
                                    />
                                    <button
                                        onClick={() => handleReview(leave._id, 'approved')}
                                        disabled={processingId === leave._id}
                                        className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition disabled:opacity-50"
                                    >
                                        <Check size={14} />
                                        Approve
                                    </button>
                                    <button
                                        onClick={() => handleReview(leave._id, 'rejected')}
                                        disabled={processingId === leave._id}
                                        className="flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition disabled:opacity-50"
                                    >
                                        <X size={14} />
                                        Reject
                                    </button>
                                </div>
                            )}

                            <p className="text-xs text-slate-400 mt-2">
                                Submitted {new Date(leave.createdAt).toLocaleString()}
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
