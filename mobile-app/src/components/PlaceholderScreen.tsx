import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../constants/theme';

export function PlaceholderScreen({ title, emoji, message }: { title: string; emoji: string; message: string }) {
    return (
        <SafeAreaView style={styles.container}>
            <Text style={styles.title}>{title}</Text>
            <View style={styles.card}>
                <Text style={styles.emoji}>{emoji}</Text>
                <Text style={styles.message}>{message}</Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bgLight, padding: SPACING.lg },
    title: { fontSize: 28, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.xxl },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        padding: SPACING.xxxl,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    emoji: { fontSize: 48, marginBottom: SPACING.lg, opacity: 0.4 },
    message: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
});
