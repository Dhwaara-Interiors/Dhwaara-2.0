import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator, RefreshControl, ScrollView, StyleSheet,
    Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { apiService } from '../services/api';
import { LeaveRequest, LeaveStatus } from '../types';
import { useAuth } from '../hooks/useAuth';

type Filter = 'all' | LeaveStatus;

function fmtDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function daysBetween(start: string, end: string): number {
    const diff = new Date(end).getTime() - new Date(start).getTime();
    return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1);
}

function StatusBadge({ status }: { status: string }) {
    const cfg: Record<string, [string, string]> = {
        pending: ['#fef3c7', '#92400e'],
        approved: ['#dcfce7', '#15803d'],
        rejected: ['#fee2e2', '#b91c1c'],
    };
    const [bg, text] = cfg[status] ?? ['#f1f5f9', '#475569'];
    return (
        <View style={{ backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.full }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: text }}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
            </Text>
        </View>
    );
}

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: COLORS.white, fontWeight: '700', fontSize: size * 0.36 }}>{initials}</Text>
        </View>
    );
}

function LeaveCard({ leave, isAdmin, onAction }: {
    leave: LeaveRequest; isAdmin: boolean; onAction: (id: string, action: 'approved' | 'rejected', notes: string) => void;
}) {
    const [notes, setNotes] = useState('');
    const [working, setWorking] = useState(false);
    const username = typeof leave.userId === 'object' ? leave.userId?.name : 'Employee';
    const dept = typeof leave.userId === 'object' ? leave.userId?.department : '';

    return (
        <View style={[lc.card, SHADOW.sm]}>
            <View style={lc.topRow}>
                <View style={lc.user}>
                    <Avatar name={username} size={40} />
                    <View style={{ marginLeft: SPACING.sm }}>
                        <Text style={lc.name}>{username}</Text>
                        {dept ? <Text style={lc.dept}>{dept}</Text> : null}
                    </View>
                </View>
                <StatusBadge status={leave.status} />
            </View>

            {/* Info grid */}
            <View style={lc.grid}>
                {[
                    { label: 'Type', value: leave.leaveType.charAt(0).toUpperCase() + leave.leaveType.slice(1) },
                    { label: 'From', value: fmtDate(leave.startDate) },
                    { label: 'To', value: fmtDate(leave.endDate) },
                    { label: 'Days', value: String(daysBetween(leave.startDate, leave.endDate)) },
                ].map(({ label, value }) => (
                    <View key={label} style={lc.gridItem}>
                        <Text style={lc.gridLabel}>{label}</Text>
                        <Text style={lc.gridValue}>{value}</Text>
                    </View>
                ))}
            </View>

            {leave.reason ? <Text style={lc.reason}>{leave.reason}</Text> : null}

            {leave.reviewNotes && (
                <View style={lc.notesBox}>
                    <Text style={{ fontSize: 12, color: COLORS.info }}>📝 {leave.reviewNotes}</Text>
                </View>
            )}
            {leave.reviewedBy?.name && (
                <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>
                    Reviewed by {leave.reviewedBy.name}
                </Text>
            )}

            {/* Admin approve/reject controls */}
            {isAdmin && leave.status === 'pending' && (
                <View style={{ marginTop: SPACING.md }}>
                    <TextInput
                        style={lc.notesInput}
                        placeholder="Add review notes (optional)…"
                        placeholderTextColor={COLORS.textMuted}
                        value={notes}
                        onChangeText={setNotes}
                    />
                    <View style={lc.actionRow}>
                        <TouchableOpacity
                            style={[lc.actionBtn, { backgroundColor: '#dcfce7', borderColor: '#86efac', borderWidth: 1 }]}
                            disabled={working}
                            onPress={async () => { setWorking(true); await onAction(leave._id, 'approved', notes); setWorking(false); }}
                        >
                            {working ? <ActivityIndicator size="small" color={COLORS.success} /> : <Text style={{ color: COLORS.success, fontWeight: '700' }}>✓ Approve</Text>}
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[lc.actionBtn, { backgroundColor: '#fee2e2', borderColor: '#fca5a5', borderWidth: 1 }]}
                            disabled={working}
                            onPress={async () => { setWorking(true); await onAction(leave._id, 'rejected', notes); setWorking(false); }}
                        >
                            {working ? <ActivityIndicator size="small" color={COLORS.danger} /> : <Text style={{ color: COLORS.danger, fontWeight: '700' }}>✗ Reject</Text>}
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            <Text style={lc.timestamp}>
                Submitted {new Date(leave.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </Text>
        </View>
    );
}

const lc = StyleSheet.create({
    card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.md },
    user: { flexDirection: 'row', alignItems: 'center' },
    name: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
    dept: { fontSize: 12, color: COLORS.textMuted },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.md },
    gridItem: { minWidth: '45%' },
    gridLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
    gridValue: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '600' },
    reason: { fontSize: 13, color: COLORS.textSecondary, marginBottom: SPACING.sm },
    notesBox: { backgroundColor: COLORS.infoLight, borderRadius: RADIUS.md, padding: SPACING.sm, marginTop: SPACING.sm },
    notesInput: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, padding: SPACING.md, fontSize: 13, color: COLORS.textPrimary, marginBottom: SPACING.sm },
    actionRow: { flexDirection: 'row', gap: SPACING.md },
    actionBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: RADIUS.md },
    timestamp: { fontSize: 11, color: COLORS.textMuted, marginTop: SPACING.sm },
});

