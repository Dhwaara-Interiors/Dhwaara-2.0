import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator, Alert, Modal, RefreshControl, ScrollView,
    StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { apiService } from '../services/api';
import { Task, TaskComment, TaskPriority, TaskStatus, TeamMember } from '../types';
import { useAuth } from '../hooks/useAuth';

// ─── Helpers ────────────────────────────────────────────────────────────────
const COLUMNS: { key: TaskStatus; label: string; color: string; dot: string }[] = [
    { key: 'todo', label: 'To Do', color: '#f1f5f9', dot: '#94a3b8' },
    { key: 'in-progress', label: 'In Progress', color: '#eff6ff', dot: '#3b82f6' },
    { key: 'in-review', label: 'In Review', color: '#fffbeb', dot: '#f59e0b' },
    { key: 'done', label: 'Done', color: '#f0fdf4', dot: '#22c55e' },
];

const PRIORITY_CFG: Record<TaskPriority, { icon: string; color: string }> = {
    critical: { icon: '🔴', color: '#dc2626' },
    high: { icon: '🟠', color: '#ea580c' },
    medium: { icon: '🟡', color: '#d97706' },
    low: { icon: '🟢', color: '#16a34a' },
};

function fmtDate(iso?: string): string {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function Avatar({ name, size = 28 }: { name: string; size?: number }) {
    const initials = (name ?? '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: size * 0.36 }}>{initials}</Text>
        </View>
    );
}

// ─── TaskCard ────────────────────────────────────────────────────────────────
function TaskCard({ task, onPress }: { task: Task; onPress: () => void }) {
    const pri = PRIORITY_CFG[task.priority] ?? PRIORITY_CFG.medium;
    return (
        <TouchableOpacity style={[tc.card, SHADOW.sm]} activeOpacity={0.85} onPress={onPress}>
            <View style={tc.topRow}>
                <Text style={tc.ticketId}>{task.ticketId}</Text>
                <Text style={{ fontSize: 14 }}>{pri.icon}</Text>
            </View>
            <Text style={tc.title} numberOfLines={2}>{task.title}</Text>
            <View style={tc.bottomRow}>
                <View style={tc.assignee}>
                    <Avatar name={task.assignedTo?.name ?? '?'} size={22} />
                    <Text style={tc.assigneeName} numberOfLines={1}>{task.assignedTo?.name ?? '?'}</Text>
                </View>
                {task.dueDate && (
                    <View style={tc.dueDate}>
                        <Text style={tc.dueDateTxt}>📅 {fmtDate(task.dueDate)}</Text>
                    </View>
                )}
            </View>
            {task.comments?.length > 0 && (
                <Text style={tc.comments}>💬 {task.comments.length}</Text>
            )}
        </TouchableOpacity>
    );
}
const tc = StyleSheet.create({
    card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    ticketId: { fontSize: 11, color: COLORS.textMuted, fontFamily: 'monospace', fontWeight: '600' },
    title: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.sm },
    bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    assignee: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
    assigneeName: { fontSize: 11, color: COLORS.textSecondary, flex: 1 },
    dueDate: { flexDirection: 'row', alignItems: 'center' },
    dueDateTxt: { fontSize: 11, color: COLORS.textMuted },
    comments: { fontSize: 11, color: COLORS.textMuted, marginTop: 6 },
});

