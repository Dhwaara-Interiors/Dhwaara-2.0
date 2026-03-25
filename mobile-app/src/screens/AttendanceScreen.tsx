import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator, Alert, RefreshControl, ScrollView,
    StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { apiService } from '../services/api';
import { AttendanceLog, AttendanceStats, CurrentAttendance, LeaveBalance, LeaveRequest } from '../types';
import { useAuth } from '../hooks/useAuth';

// ─── Helpers ────────────────────────────────────────────────────────────────
function fmtTime(iso?: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
function fmtDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
function fmtHours(h: number): string {
    const hrs = Math.floor(h);
    const mins = Math.round((h % 1) * 60);
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

// ─── Sub-components ──────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
    const map: Record<string, { bg: string; text: string; label: string }> = {
        pending: { bg: '#fef3c7', text: '#92400e', label: 'Pending' },
        approved: { bg: '#dcfce7', text: '#15803d', label: 'Approved' },
        rejected: { bg: '#fee2e2', text: '#b91c1c', label: 'Rejected' },
    };
    const s = map[status] ?? { bg: '#f1f5f9', text: '#475569', label: status };
    return (
        <View style={[badge.pill, { backgroundColor: s.bg }]}>
            <Text style={[badge.txt, { color: s.text }]}>{s.label}</Text>
        </View>
    );
}
const badge = StyleSheet.create({
    pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
    txt: { fontSize: 11, fontWeight: '700' },
});

// ─── Tab components ──────────────────────────────────────────────────────────
function AttendanceTab({ current, onClockAction, loading }: {
    current: CurrentAttendance; onClockAction: () => void; loading: boolean;
}) {
    const [logs, setLogs] = useState<AttendanceLog[]>([]);
    const [stats, setStats] = useState<AttendanceStats | null>(null);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});

    useEffect(() => {
        Promise.all([
            apiService.getAttendanceLogs(30) as Promise<any>,
            apiService.getAttendanceStats('month') as Promise<any>,
        ]).then(([l, s]) => {
            setLogs(Array.isArray(l.logs ?? l) ? (l.logs ?? l) : []);
            setStats(s.stats ?? s);
        }).catch(() => { });
    }, []);

    return (
        <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
            {/* Stats grid */}
            <View style={at.statsGrid}>
                {[
                    { label: "Today's Sessions", value: String(current.sessionsCount) },
                    { label: 'Today Total', value: fmtHours(current.totalHours) },
                    { label: 'Present (Month)', value: String(stats?.presentDays ?? '—') },
                    { label: 'Avg Hrs/Day', value: stats ? `${stats.avgHoursPerDay.toFixed(1)}h` : '—' },
                ].map(({ label, value }) => (
                    <View key={label} style={[at.statCard, SHADOW.sm]}>
                        <Text style={at.statVal}>{value}</Text>
                        <Text style={at.statLbl}>{label}</Text>
                    </View>
                ))}
            </View>

            {/* Clock button */}
            <TouchableOpacity
                style={[at.clockBtn, current.isClockedIn ? at.clockOut : at.clockIn]}
                onPress={onClockAction}
                disabled={loading}
                activeOpacity={0.85}
            >
                {loading
                    ? <ActivityIndicator color={COLORS.white} />
                    : <Text style={at.clockBtnTxt}>{current.isClockedIn ? '■   Clock Out' : '▶   Clock In'}</Text>
                }
            </TouchableOpacity>

            {/* Current session info */}
            {current.isClockedIn && current.clockInTime && (
                <Text style={at.infoTxt}>🟢  Clocked in at {fmtTime(current.clockInTime)}</Text>
            )}

            {/* Logs */}
            <Text style={at.sectionTitle}>Recent Attendance</Text>
            {logs.length === 0
                ? <Text style={at.empty}>No attendance records yet</Text>
                : logs.map(log => (
                    <TouchableOpacity
                        key={log._id}
                        style={[at.logCard, SHADOW.sm]}
                        onPress={() => setExpanded(p => ({ ...p, [log._id]: !p[log._id] }))}
                        activeOpacity={0.8}
                    >
                        <View style={at.logRow}>
                            <Text style={at.logDate}>{fmtDate(log.date)}</Text>
                            <View style={at.logBadge}>
                                <Text style={at.logBadgeTxt}>{fmtHours(log.totalHours)}</Text>
                            </View>
                        </View>
                        {expanded[log._id] && log.sessions.map((s, i) => (
                            <Text key={i} style={at.sessionTxt}>
                                Session {i + 1}: {fmtTime(s.clockInTime)} → {s.clockOutTime ? fmtTime(s.clockOutTime) : 'Active'}
                                {s.hours > 0 && ` (${fmtHours(s.hours)})`}
                            </Text>
                        ))}
                    </TouchableOpacity>
                ))
            }
        </ScrollView>
    );
}