export default function InboxScreen() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';
    const [filter, setFilter] = useState<Filter>('all');
    const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const load = useCallback(async () => {
        try {
            const data = await apiService.getLeaves(filter !== 'all' ? filter : undefined) as any;
            setLeaves(Array.isArray(data.leaves ?? data) ? (data.leaves ?? data) : []);
        } catch { }
        finally { setLoading(false); setRefreshing(false); }
    }, [filter]);

    useEffect(() => { setLoading(true); load(); }, [load]);

    const handleAction = async (id: string, status: 'approved' | 'rejected', reviewNotes: string) => {
        try {
            await apiService.reviewLeave(id, status, reviewNotes);
            await load();
        } catch (e: any) { alert(e.message); }
    };

    const FILTERS: Filter[] = ['all', 'pending', 'approved', 'rejected'];
    const pending = leaves.filter(l => l.status === 'pending').length;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bgLight }} edges={['top']}>
            {/* Header */}
            <View style={ib.header}>
                <Text style={ib.title}>Inbox</Text>
                {pending > 0 && (
                    <View style={ib.badge}>
                        <Text style={ib.badgeTxt}>{pending}</Text>
                    </View>
                )}
            </View>

            {/* Filter pills */}
            <View style={ib.filters}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: SPACING.sm, paddingHorizontal: SPACING.lg }}>
                    {FILTERS.map(f => (
                        <TouchableOpacity
                            key={f}
                            style={[ib.pill, filter === f && ib.pillActive]}
                            onPress={() => setFilter(f)}
                        >
                            <Text style={[ib.pillTxt, filter === f && ib.pillTxtActive]}>
                                {f.charAt(0).toUpperCase() + f.slice(1)}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <ScrollView
                    contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 100 }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}
                >
                    {leaves.length === 0 ? (
                        <View style={{ alignItems: 'center', marginTop: 60 }}>
                            <Text style={{ fontSize: 40 }}>📭</Text>
                            <Text style={{ color: COLORS.textMuted, marginTop: 12, fontSize: 15 }}>No leave requests found</Text>
                        </View>
                    ) : leaves.map(l => (
                        <LeaveCard key={l._id} leave={l} isAdmin={isAdmin} onAction={handleAction} />
                    ))}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const ib = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: SPACING.sm },
    title: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
    badge: { backgroundColor: COLORS.danger, borderRadius: RADIUS.full, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
    badgeTxt: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
    filters: { paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    pill: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: RADIUS.full, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: COLORS.border },
    pillActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
    pillTxt: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted },
    pillTxtActive: { color: COLORS.primary },
});
