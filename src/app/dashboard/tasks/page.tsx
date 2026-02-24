'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import {
    ClipboardList,
    Plus,
    X,
    MessageSquare,
    Calendar,
    AlertTriangle,
    ArrowUp,
    ArrowDown,
    Minus,
    Send,
} from 'lucide-react';

interface TaskComment {
    _id: string;
    userId: { _id: string; name: string } | string;
    text: string;
    createdAt: string;
}

interface Task {
    _id: string;
    title: string;
    description: string;
    ticketId: string;
    assignedTo: { _id: string; name: string; email: string };
    assignedBy: { _id: string; name: string };
    status: 'todo' | 'in-progress' | 'in-review' | 'done';
    priority: 'low' | 'medium' | 'high' | 'critical';
    dueDate?: string;
    comments: TaskComment[];
    createdAt: string;
}

const statusColumns = [
    { key: 'todo', label: 'To Do', color: 'bg-slate-100 text-slate-700', dot: 'bg-slate-400' },
    { key: 'in-progress', label: 'In Progress', color: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
    { key: 'in-review', label: 'In Review', color: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
    { key: 'done', label: 'Done', color: 'bg-green-100 text-green-700', dot: 'bg-green-500' },
];

const priorityConfig: Record<string, { icon: any; color: string; label: string }> = {
    critical: { icon: AlertTriangle, color: 'text-red-600', label: 'Critical' },
    high: { icon: ArrowUp, color: 'text-orange-500', label: 'High' },
    medium: { icon: Minus, color: 'text-yellow-500', label: 'Medium' },
    low: { icon: ArrowDown, color: 'text-green-500', label: 'Low' },
};

export default function TasksPage() {
    const { data: session } = useSession();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [employees, setEmployees] = useState<{ _id: string; name: string; email: string }[]>([]);
    const [comment, setComment] = useState('');

    const isAdmin = (session?.user as any)?.role === 'admin';

    // Form state
    const [form, setForm] = useState({
        title: '',
        description: '',
        assignedTo: '',
        priority: 'medium',
        dueDate: '',
    });

    const fetchTasks = async () => {
        try {
            const res = await fetch('/api/tasks');
            if (res.ok) {
                const data = await res.json();
                setTasks(data.tasks);
            }
        } catch (error) {
            console.error('Error fetching tasks:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchEmployees = async () => {
        try {
            const res = await fetch('/api/team');
            if (res.ok) {
                const data = await res.json();
                setEmployees(data.team);
            }
        } catch { }
    };

    useEffect(() => {
        fetchTasks();
        if (isAdmin) fetchEmployees();
    }, [isAdmin]);

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            if (res.ok) {
                setShowCreate(false);
                setForm({ title: '', description: '', assignedTo: '', priority: 'medium', dueDate: '' });
                fetchTasks();
            }
        } catch { }
    };

    const handleStatusChange = async (taskId: string, newStatus: string) => {
        try {
            await fetch(`/api/tasks/${taskId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });
            fetchTasks();
            if (selectedTask?._id === taskId) {
                setSelectedTask((prev) => prev ? { ...prev, status: newStatus as any } : null);
            }
        } catch { }
    };

    const handleAddComment = async () => {
        if (!comment.trim() || !selectedTask) return;
        try {
            await fetch(`/api/tasks/${selectedTask._id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ comment: comment.trim() }),
            });
            setComment('');
            fetchTasks();
            // Refresh selected task
            const res = await fetch(`/api/tasks`);
            if (res.ok) {
                const data = await res.json();
                const updated = data.tasks.find((t: Task) => t._id === selectedTask._id);
                if (updated) setSelectedTask(updated);
            }
        } catch { }
    };

    const handleDeleteTask = async (taskId: string) => {
        if (!confirm('Delete this task?')) return;
        try {
            await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
            fetchTasks();
            setSelectedTask(null);
        } catch { }
    };

    const getColumnTasks = (status: string) => tasks.filter((t) => t.status === status);

    return (
        <div className="p-6 h-full flex flex-col">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold text-slate-900">Task Manager</h1>
                {isAdmin && (
                    <button
                        onClick={() => setShowCreate(true)}
                        className="flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700 transition text-sm font-medium"
                    >
                        <Plus size={18} />
                        Create Task
                    </button>
                )}
            </div>

            {loading ? (
                <div className="text-center py-8 text-slate-600">Loading tasks...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 flex-1 overflow-auto">
                    {statusColumns.map((col) => (
                        <div key={col.key} className="bg-slate-50 rounded-xl p-3">
                            <div className="flex items-center gap-2 mb-3 px-1">
                                <div className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                                <h3 className="text-sm font-semibold text-slate-700">{col.label}</h3>
                                <span className="ml-auto text-xs bg-slate-200 text-slate-600 rounded-full px-2 py-0.5">
                                    {getColumnTasks(col.key).length}
                                </span>
                            </div>
                            <div className="space-y-2">
                                {getColumnTasks(col.key).map((task) => {
                                    const pri = priorityConfig[task.priority];
                                    const PriIcon = pri.icon;
                                    return (
                                        <div
                                            key={task._id}
                                            onClick={() => setSelectedTask(task)}
                                            className="bg-white rounded-lg p-3 border border-slate-200 hover:shadow-md transition cursor-pointer"
                                        >
                                            <div className="flex items-start justify-between mb-2">
                                                <span className="text-xs font-mono text-slate-400">{task.ticketId}</span>
                                                <PriIcon size={14} className={pri.color} />
                                            </div>
                                            <p className="text-sm font-medium text-slate-900 mb-2">{task.title}</p>
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1.5">
                                                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center text-[10px] font-bold">
                                                        {task.assignedTo?.name?.charAt(0) || '?'}
                                                    </div>
                                                    <span className="text-xs text-slate-500">{task.assignedTo?.name}</span>
                                                </div>
                                                {task.comments?.length > 0 && (
                                                    <div className="flex items-center gap-1 text-slate-400">
                                                        <MessageSquare size={12} />
                                                        <span className="text-xs">{task.comments.length}</span>
                                                    </div>
                                                )}
                                            </div>
                                            {task.dueDate && (
                                                <div className="flex items-center gap-1 mt-2 text-xs text-slate-400">
                                                    <Calendar size={12} />
                                                    {new Date(task.dueDate).toLocaleDateString()}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create Task Modal */}
            {showCreate && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-lg">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-bold text-slate-900">Create New Task</h2>
                            <button onClick={() => setShowCreate(false)} className="p-1 hover:bg-slate-100 rounded">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleCreateTask} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
                                <input
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                                <textarea
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    rows={3}
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Assign To *</label>
                                <select
                                    value={form.assignedTo}
                                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                    required
                                >
                                    <option value="">Select employee</option>
                                    {employees.map((emp) => (
                                        <option key={emp._id} value={emp._id}>
                                            {emp.name} ({emp.email})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
                                    <select
                                        value={form.priority}
                                        onChange={(e) => setForm({ ...form, priority: e.target.value })}
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                        <option value="critical">Critical</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                                    <input
                                        type="date"
                                        value={form.dueDate}
                                        onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                className="w-full bg-amber-600 text-white py-2 rounded-lg hover:bg-amber-700 transition font-medium"
                            >
                                Create Task
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Task Detail Drawer */}
            {selectedTask && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-end z-50">
                    <div className="bg-white w-full max-w-lg h-full overflow-y-auto">
                        <div className="p-6">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-1 rounded">
                                    {selectedTask.ticketId}
                                </span>
                                <button onClick={() => setSelectedTask(null)} className="p-1 hover:bg-slate-100 rounded">
                                    <X size={20} />
                                </button>
                            </div>

                            <h2 className="text-xl font-bold text-slate-900 mb-4">{selectedTask.title}</h2>

                            {selectedTask.description && (
                                <p className="text-sm text-slate-600 mb-4">{selectedTask.description}</p>
                            )}

                            <div className="space-y-3 mb-6">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-500">Status</span>
                                    <select
                                        value={selectedTask.status}
                                        onChange={(e) => handleStatusChange(selectedTask._id, e.target.value)}
                                        className="text-sm border border-slate-300 rounded px-2 py-1 outline-none"
                                    >
                                        {statusColumns.map((col) => (
                                            <option key={col.key} value={col.key}>
                                                {col.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-500">Priority</span>
                                    <span className={`text-sm font-medium ${priorityConfig[selectedTask.priority].color}`}>
                                        {priorityConfig[selectedTask.priority].label}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-500">Assigned To</span>
                                    <span className="text-sm font-medium text-slate-900">{selectedTask.assignedTo?.name}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-500">Assigned By</span>
                                    <span className="text-sm text-slate-700">{selectedTask.assignedBy?.name}</span>
                                </div>
                                {selectedTask.dueDate && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-slate-500">Due Date</span>
                                        <span className="text-sm text-slate-700">
                                            {new Date(selectedTask.dueDate).toLocaleDateString()}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Comments */}
                            <div className="border-t border-slate-200 pt-4">
                                <h3 className="text-sm font-semibold text-slate-700 mb-3">
                                    Comments ({selectedTask.comments?.length || 0})
                                </h3>
                                <div className="space-y-3 mb-4 max-h-48 overflow-y-auto">
                                    {selectedTask.comments?.map((c, i) => (
                                        <div key={i} className="bg-slate-50 rounded-lg p-3">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-medium text-slate-700">
                                                    {typeof c.userId === 'object' ? c.userId.name : 'User'}
                                                </span>
                                                <span className="text-xs text-slate-400">
                                                    {new Date(c.createdAt).toLocaleString()}
                                                </span>
                                            </div>
                                            <p className="text-sm text-slate-600">{c.text}</p>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <input
                                        value={comment}
                                        onChange={(e) => setComment(e.target.value)}
                                        placeholder="Add a comment..."
                                        className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                        onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                                    />
                                    <button
                                        onClick={handleAddComment}
                                        className="p-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition"
                                    >
                                        <Send size={16} />
                                    </button>
                                </div>
                            </div>

                            {isAdmin && (
                                <button
                                    onClick={() => handleDeleteTask(selectedTask._id)}
                                    className="mt-6 w-full text-sm text-red-600 border border-red-200 py-2 rounded-lg hover:bg-red-50 transition"
                                >
                                    Delete Task
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
