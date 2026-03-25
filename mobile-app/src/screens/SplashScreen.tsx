import React, { useEffect, useRef } from 'react';
import {
    Animated,
    Dimensions,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOW, SPACING } from '../constants/theme';

const { width } = Dimensions.get('window');

export default function SplashScreen() {
    // Animated values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.85)).current;
    const progressAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Fade + scale in logo
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 600,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 60,
                friction: 8,
                useNativeDriver: true,
            }),
        ]).start();

        // Animate progress bar
        Animated.timing(progressAnim, {
            toValue: 1,
            duration: 2200,
            delay: 300,
            useNativeDriver: false,
        }).start();
    }, []);

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    return (
        <View style={styles.container}>
            {/* Decorative blobs */}
            <View style={[styles.blob, styles.blobTopLeft]} />
            <View style={[styles.blob, styles.blobBottomRight]} />

            {/* Center content */}
            <Animated.View
                style={[styles.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}
            >
                {/* Logo card */}
                <View style={[styles.logoCard, SHADOW.md]}>
                    <Text style={styles.logoIcon}>🏛️</Text>
                </View>

                {/* Headline */}
                <View style={styles.textBlock}>
                    <Text style={styles.appName}>Dhwaara Interiors</Text>
                    <Text style={styles.tagLine}>Employee Portal</Text>
                </View>

                {/* Progress bar */}
                <View style={styles.progressTrack}>
                    <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
                </View>
                <Text style={styles.initText}>INITIALISING</Text>
            </Animated.View>

            {/* Footer */}
            <SafeAreaView edges={['bottom']} style={styles.footer}>
                <Text style={styles.copyright}>© 2024 Dhwaara Interiors Private Limited</Text>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f7f5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Decorative blurred circles (approximated without blur)
    blob: {
        position: 'absolute',
        width: 320,
        height: 320,
        borderRadius: 160,
        backgroundColor: 'rgba(219,119,6,0.05)',
    },
    blobTopLeft: { top: -80, left: -80 },
    blobBottomRight: { bottom: -80, right: -80 },

    content: { alignItems: 'center', paddingHorizontal: SPACING.xxl },

    logoCard: {
        width: 96,
        height: 96,
        borderRadius: RADIUS.xl,
        backgroundColor: COLORS.white,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: SPACING.xxxl,
    },
    logoIcon: { fontSize: 48 },

    textBlock: { alignItems: 'center', marginBottom: 64 },
    appName: {
        fontSize: 36,
        fontWeight: '700',
        color: COLORS.primary,
        letterSpacing: -0.5,
        marginBottom: 6,
    },
    tagLine: {
        fontSize: 17,
        color: '#475569',
        fontWeight: '500',
        letterSpacing: 0.5,
    },

    progressTrack: {
        width: 192,
        height: 4,
        backgroundColor: '#e2e8f0',
        borderRadius: RADIUS.full,
        overflow: 'hidden',
        marginBottom: SPACING.md,
    },
    progressFill: {
        height: '100%',
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.full,
    },
    initText: {
        fontSize: 11,
        color: '#94a3b8',
        fontWeight: '600',
        letterSpacing: 3,
    },

    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
        paddingBottom: SPACING.xxl,
    },
    copyright: {
        fontSize: 11,
        color: '#94a3b8',
        fontWeight: '600',
        letterSpacing: 2,
        textTransform: 'uppercase',
    },
});
