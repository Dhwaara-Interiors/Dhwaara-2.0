import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { apiService } from '../services/api';
import { TeamMember } from '../types';

type Status = 'in' | 'out' | 'leave' | 'absent';

const STATUS_DOT: Record<Status, string> = {
    in: '#16a34a',
    leave: '#dc2626',
    absent: '#eab308',
    out: '#94a3b8',
};
const STATUS_LABEL: Record<Status, string> = {
    in: 'In', leave: 'On Leave', absent: 'Absent', out: 'Out',
};

function Avatar({ name, size = 48 }: { name: string; size?: number }) {
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    return (
        <View style={[av.wrap, { width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={[av.txt, { fontSize: size * 0.36 }]}>{initials}</Text>
        </View>
    );
}
const av = StyleSheet.create({
    wrap: { backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
    txt: { color: COLORS.white, fontWeight: '700' },
});

function StatusDot({ status, size = 12 }: { status: Status; size?: number }) {
    return (
        <View style={{
            width: size, height: size, borderRadius: size / 2,
            backgroundColor: STATUS_DOT[status] ?? '#94a3b8',
            borderWidth: 2, borderColor: COLORS.white,
        }} />
    );
}

function MemberCard({ member, onPress }: { member: TeamMember; onPress: () => void }) {
    return (
        <TouchableOpacity style={[mc.card, SHADOW.sm]} activeOpacity={0.85} onPress={onPress}>
            <View style={{ alignSelf: 'center', marginBottom: SPACING.sm, position: 'relative' }}>
                <Avatar name={member.name} size={60} />
                <View style={{ position: 'absolute', bottom: 0, right: 0 }}>
                    <StatusDot status={member.todayStatus as Status} size={14} />
                </View>
            </View>
            <Text style={mc.name} numberOfLines={1}>{member.name}</Text>
            <Text style={mc.designation} numberOfLines={1}>{member.designation || '—'}</Text>
            <Text style={mc.dept} numberOfLines={1}>{member.department || '—'}</Text>
            <View style={[mc.statusBadge, { backgroundColor: `${STATUS_DOT[member.todayStatus as Status]}20` }]}>
                <Text style={[mc.statusTxt, { color: STATUS_DOT[member.todayStatus as Status] }]}>
                    {STATUS_LABEL[member.todayStatus as Status] ?? member.todayStatus}
                </Text>
            </View>
            <TouchableOpacity style={mc.viewBtn} onPress={onPress}>
                <Text style={mc.viewBtnTxt}>View Profile</Text>
            </TouchableOpacity>
        </TouchableOpacity>
    );
}
const mc = StyleSheet.create({
    card: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
    name: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center', marginBottom: 2 },
    designation: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' },
    dept: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center', marginBottom: SPACING.sm },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.full, marginBottom: SPACING.sm },
    statusTxt: { fontSize: 11, fontWeight: '700' },
    viewBtn: { backgroundColor: COLORS.infoLight, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 7 },
    viewBtnTxt: { color: COLORS.info, fontWeight: '700', fontSize: 12 },
});

function ProfileSheet({ member, onClose }: { member: TeamMember | null; onClose: () => void }) {
    if (!member) return null;
    return (
        <Modal visible transparent animationType="slide">
            <View style={ps.overlay}>
                <TouchableOpacity style={{ flex: 1 }} onPress={onClose} activeOpacity={1} />
                <View style={ps.sheet}>
                    <View style={ps.drag} />
                    {/* Avatar */}
                    <View style={{ alignSelf: 'center', marginBottom: SPACING.md, position: 'relative' }}>
                        <Avatar name={member.name} size={80} />
                        <View style={{ position: 'absolute', bottom: 2, right: 2 }}>
                            <StatusDot status={member.todayStatus as Status} size={16} />
                        </View>
                    </View>
                    <Text style={ps.name}>{member.name}</Text>
                    <Text style={ps.designation}>{member.designation || '—'}</Text>
                    <View style={[ps.statusBadge, { backgroundColor: `${STATUS_DOT[member.todayStatus as Status] ?? '#94a3b8'}20` }]}>
                        <Text style={[ps.statusTxt, { color: STATUS_DOT[member.todayStatus as Status] ?? '#94a3b8' }]}>
                            {STATUS_LABEL[member.todayStatus as Status] ?? member.todayStatus}
                        </Text>
                    </View>
                    {/* Info rows */}
                    {[
                        { icon: '📧', label: member.email },
                        { icon: '📞', label: member.phone || 'Not provided' },
                        { icon: '💼', label: member.department || '—' },
                        { icon: '🪪', label: member.employeeId },
                        { icon: '🎂', label: member.dateOfBirth ? new Date(member.dateOfBirth).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—' },
                    ].map(({ icon, label }) => (
                        <View key={icon} style={ps.infoRow}>
                            <Text style={ps.infoIcon}>{icon}</Text>
                            <Text style={ps.infoTxt} numberOfLines={1}>{label}</Text>
                        </View>
                    ))}
                    <TouchableOpacity style={ps.closeBtn} onPress={onClose}>
                        <Text style={ps.closeBtnTxt}>Close</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}
const ps = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: SPACING.xl, paddingBottom: 40 },
    drag: { width: 40, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginBottom: SPACING.lg },
    name: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
    designation: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.sm },
    statusBadge: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: RADIUS.full, alignSelf: 'center', marginBottom: SPACING.lg },
    statusTxt: { fontSize: 13, fontWeight: '700' },
    infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: SPACING.md },
    infoIcon: { fontSize: 18, width: 28 },
    infoTxt: { fontSize: 14, color: COLORS.textPrimary, flex: 1 },
    closeBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: 15, alignItems: 'center', marginTop: SPACING.xl },
    closeBtnTxt: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
});

export default function TeamScreen() {
    const [members, setMembers] = useState<TeamMember[]>([]);
    const [selected, setSelected] = useState<TeamMember | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        (async () => {
            try {
                const data = await apiService.getTeam() as any;
                setMembers(Array.isArray(data.team ?? data) ? (data.team ?? data) : []);
            } catch (e: any) {
                setError(e.message);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const pairs: TeamMember[][] = [];
    for (let i = 0; i < members.length; i += 2) pairs.push(members.slice(i, i + 2));

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bgLight }} edges={['top']}>
            <View style={ts.header}>
                <Text style={ts.headerTitle}>My Team</Text>
                <Text style={ts.count}>{members.length} members</Text>
            </View>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : error ? (
                <Text style={{ color: COLORS.danger, padding: 20 }}>{error}</Text>
            ) : (
                <ScrollView contentContainerStyle={{ padding: SPACING.lg, gap: SPACING.md, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                    {pairs.map((pair, i) => (
                        <View key={i} style={{ flexDirection: 'row', gap: SPACING.md }}>
                            {pair.map(m => (
                                <MemberCard key={m._id} member={m} onPress={() => setSelected(m)} />
                            ))}
                            {pair.length === 1 && <View style={{ flex: 1 }} />}
                        </View>
                    ))}
                </ScrollView>
            )}

            <ProfileSheet member={selected} onClose={() => setSelected(null)} />
        </SafeAreaView>
    );
}
const ts = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
    headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
    count: { fontSize: 13, color: COLORS.textMuted },
});