// ─── Task Detail Modal ────────────────────────────────────────────────────────
function TaskDetailModal({ task, isAdmin, onClose, onUpdate }: {
    task: Task; isAdmin: boolean; onClose: () => void; onUpdate: () => void;
}) {
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const pri = PRIORITY_CFG[task.priority] ?? PRIORITY_CFG.medium;

    const submitComment = async () => {
        if (!comment.trim()) return;
        setSubmitting(true);
        try {
            await apiService.updateTask(task._id, { comment: comment.trim() });
            setComment('');
            onUpdate();
        } catch (e: any) { Alert.alert('Error', e.message); }
        finally { setSubmitting(false); }
    };

    const changeStatus = async (status: TaskStatus) => {
        try {
            await apiService.updateTask(task._id, { status });
            onUpdate();
        } catch (e: any) { Alert.alert('Error', e.message); }
    };

    const deleteTask = () => {
        Alert.alert('Delete Task', `Delete "${task.title}"? This cannot be undone.`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive', onPress: async () => {
                    setDeleting(true);
                    try { await apiService.deleteTask(task._id); onUpdate(); onClose(); }
                    catch (e: any) { Alert.alert('Error', e.message); }
                    finally { setDeleting(false); }
                }
            },
        ]);
    };

    return (
        <Modal visible animationType="slide">
            <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bgLight }} edges={['top', 'bottom']}>
                {/* Header */}
                <View style={dm.header}>
                    <TouchableOpacity onPress={onClose} style={dm.closeBtn}>
                        <Text style={dm.closeTxt}>✕</Text>
                    </TouchableOpacity>
                    <Text style={dm.headerTxt} numberOfLines={1}>{task.ticketId}</Text>
                    <View style={{ width: 36 }} />
                </View>

                <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                    <Text style={dm.title}>{task.title}</Text>
                    {task.description ? <Text style={dm.desc}>{task.description}</Text> : null}

                    {/* Meta */}
                    <View style={[dm.metaCard, SHADOW.sm]}>
                        <Text style={dm.metaLabel}>Status</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: SPACING.sm }}>
                            {COLUMNS.map(col => (
                                <TouchableOpacity
                                    key={col.key}
                                    style={[dm.statusChip, task.status === col.key && { borderColor: col.dot, backgroundColor: col.color }]}
                                    onPress={() => changeStatus(col.key)}
                                >
                                    <View style={[dm.dot, { backgroundColor: col.dot }]} />
                                    <Text style={[dm.statusChipTxt, task.status === col.key && { color: col.dot }]}>{col.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        {[
                            { label: 'Priority', value: `${pri.icon}  ${task.priority}` },
                            { label: 'Assigned To', value: task.assignedTo?.name ?? '—' },
                            { label: 'Assigned By', value: task.assignedBy?.name ?? '—' },
                            { label: 'Due Date', value: task.dueDate ? fmtDate(task.dueDate) : '—' },
                        ].map(({ label, value }) => (
                            <View key={label} style={dm.infoRow}>
                                <Text style={dm.infoLabel}>{label}</Text>
                                <Text style={dm.infoValue}>{value}</Text>
                            </View>
                        ))}
                    </View>

                    {/* Comments */}
                    <Text style={dm.sectionTitle}>Comments</Text>
                    {(task.comments ?? []).length === 0
                        ? <Text style={{ color: COLORS.textMuted, fontSize: 13, marginBottom: SPACING.md }}>No comments yet</Text>
                        : (task.comments ?? []).map((c, i) => {
                            const author = typeof c.userId === 'object' ? c.userId?.name : 'User';
                            return (
                                <View key={i} style={[dm.commentCard, SHADOW.sm]}>
                                    <View style={dm.commentHeader}>
                                        <Avatar name={author} size={28} />
                                        <View style={{ marginLeft: SPACING.sm }}>
                                            <Text style={dm.commentAuthor}>{author}</Text>
                                            <Text style={dm.commentTime}>{new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text>
                                        </View>
                                    </View>
                                    <Text style={dm.commentText}>{c.text}</Text>
                                </View>
                            );
                        })
                    }

                    {/* Add comment */}
                    <View style={dm.commentInput}>
                        <TextInput
                            style={dm.commentField}
                            placeholder="Add a comment…"
                            placeholderTextColor={COLORS.textMuted}
                            value={comment}
                            onChangeText={setComment}
                            multiline
                        />
                        <TouchableOpacity style={dm.sendBtn} onPress={submitComment} disabled={submitting}>
                            {submitting ? <ActivityIndicator size="small" color={COLORS.white} /> : <Text style={dm.sendTxt}>Send</Text>}
                        </TouchableOpacity>
                    </View>

                    {/* Admin delete */}
                    {isAdmin && (
                        <TouchableOpacity style={dm.deleteBtn} onPress={deleteTask} disabled={deleting}>
                            {deleting ? <ActivityIndicator color={COLORS.white} /> : <Text style={dm.deleteTxt}>🗑  Delete Task</Text>}
                        </TouchableOpacity>
                    )}
                </ScrollView>
            </SafeAreaView>
        </Modal>
    );
}
const dm = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    closeBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    closeTxt: { fontSize: 18, color: COLORS.textSecondary },
    headerTxt: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, fontFamily: 'monospace', flex: 1, textAlign: 'center' },
    title: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.sm },
    desc: { fontSize: 14, color: COLORS.textSecondary, marginBottom: SPACING.lg },
    metaCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.lg, borderWidth: 1, borderColor: COLORS.border },
    metaLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.sm },
    statusChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface },
    statusChipTxt: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
    dot: { width: 8, height: 8, borderRadius: 4 },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.border, marginTop: SPACING.sm },
    infoLabel: { fontSize: 13, color: COLORS.textMuted },
    infoValue: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '600' },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.md },
    commentCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border },
    commentHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm },
    commentAuthor: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
    commentTime: { fontSize: 11, color: COLORS.textMuted },
    commentText: { fontSize: 13, color: COLORS.textSecondary },
    commentInput: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm, marginBottom: SPACING.lg },
    commentField: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, padding: SPACING.md, fontSize: 13, color: COLORS.textPrimary, minHeight: 44, backgroundColor: COLORS.surface },
    sendBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingHorizontal: SPACING.lg, alignItems: 'center', justifyContent: 'center' },
    sendTxt: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
    deleteBtn: { backgroundColor: COLORS.danger, borderRadius: RADIUS.lg, paddingVertical: 15, alignItems: 'center', marginTop: SPACING.md },
    deleteTxt: { color: COLORS.white, fontWeight: '700' },
});

