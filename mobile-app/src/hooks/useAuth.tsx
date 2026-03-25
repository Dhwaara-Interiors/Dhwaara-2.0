import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { User } from '../types';

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    token: string | null;
    login: (email: string, password: string) => Promise<{ mustChangePassword?: boolean }>;
    logout: () => Promise<void>;
    updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                const storedToken = await SecureStore.getItemAsync('dhwaara_token');
                const storedUser = await SecureStore.getItemAsync('dhwaara_user');
                if (storedToken && storedUser) {
                    setToken(storedToken);
                    setUser(JSON.parse(storedUser));
                }
            } catch {
                // ignore
            } finally {
                setIsLoading(false);
            }
        })();
    }, []);

    const login = async (email: string, password: string) => {
        const res = await fetch(`${BASE_URL}/api/auth/mobile-login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.error || 'Login failed');
        }

        const { user: userData, token: authToken } = data;
        await SecureStore.setItemAsync('dhwaara_token', authToken);
        await SecureStore.setItemAsync('dhwaara_user', JSON.stringify(userData));
        setToken(authToken);
        setUser(userData);
        return { mustChangePassword: userData.mustChangePassword };
    };

    const logout = async () => {
        await SecureStore.deleteItemAsync('dhwaara_token');
        await SecureStore.deleteItemAsync('dhwaara_user');
        setToken(null);
        setUser(null);
    };

    const updateUser = (updatedUser: User) => {
        setUser(updatedUser);
        SecureStore.setItemAsync('dhwaara_user', JSON.stringify(updatedUser));
    };

    return (
        <AuthContext.Provider value={{ user, isLoading, isAuthenticated: !!user && !!token, token, login, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
