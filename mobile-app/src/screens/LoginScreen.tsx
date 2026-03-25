import React, { useState } from 'react';
import {
    ActivityIndicator,
    Image,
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
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

export default function LoginScreen() {
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        setError('');
        if (!email.trim() || !password.trim()) {
            setError('Please enter your email and password.');
            return;
        }
        setLoading(true);
        try {
            await login(email.trim().toLowerCase(), password);
        } catch (e: any) {
            setError(e.message ?? 'Invalid credentials. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safe}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Card */}
                    <View style={[styles.card, SHADOW.md]}>

                        {/* Brand Header */}
                        <View style={styles.brandHeader}>
                            <View style={styles.iconCircle}>
                                <Text style={styles.iconEmoji}>🏛️</Text>
                            </View>
                            <Text style={styles.brandName}>Dhwaara Interiors</Text>
                        </View>

                        {/* Hero image */}
                        <View style={styles.heroImageWrap}>
                            <Image
                                source={{ uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAfo-TWvuNfWB4aaqTWwH5q0qPWIdFY4QIX2cNJjrFNUxzgS8XTw-qA61DfzNAxdybi3SveS_ymL0BaU_zzK5_28LuLpsMttVY5FOVeCzUQZjRaqbefJUpJ3GHWMspbva7atYKxBneo9AK73iYhA5ia1HuB8heZ009yLd2A10SItTAgrntpH0e5g73oJXmU5Ed2e3pWQ4TvqjzMLtqWGPsoJTffw8fa5l8_ilFbZLtROKbk3XGxjDU3XCfOi3-u-caue8sBiUJ8fq0' }}
                                style={styles.heroImage}
                                resizeMode="cover"
                            />
                        </View>

                        {/* Form */}
                        <View style={styles.form}>
                            <Text style={styles.signInTitle}>Sign In</Text>
                            <Text style={styles.signInSubtitle}>Access your employee portal</Text>

                            {/* Email */}
                            <View style={styles.fieldGroup}>
                                <Text style={styles.label}>Email Address</Text>
                                <View style={styles.inputRow}>
                                    <Text style={styles.inputIcon}>✉️</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={email}
                                        onChangeText={setEmail}
                                        placeholder="email@dhwaara.com"
                                        placeholderTextColor="#94a3b8"
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                    />
                                </View>
                            </View>

                            {/* Password */}
                            <View style={styles.fieldGroup}>
                                <Text style={styles.label}>Password</Text>
                                <View style={styles.inputRow}>
                                    <Text style={styles.inputIcon}>🔒</Text>
                                    <TextInput
                                        style={[styles.input, { flex: 1 }]}
                                        value={password}
                                        onChangeText={setPassword}
                                        placeholder="••••••••"
                                        placeholderTextColor="#94a3b8"
                                        secureTextEntry={!showPassword}
                                    />
                                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
                                        <Text style={styles.inputIcon}>{showPassword ? '🙈' : '👁️'}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* Error */}
                            {!!error && (
                                <View style={styles.errorBox}>
                                    <Text style={styles.errorText}>⚠️  {error}</Text>
                                </View>
                            )}

                            {/* Sign In button */}
                            <TouchableOpacity
                                style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
                                onPress={handleLogin}
                                disabled={loading}
                                activeOpacity={0.9}
                            >
                                {loading ? (
                                    <ActivityIndicator color={COLORS.white} />
                                ) : (
                                    <Text style={styles.primaryBtnText}>Sign In</Text>
                                )}
                            </TouchableOpacity>

                            {/* Contact admin */}
                            <View style={styles.footer}>
                                <Text style={styles.footerText}>Need help? </Text>
                                <Text style={styles.footerLink}>Contact Admin</Text>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#f8f7f5' },
    scroll: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg, paddingVertical: SPACING.xxl },

    card: {
        backgroundColor: COLORS.white,
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: 'rgba(219,119,6,0.10)',
        overflow: 'hidden',
    },

    // Brand header
    brandHeader: { alignItems: 'center', paddingTop: SPACING.xxxl, paddingBottom: SPACING.xl, paddingHorizontal: SPACING.xl },
    iconCircle: {
        backgroundColor: 'rgba(219,119,6,0.10)',
        width: 72,
        height: 72,
        borderRadius: 36,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: SPACING.md,
    },
    iconEmoji: { fontSize: 36 },
    brandName: { fontSize: 22, fontWeight: '700', color: '#0f172a', letterSpacing: -0.3 },

    // Hero image
    heroImageWrap: { paddingHorizontal: SPACING.xl },
    heroImage: { width: '100%', height: 160, borderRadius: RADIUS.lg },

    // Form
    form: { padding: SPACING.xxl },
    signInTitle: { fontSize: 28, fontWeight: '700', color: '#0f172a', textAlign: 'center', marginBottom: 6 },
    signInSubtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: SPACING.xxl },

    fieldGroup: { marginBottom: SPACING.lg },
    label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 8, paddingLeft: 4 },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8f7f5',
        borderWidth: 1,
        borderColor: 'rgba(219,119,6,0.10)',
        borderRadius: RADIUS.lg,
        paddingHorizontal: SPACING.md,
        paddingVertical: 12,
        gap: SPACING.sm,
    },
    inputIcon: { fontSize: 18 },
    input: { flex: 1, fontSize: 15, color: '#0f172a' },

    errorBox: {
        backgroundColor: '#fee2e2',
        borderWidth: 1,
        borderColor: '#fca5a5',
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        marginBottom: SPACING.md,
    },
    errorText: { color: '#dc2626', fontSize: 13 },

    primaryBtn: {
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.lg,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: SPACING.sm,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 6,
    },
    primaryBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 16, letterSpacing: 0.3 },

    footer: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.xl },
    footerText: { fontSize: 13, color: '#64748b' },
    footerLink: { fontSize: 13, color: COLORS.primary, fontWeight: '700' },
});