// ─── Main TasksScreen ─────────────────────────────────────────────────────────
export default function TasksScreen() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [activeCol, setActiveCol] = useState<TaskStatus>('todo');

    const load = useCallback(async () => {
        try {
            const data = await apiService.getTasks() as any;
            setTasks(Array.isArray(data.tasks ?? data) ? (data.tasks ?? data) : []);
        } catch { } finally { setLoading(false); setRefreshing(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    const colTasks = tasks.filter(t => t.status === activeCol);
    const activeColCfg = COLUMNS.find(c => c.key === activeCol)!;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bgLight }} edges={['top']}>
            {/* Header */}
            <View style={ks.header}>
                <Text style={ks.headerTitle}>Tasks</Text>
                <Text style={ks.count}>{tasks.length} total</Text>
            </View>

            {/* Column tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={ks.colBar} contentContainerStyle={{ gap: SPACING.sm, paddingHorizontal: SPACING.lg }}>
                {COLUMNS.map(col => {
                    const count = tasks.filter(t => t.status === col.key).length;
                    const active = col.key === activeCol;
                    return (
                        <TouchableOpacity
                            key={col.key}
                            style={[ks.colTab, active && { borderColor: col.dot, backgroundColor: col.color }]}
                            onPress={() => setActiveCol(col.key)}
                        >
                            <View style={[ks.dot, { backgroundColor: col.dot }]} />
                            <Text style={[ks.colTabTxt, active && { color: col.dot }]}>{col.label}</Text>
                            <View style={[ks.colBadge, { backgroundColor: col.dot }]}>
                                <Text style={ks.colBadgeTxt}>{count}</Text>
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <ScrollView
                    contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 120 }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}
                >
                    {colTasks.length === 0 ? (
                        <View style={{ alignItems: 'center', marginTop: 48 }}>
                            <Text style={{ fontSize: 36 }}>📋</Text>
                            <Text style={{ color: COLORS.textMuted, marginTop: 12, fontSize: 14 }}>No tasks in {activeColCfg.label}</Text>
                        </View>
                    ) : colTasks.map(task => (
                        <TaskCard key={task._id} task={task} onPress={() => setSelectedTask(task)} />
                    ))}
                </ScrollView>
            )}

            {/* Admin FAB */}
            {isAdmin && (
                <TouchableOpacity
                    style={ks.fab}
                    onPress={() => Alert.alert('Create Task', 'Create task form coming soon!')}
                    activeOpacity={0.85}
                >
                    <Text style={ks.fabTxt}>＋</Text>
                </TouchableOpacity>
            )}

            {/* Task detail modal */}
            {selectedTask && (
                <TaskDetailModal
                    task={selectedTask}
                    isAdmin={isAdmin}
                    onClose={() => setSelectedTask(null)}
                    onUpdate={() => { load(); setSelectedTask(null); }}
                />
            )}
        </SafeAreaView>
    );
}

const ks = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
    count: { fontSize: 13, color: COLORS.textMuted },
    colBar: { paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border, maxHeight: 64 },
    colTab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface },
    dot: { width: 8, height: 8, borderRadius: 4 },
    colTabTxt: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
    colBadge: { borderRadius: RADIUS.full, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
    colBadgeTxt: { color: COLORS.white, fontSize: 10, fontWeight: '700' },
    fab: { position: 'absolute', bottom: 90, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 8, elevation: 8 },
    fabTxt: { color: COLORS.white, fontSize: 28, fontWeight: '700', lineHeight: 34 },
});
