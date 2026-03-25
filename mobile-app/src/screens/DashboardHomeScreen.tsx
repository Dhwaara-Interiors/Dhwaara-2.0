import React, { useCallback, useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';
import { apiService } from '../services/api';
import { BirthdayAnnouncement, CurrentAttendance, DashboardData, Holiday } from '../types';
import { useAuth } from '../hooks/useAuth';

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
    return (
        <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{name.charAt(0).toUpperCase()}</Text>
        </View>
    );
}

function useLiveClock() {
    const [time, setTime] = useState('');
    const [date, setDate] = useState('');
    useEffect(() => {
        const tick = () => {
            const now = new Date();
            setTime(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            setDate(now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, []);
    return { time, date };
}

export default function DashboardHomeScreen() {
    const { user } = useAuth();
    const navigation = useNavigation<any>();
    const { time, date } = useLiveClock();
    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [birthdays, setBirthdays] = useState<BirthdayAnnouncement[]>([]);
    const [dashData, setDashData] = useState<DashboardData>({ onLeave: [], workingRemotely: [] });
    const [attendance, setAttendance] = useState<CurrentAttendance>({
        isClockedIn: false, clockInTime: null, sessionsCount: 0, totalHours: 0, attendance: null,
    });
    const [loading, setLoading] = useState(true);
    const [clockLoading, setClockLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const firstName = user?.name?.split(' ')[0] ?? 'User';

    const fetchAll = useCallback(async () => {
        try {
            const [hols, announce, dash, att] = await Promise.allSettled([
                apiService.getHolidays() as Promise<{ holidays: Holiday[] }>,
                apiService.getAnnouncements() as Promise<BirthdayAnnouncement[]>,
                apiService.getDashboard() as Promise<DashboardData>,
                apiService.getCurrentAttendance() as Promise<CurrentAttendance>,
            ]);
            if (hols.status === 'fulfilled') setHolidays((hols.value as any).holidays ?? []);
            if (announce.status === 'fulfilled') setBirthdays(Array.isArray(announce.value) ? announce.value : []);
            if (dash.status === 'fulfilled') setDashData(dash.value as DashboardData);
            if (att.status === 'fulfilled') setAttendance(att.value as CurrentAttendance);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { fetchAll(); }, [fetchAll]);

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
            const action = attendance.isClockedIn ? 'clock-out' : 'clock-in';
            await apiService.clockAction(action, loc.coords.latitude, loc.coords.longitude);
            await fetchAll();
        } catch (e: any) {
            Alert.alert('Error', e.message ?? 'Failed to process clock action');
        } finally {
            setClockLoading(false);
        }
    };

    const fmtHours = (h: number) => `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`;
    const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const nextHoliday = holidays[0];

    if (loading) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} tintColor={COLORS.primary} />}
            >
                {/* Hero Banner */}
                <View style={styles.heroBanner}>
                    <View style={styles.paintIconWrap}><Text style={styles.paintIcon}>🎨</Text></View>
                    {/* Profile avatar tap */}
                    <TouchableOpacity
                        style={styles.heroAvatarBtn}
                        onPress={() => navigation.navigate('Profile')}
                        activeOpacity={0.8}
                    >
                        <View style={styles.heroAvatar}>
                            <Text style={styles.heroAvatarText}>{(user?.name ?? 'U').charAt(0).toUpperCase()}</Text>
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.heroLabel}>Dashboard</Text>
                    <Text style={styles.heroTitle}>Welcome, {firstName}</Text>
                    <Text style={styles.heroDate}>📅  {todayStr}</Text>
                </View>

                {/* Clock Widget */}
                <View style={[styles.card, styles.clockCard, SHADOW.sm]}>
                    <Text style={styles.clockDateText}>{date}</Text>
                    <Text style={styles.clockTime}>{time}</Text>
                    <Text style={styles.clockStatus}>
                        Current Status: {attendance.isClockedIn ? '🟢  IN' : '⚫  Out'}
                    </Text>
                    {attendance.sessionsCount > 0 && (
                        <Text style={styles.clockSessions}>
                            Sessions today: {attendance.sessionsCount}  ·  Total: {fmtHours(attendance.totalHours)}
                        </Text>
                    )}
                    <View style={styles.clockBtns}>
                        <TouchableOpacity
                            style={[styles.clockBtn, attendance.isClockedIn ? styles.btnDisabled : styles.btnIn]}
                            onPress={handleClockAction}
                            disabled={clockLoading || attendance.isClockedIn}
                        >
                            {clockLoading && !attendance.isClockedIn
                                ? <ActivityIndicator color={COLORS.white} size="small" />
                                : <Text style={styles.clockBtnTxt}>▶  Clock In</Text>
                            }
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.clockBtn, !attendance.isClockedIn ? styles.btnDisabled : styles.btnOut]}
                            onPress={handleClockAction}
                            disabled={clockLoading || !attendance.isClockedIn}
                        >
                            {clockLoading && attendance.isClockedIn
                                ? <ActivityIndicator color={COLORS.white} size="small" />
                                : <Text style={[styles.clockBtnTxt, !attendance.isClockedIn && { color: COLORS.textSecondary }]}>■  Clock Out</Text>
                            }
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Horizontal Stats */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsRow} contentContainerStyle={styles.statsContent}>
                    <View style={[styles.statCard, SHADOW.sm]}>
                        <View style={[styles.statIconBg, { backgroundColor: COLORS.primaryLight }]}>
                            <Text style={styles.statIcon}>🚫</Text>
                        </View>
                        <Text style={styles.statValue}>{dashData.onLeave.length}</Text>
                        <Text style={styles.statLabel}>On Leave Today</Text>
                    </View>
                    <View style={[styles.statCard, SHADOW.sm]}>
                        <View style={[styles.statIconBg, { backgroundColor: COLORS.infoLight }]}>
                            <Text style={styles.statIcon}>🏠</Text>
                        </View>
                        <Text style={styles.statValue}>{dashData.workingRemotely.length}</Text>
                        <Text style={styles.statLabel}>Working Remotely</Text>
                    </View>
                    {nextHoliday && (
                        <View style={[styles.statCard, SHADOW.sm, { minWidth: 180 }]}>
                            <Text style={{ fontSize: 24 }}>🎉</Text>
                            <Text style={styles.statValue} numberOfLines={1}>{nextHoliday.name}</Text>
                            <Text style={styles.statLabel}>
                                {new Date(nextHoliday.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </Text>
                        </View>
                    )}
                </ScrollView>

                {/* Birthdays */}
                <View style={[styles.card, SHADOW.sm]}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardTitle}>🎂  Birthdays This Month</Text>
                        <View style={styles.badge}><Text style={styles.badgeTxt}>{birthdays.length} People</Text></View>
                    </View>
                    {birthdays.length === 0
                        ? <Text style={styles.emptyTxt}>No birthdays this month</Text>
                        : birthdays.slice(0, 3).map((b) => (
                            <View key={b.userId} style={styles.bRow}>
                                <Avatar name={b.name} size={40} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.bName}>{b.name}</Text>
                                    <Text style={styles.bDate}>{new Date(b.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</Text>
                                </View>
                                <Text style={{ fontSize: 20 }}>🎊</Text>
                            </View>
                        ))
                    }
                </View>

                {/* Work Anniversaries */}
                <View style={[styles.card, SHADOW.sm]}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardTitle}>🎁  Work Anniversaries</Text>
                        <View style={styles.badge}><Text style={styles.badgeTxt}>0 People</Text></View>
                    </View>
                    <Text style={styles.emptyTxt}>No work anniversaries this month</Text>
                </View>

                {/* On Leave / Remote */}
                <View style={{ flexDirection: 'row', gap: SPACING.md }}>
                    <View style={[styles.card, { flex: 1 }, SHADOW.sm]}>
                        <Text style={styles.cardTitle}>👥  On Leave</Text>
                        {dashData.onLeave.length === 0
                            ? <Text style={styles.emptyTxt}>Everyone is working!</Text>
                            : dashData.onLeave.map((p, i) => <Text key={i} style={styles.personName}>{p.name}</Text>)
                        }
                    </View>
                    <View style={[styles.card, { flex: 1 }, SHADOW.sm]}>
                        <Text style={styles.cardTitle}>🏠  Remote</Text>
                        {dashData.workingRemotely.length === 0
                            ? <Text style={styles.emptyTxt}>Everyone at office!</Text>
                            : dashData.workingRemotely.map((p, i) => <Text key={i} style={styles.personName}>{p.name}</Text>)
                        }
                    </View>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bgLight },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bgLight },
    scroll: { padding: SPACING.lg, paddingBottom: 100 },
    heroBanner: { backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, padding: SPACING.xxl, marginBottom: SPACING.lg, overflow: 'hidden', position: 'relative', paddingTop: SPACING.xxl + 6 },
    heroAvatarBtn: { position: 'absolute', top: SPACING.lg, right: SPACING.lg, zIndex: 10 },
    heroAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.25)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
    heroAvatarText: { color: COLORS.white, fontWeight: '700', fontSize: 16 },
    paintIconWrap: { position: 'absolute', right: -16, bottom: -16, opacity: 0.1 },
    paintIcon: { fontSize: 96 },
    heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '500', marginBottom: 4 },
    heroTitle: { color: COLORS.white, fontSize: 26, fontWeight: '700' },
    heroDate: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginTop: SPACING.sm },
    card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.lg, borderWidth: 1, borderColor: COLORS.border },
    clockCard: { alignItems: 'center' },
    clockDateText: { color: COLORS.textMuted, fontSize: 13, fontWeight: '500', marginBottom: 4 },
    clockTime: { fontSize: 42, fontWeight: '700', color: COLORS.textPrimary, letterSpacing: -1 },
    clockStatus: { fontSize: 11, color: COLORS.textMuted, marginTop: 4, textTransform: 'uppercase', letterSpacing: 1 },
    clockSessions: { fontSize: 12, color: COLORS.textSecondary, marginTop: 6 },
    clockBtns: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.lg, width: '100%' },
    clockBtn: { flex: 1, paddingVertical: 14, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
    btnIn: { backgroundColor: '#16a34a' },
    btnOut: { backgroundColor: '#dc2626' },
    btnDisabled: { backgroundColor: COLORS.border },
    clockBtnTxt: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
    statsRow: { marginBottom: SPACING.lg },
    statsContent: { gap: SPACING.md, paddingRight: SPACING.lg },
    statCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, minWidth: 140, borderWidth: 1, borderColor: COLORS.border, gap: SPACING.sm },
    statIconBg: { width: 40, height: 40, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
    statIcon: { fontSize: 20 },
    statValue: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary },
    statLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '500' },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
    cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
    badge: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.full, paddingHorizontal: SPACING.sm, paddingVertical: 3 },
    badgeTxt: { color: COLORS.primary, fontSize: 11, fontWeight: '700' },
    bRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md },
    bName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
    bDate: { fontSize: 12, color: COLORS.textMuted },
    emptyTxt: { fontSize: 13, color: COLORS.textMuted },
    personName: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4 },
    avatar: { backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
    avatarText: { color: COLORS.white, fontWeight: '700' },
});
