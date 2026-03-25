import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

interface ProfileData {
    name: string;
    email: string;
    role: string;
    employeeId: string;
    phone?: string;
    department?: string;
    designation?: string;
    dateOfBirth?: string;
    joinDate?: string;
}

function formatDate(dateStr?: string): string {
    if (!dateStr) return '—';
    try {
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric',
        });
    } catch { return '—'; }
}

function getInitials(name?: string): string {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

interface FieldRowProps {
    label: string;
    value: string;
    onChangeText?: (t: string) => void;
    editable?: boolean;
    keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
    placeholder?: string;
}

function FieldRow({ label, value, onChangeText, editable = false, keyboardType = 'default', placeholder }: FieldRowProps) {
    return (
        <View style={fieldStyles.group}>
            <Text style={fieldStyles.label}>{label}</Text>
            <TextInput
                style={[fieldStyles.input, !editable && fieldStyles.inputReadOnly]}
                value={value}
                onChangeText={onChangeText}
                editable={editable}
                keyboardType={keyboardType}
                placeholder={placeholder ?? '—'}
                placeholderTextColor="#94a3b8"
            />
        </View>
    );
}

const fieldStyles = StyleSheet.create({
    group: { marginBottom: SPACING.md },
    label: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 6, letterSpacing: 0.3 },
    input: {
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: RADIUS.md,
        paddingHorizontal: SPACING.md,
        paddingVertical: 12,
        fontSize: 15,
        color: '#0f172a',
        backgroundColor: COLORS.white,
    },
    inputReadOnly: {
        backgroundColor: '#f1f5f9',
        color: '#64748b',
    },
});