const at = StyleSheet.create({
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md, marginBottom: SPACING.lg },
    statCard: { flex: 1, minWidth: '45%', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
    statVal: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary },
    statLbl: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
    clockBtn: { borderRadius: RADIUS.lg, paddingVertical: 18, alignItems: 'center', marginBottom: SPACING.md },
    clockIn: { backgroundColor: COLORS.success },
    clockOut: { backgroundColor: COLORS.danger },
    clockBtnTxt: { color: COLORS.white, fontWeight: '700', fontSize: 16 },
    infoTxt: { textAlign: 'center', color: COLORS.success, fontSize: 13, marginBottom: SPACING.lg },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.md },
    empty: { color: COLORS.textMuted, fontSize: 14 },
    logCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border },
    logRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    logDate: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
    logBadge: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.full, paddingHorizontal: 10, paddingVertical: 3 },
    logBadgeTxt: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
    sessionTxt: { fontSize: 12, color: COLORS.textSecondary, marginTop: SPACING.sm, paddingLeft: 4 },
});

function LeaveTab() {
    const [balance, setBalance] = useState<LeaveBalance | null>(null);
    const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [applying, setApplying] = useState(false);
    const [form, setForm] = useState({ startDate: '', endDate: '', leaveType: 'casual', reason: '' });

    useEffect(() => {
        Promise.all([
            apiService.getLeaveBalance() as Promise<any>,
            apiService.getLeaves() as Promise<any>,
        ]).then(([b, l]) => {
            setBalance(b.balance ?? b);
            setLeaves(Array.isArray(l.leaves ?? l) ? (l.leaves ?? l) : []);
        }).catch(() => { }).finally(() => setLoading(false));
    }, []);

    const handleApply = async () => {
        if (!form.reason.trim()) { Alert.alert('Error', 'Reason is required'); return; }
        setApplying(true);
        try {
            await apiService.submitLeave(form);
            Alert.alert('Success', 'Leave request submitted!');
            const l = await apiService.getLeaves() as any;
            setLeaves(Array.isArray(l.leaves ?? l) ? (l.leaves ?? l) : []);
        } catch (e: any) {
            Alert.alert('Error', e.message);
        } finally {
            setApplying(false);
        }
    };

    if (loading) return <ActivityIndicator color={COLORS.primary} style={{ margin: 32 }} />;

    return (
        <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
            {/* Balance cards */}
            {balance && (
                <View style={lv.grid}>
                    {[
                        { label: 'Total', value: balance.totalLeaves, color: '#db7706' },
                        { label: 'Used', value: balance.usedLeaves, color: COLORS.danger },
                        { label: 'Carry', value: balance.carriedForward, color: COLORS.info },
                        { label: 'Left', value: balance.available, color: COLORS.success },
                    ].map(({ label, value, color }) => (
                        <View key={label} style={[lv.balCard, SHADOW.sm]}>
                            <Text style={[lv.balVal, { color }]}>{value}</Text>
                            <Text style={lv.balLbl}>{label}</Text>
                        </View>
                    ))}
                </View>
            )}

            {/* Apply section */}
            <View style={[lv.formCard, SHADOW.sm]}>
                <Text style={lv.formTitle}>Apply Leave</Text>
                {[
                    { label: 'From (YYYY-MM-DD)', key: 'startDate' },
                    { label: 'To   (YYYY-MM-DD)', key: 'endDate' },
                    { label: 'Reason', key: 'reason' },
                ].map(({ label, key }) => (
                    <View key={key} style={{ marginBottom: SPACING.md }}>
                        <Text style={lv.fieldLabel}>{label}</Text>
                        <View style={lv.input}>
                            <Text
                                style={{ color: (form as any)[key] ? COLORS.textPrimary : COLORS.textMuted }}
                                onPress={() => Alert.alert('Tip', `Type a value for ${label}`)}
                            >
                                {(form as any)[key] || `Enter ${label.toLowerCase()}`}
                            </Text>
                        </View>
                    </View>
                ))}
                <View style={{ marginBottom: SPACING.md }}>
                    <Text style={lv.fieldLabel}>Type</Text>
                    <View style={lv.typeRow}>
                        {(['casual', 'sick', 'personal'] as const).map(t => (
                            <TouchableOpacity
                                key={t}
                                style={[lv.typeChip, form.leaveType === t && lv.typeChipActive]}
                                onPress={() => setForm(f => ({ ...f, leaveType: t }))}
                            >
                                <Text style={[lv.typeChipTxt, form.leaveType === t && { color: COLORS.primary }]}>
                                    {t.charAt(0).toUpperCase() + t.slice(1)}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
                <TouchableOpacity style={lv.applyBtn} onPress={handleApply} disabled={applying}>
                    {applying ? <ActivityIndicator color={COLORS.white} /> : <Text style={lv.applyBtnTxt}>Submit Request</Text>}
                </TouchableOpacity>
            </View>

            {/* History */}
            <Text style={at.sectionTitle}>Leave History</Text>
            {leaves.length === 0
                ? <Text style={at.empty}>No leave requests yet</Text>
                : leaves.map(l => (
                    <View key={l._id} style={[lv.leaveCard, SHADOW.sm]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                            <Text style={{ fontWeight: '700', fontSize: 14, color: COLORS.textPrimary }}>
                                {l.leaveType.charAt(0).toUpperCase() + l.leaveType.slice(1)} Leave
                            </Text>
                            <StatusBadge status={l.status} />
                        </View>
                        <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>
                            {fmtDate(l.startDate)} → {fmtDate(l.endDate)}
                        </Text>
                        <Text style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 4 }}>{l.reason}</Text>
                        {l.reviewNotes && <Text style={{ fontSize: 12, color: COLORS.info, marginTop: 4 }}>📝 {l.reviewNotes}</Text>}
                    </View>
                ))
            }
        </ScrollView>
    );
}

const lv = StyleSheet.create({
    grid: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg },
    balCard: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.sm, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
    balVal: { fontSize: 22, fontWeight: '700' },
    balLbl: { fontSize: 10, color: COLORS.textMuted, marginTop: 2 },
    formCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.lg, borderWidth: 1, borderColor: COLORS.border },
    formTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.lg },
    fieldLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
    input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, padding: SPACING.md, backgroundColor: COLORS.surface },
    typeRow: { flexDirection: 'row', gap: SPACING.sm },
    typeChip: { flex: 1, paddingVertical: 8, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
    typeChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
    typeChipTxt: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
    applyBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
    applyBtnTxt: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
    leaveCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border },
});

