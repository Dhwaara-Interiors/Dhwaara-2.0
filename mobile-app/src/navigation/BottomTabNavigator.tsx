import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import DashboardHomeScreen from '../screens/DashboardHomeScreen';
import AttendanceScreen from '../screens/AttendanceScreen';
import TeamScreen from '../screens/TeamScreen';
import InboxScreen from '../screens/InboxScreen';
import TasksScreen from '../screens/TasksScreen';

const Tab = createBottomTabNavigator();

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
    return (
        <View style={{ alignItems: 'center', gap: 2 }}>
            <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>
            <Text style={{ fontSize: 10, fontWeight: focused ? '700' : '500', color: focused ? COLORS.primary : COLORS.textMuted }}>
                {label}
            </Text>
        </View>
    );
}

export default function BottomTabNavigator() {
    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarStyle: {
                    backgroundColor: 'rgba(255,255,255,0.97)',
                    borderTopColor: COLORS.border,
                    borderTopWidth: 1,
                    paddingBottom: 8,
                    paddingTop: 8,
                    height: 68,
                },
            }}
        >
            <Tab.Screen name="Home" component={DashboardHomeScreen}
                options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" label="Home" focused={focused} /> }} />
            <Tab.Screen name="Me" component={AttendanceScreen}
                options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="👤" label="Me" focused={focused} /> }} />
            <Tab.Screen name="Team" component={TeamScreen}
                options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="👥" label="Team" focused={focused} /> }} />
            <Tab.Screen name="Inbox" component={InboxScreen}
                options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="📬" label="Inbox" focused={focused} /> }} />
            <Tab.Screen name="Tasks" component={TasksScreen}
                options={{ tabBarIcon: ({ focused }) => <TabIcon emoji="📋" label="Tasks" focused={focused} /> }} />
        </Tab.Navigator>
    );
}