export default function ProfileScreen({ onClose }: { onClose?: () => void }) {
    const { user, updateUser, logout } = useAuth();
    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const { user: data } = await apiService.get<{ user: ProfileData }>('/api/user/profile');
            setProfile(data);
            setName(data.name);
            setPhone(data.phone ?? '');
        } catch (e: any) {
            setError(e.message ?? 'Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setError('');
        setSuccess('');
        if (!name.trim()) {
            setError('Name cannot be empty');
            return;
        }
        setSaving(true);
        try {
            const { user: updated } = await apiService.patch<{ user: any }>('/api/user/profile', {
                name: name.trim(),
                phone: phone.trim(),
            });
            setProfile(prev => prev ? { ...prev, name: updated.name, phone: updated.phone } : null);
            updateUser({ ...(user as any), name: updated.name });
            setSuccess('Profile updated successfully!');
        } catch (e: any) {
            setError(e.message ?? 'Failed to save changes');
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = () => {
        Alert.alert('Logout', 'Are you sure you want to logout?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Logout', style: 'destructive', onPress: logout },
        ]);
    };

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    const initials = getInitials(profile?.name ?? user?.name);
    const roleLabel = (profile?.role ?? user?.role ?? 'employee');
    const isAdmin = roleLabel === 'admin';

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
            {/* Header */}
            <View style={styles.header}>
                {onClose && (
                    <TouchableOpacity onPress={onClose} style={styles.backBtn}>
                        <Text style={styles.backIcon}>✕</Text>
                    </TouchableOpacity>
                )}
                <Text style={styles.headerTitle}>My Profile</Text>
                <View style={{ width: 36 }} />
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Hero Card */}
                    <View style={[styles.heroCard, SHADOW.sm]}>
                        {/* Avatar */}
                        <View style={styles.avatarWrap}>
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>{initials}</Text>
                            </View>
                        </View>
                        <TouchableOpacity style={{ marginBottom: SPACING.sm }}>
                            <Text style={styles.changePhoto}>📷  Change Photo</Text>
                        </TouchableOpacity>
                        <Text style={styles.heroName}>{profile?.name ?? user?.name}</Text>
                        {/* Role badge */}
                        <View style={[styles.roleBadge, isAdmin ? styles.roleBadgeAdmin : styles.roleBadgeEmployee]}>
                            <Text style={[styles.roleBadgeText, isAdmin ? styles.roleBadgeTextAdmin : styles.roleBadgeTextEmployee]}>
                                {roleLabel.charAt(0).toUpperCase() + roleLabel.slice(1)}
                            </Text>
                        </View>
                        {/* Meta pills */}
                        <View style={styles.metaRow}>
                            <Text style={styles.metaText}>✉️  {profile?.email ?? user?.email}</Text>
                        </View>
                        <View style={styles.metaRow}>
                            <Text style={styles.metaText}>🪪  {profile?.employeeId ?? user?.employeeId ?? '—'}</Text>
                        </View>
                    </View>

                    {/* Error/success banners */}
                    {!!error && (
                        <View style={styles.errorBox}>
                            <Text style={styles.errorText}>⚠️  {error}</Text>
                        </View>
                    )}
                    {!!success && (
                        <View style={styles.successBox}>
                            <Text style={styles.successText}>✅  {success}</Text>
                        </View>
                    )}

                    {/* Personal Information */}
                    <View style={styles.sectionCard}>
                        <Text style={styles.sectionTitle}>Personal Information</Text>
                        <FieldRow
                            label="Full Name"
                            value={name}
                            onChangeText={setName}
                            editable
                            placeholder="Your full name"
                        />
                        <FieldRow
                            label="Phone"
                            value={phone}
                            onChangeText={setPhone}
                            editable
                            keyboardType="phone-pad"
                            placeholder="Your phone number"
                        />
                        <FieldRow label="Email" value={profile?.email ?? ''} editable={false} />
                        <FieldRow label="Department" value={profile?.department ?? '—'} editable={false} />
                        <FieldRow label="Designation" value={profile?.designation ?? '—'} editable={false} />
                        <FieldRow label="Date of Birth" value={formatDate(profile?.dateOfBirth)} editable={false} />
                        <FieldRow label="Join Date" value={formatDate(profile?.joinDate)} editable={false} />
                    </View>

                    {/* Security */}
                    <View style={styles.sectionCard}>
                        <Text style={styles.sectionTitle}>Security</Text>
                        <TouchableOpacity style={styles.securityRow} activeOpacity={0.7}>
                            <View style={styles.securityLeft}>
                                <Text style={styles.securityIcon}>🔒</Text>
                                <Text style={styles.securityLabel}>Change Password</Text>
                            </View>
                            <Text style={styles.chevron}>›</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Logout */}
                    <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
                        <Text style={styles.logoutText}>Sign Out</Text>
                    </TouchableOpacity>

                    <View style={{ height: 100 }} />
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Save Button */}
            <View style={styles.saveWrap}>
                <TouchableOpacity
                    style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                    onPress={handleSave}
                    disabled={saving}
                    activeOpacity={0.9}
                >
                    {saving ? (
                        <ActivityIndicator color={COLORS.white} />
                    ) : (
                        <Text style={styles.saveBtnText}>💾  Save Changes</Text>
                    )}
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#f8f7f5' },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8f7f5' },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.md,
        backgroundColor: COLORS.white,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    backIcon: { fontSize: 18, color: '#475569' },
    headerTitle: { fontSize: 17, fontWeight: '700', color: '#0f172a' },

    scroll: { padding: SPACING.lg },

    // Hero card
    heroCard: {
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.xl,
        padding: SPACING.xl,
        alignItems: 'center',
        marginBottom: SPACING.lg,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    avatarWrap: { marginBottom: SPACING.sm },
    avatar: {
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    avatarText: { fontSize: 36, fontWeight: '700', color: COLORS.white },
    changePhoto: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
    heroName: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginBottom: SPACING.sm },

    roleBadge: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: RADIUS.full, marginBottom: SPACING.md },
    roleBadgeEmployee: { backgroundColor: '#f1f5f9' },
    roleBadgeAdmin: { backgroundColor: `${COLORS.primary}20` },
    roleBadgeText: { fontSize: 13, fontWeight: '600' },
    roleBadgeTextEmployee: { color: '#475569' },
    roleBadgeTextAdmin: { color: COLORS.primary },

    metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    metaText: { fontSize: 13, color: '#64748b' },

    // Sections
    sectionCard: {
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.xl,
        padding: SPACING.lg,
        marginBottom: SPACING.lg,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#64748b',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginBottom: SPACING.lg,
    },

    // Security row
    securityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: SPACING.sm,
    },
    securityLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
    securityIcon: { fontSize: 18 },
    securityLabel: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
    chevron: { fontSize: 22, color: '#94a3b8' },

    // Logout
    logoutBtn: {
        backgroundColor: '#fee2e2',
        borderRadius: RADIUS.lg,
        paddingVertical: 14,
        alignItems: 'center',
        marginBottom: SPACING.lg,
        borderWidth: 1,
        borderColor: '#fca5a5',
    },
    logoutText: { color: '#dc2626', fontWeight: '700', fontSize: 15 },

    // Error/success
    errorBox: {
        backgroundColor: '#fee2e2', borderWidth: 1, borderColor: '#fca5a5',
        borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md,
    },
    errorText: { color: '#dc2626', fontSize: 13 },
    successBox: {
        backgroundColor: '#dcfce7', borderWidth: 1, borderColor: '#86efac',
        borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md,
    },
    successText: { color: '#16a34a', fontSize: 13 },

    // Save button (sticky bottom)
    saveWrap: {
        position: 'absolute',
        bottom: 0, left: 0, right: 0,
        padding: SPACING.lg,
        backgroundColor: COLORS.white,
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0',
    },
    saveBtn: {
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.lg,
        paddingVertical: 16,
        alignItems: 'center',
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 6,
    },
    saveBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 16 },
});