// ─── Main AttendanceScreen ──────────────────────────────────────────────────
type Tab = 'Attendance' | 'Calendar' | 'Leave';

export default function AttendanceScreen() {
    const [activeTab, setActiveTab] = useState<Tab>('Attendance');
    const [current, setCurrent] = useState<CurrentAttendance>({ isClockedIn: false, clockInTime: null, sessionsCount: 0, totalHours: 0, attendance: null });
    const [clockLoading, setClockLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const loadCurrent = useCallback(async () => {
        try {
            const data = await apiService.getCurrentAttendance() as CurrentAttendance;
            setCurrent(data);
        } catch { }
    }, []);

    useEffect(() => { loadCurrent(); }, [loadCurrent]);

    const handleClockAction = async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setClockLoading(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Location Required', 'Please enable location permissions to clock in/out.');
                return;
            }
            const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            const action = current.isClockedIn ? 'clock-out' : 'clock-in';
            await apiService.clockAction(action, loc.coords.latitude, loc.coords.longitude);
            await loadCurrent();
        } catch (e: any) {
            Alert.alert('Error', e.message);
        } finally {
            setClockLoading(false);
        }
    };

    const TABS: Tab[] = ['Attendance', 'Calendar', 'Leave'];

    return (
        <SafeAreaView style={ms.container} edges={['top']}>
            {/* Header */}
            <View style={ms.header}>
                <Text style={ms.headerTitle}>Me</Text>
                <Text style={[ms.statusBadge, current.isClockedIn ? ms.badgeIn : ms.badgeOut]}>
                    {current.isClockedIn ? '🟢 IN' : '⚫ OUT'}
                </Text>
            </View>

            {/* Tabs */}
            <View style={ms.tabBar}>
                {TABS.map(t => (
                    <TouchableOpacity key={t} style={[ms.tabItem, activeTab === t && ms.tabItemActive]} onPress={() => setActiveTab(t)}>
                        <Text style={[ms.tabLabel, activeTab === t && ms.tabLabelActive]}>{t}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {activeTab === 'Attendance' && (
                <AttendanceTab current={current} onClockAction={handleClockAction} loading={clockLoading} />
            )}
            {activeTab === 'Calendar' && (
                <ScrollView contentContainerStyle={{ padding: SPACING.lg }}>
                    <Text style={{ color: COLORS.textMuted, textAlign: 'center', marginTop: 32 }}>
                        📅  Calendar view coming soon
                    </Text>
                </ScrollView>
            )}
            {activeTab === 'Leave' && <LeaveTab />}
        </SafeAreaView>
    );
}

const ms = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bgLight },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
    statusBadge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
    badgeIn: { backgroundColor: '#dcfce7', color: COLORS.success },
    badgeOut: { backgroundColor: '#f1f5f9', color: COLORS.textMuted },
    tabBar: { flexDirection: 'row', backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    tabItem: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
    tabItemActive: { borderBottomColor: COLORS.primary },
    tabLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted },
    tabLabelActive: { color: COLORS.primary },
});
