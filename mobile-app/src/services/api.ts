import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
const TOKEN_KEY = 'dhwaara_token';

export const apiService = {
    async getToken(): Promise<string | null> {
        return SecureStore.getItemAsync(TOKEN_KEY);
    },

    async setToken(token: string) {
        await SecureStore.setItemAsync(TOKEN_KEY, token);
    },

    async clearToken() {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
    },

    async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
        const token = await this.getToken();
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            ...(options.headers as Record<string, string>),
        };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const response = await fetch(`${BASE_URL}${endpoint}`, {
            ...options,
            headers,
            credentials: 'include',
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(error.error || `HTTP ${response.status}`);
        }
        return response.json();
    },

    get<T>(endpoint: string) { return this.request<T>(endpoint); },
    post<T>(endpoint: string, body: unknown) {
        return this.request<T>(endpoint, { method: 'POST', body: JSON.stringify(body) });
    },
    patch<T>(endpoint: string, body: unknown) {
        return this.request<T>(endpoint, { method: 'PATCH', body: JSON.stringify(body) });
    },
    delete<T>(endpoint: string) {
        return this.request<T>(endpoint, { method: 'DELETE' });
    },

    getDashboard: () => apiService.get('/api/dashboard'),
    getAnnouncements: () => apiService.get('/api/announcements'),
    getHolidays: () => apiService.get('/api/holidays'),
    getCurrentAttendance: () => apiService.get('/api/attendance/current'),
    getAttendanceLogs: (limit = 60) => apiService.get(`/api/attendance?limit=${limit}`),
    getAttendanceStats: (period = 'month') => apiService.get(`/api/attendance/stats?period=${period}`),
    clockAction: (action: 'clock-in' | 'clock-out', latitude?: number, longitude?: number) =>
        apiService.post('/api/attendance', { action, latitude, longitude }),
    getLeaves: (status?: string) =>
        apiService.get(`/api/leaves${status && status !== 'all' ? `?status=${status}` : ''}`),
    getLeaveBalance: () => apiService.get('/api/leaves/balance'),
    submitLeave: (data: object) => apiService.post('/api/leaves', data),
    reviewLeave: (id: string, status: 'approved' | 'rejected', reviewNotes?: string) =>
        apiService.patch(`/api/leaves/${id}`, { status, reviewNotes }),
    getTeam: () => apiService.get('/api/team'),
    getTeamMember: (id: string) => apiService.get(`/api/team/${id}`),
    getTasks: () => apiService.get('/api/tasks'),
    createTask: (data: object) => apiService.post('/api/tasks', data),
    updateTask: (id: string, data: object) => apiService.patch(`/api/tasks/${id}`, data),
    deleteTask: (id: string) => apiService.delete(`/api/tasks/${id}`),
    search: (q: string) => apiService.get(`/api/search?q=${encodeURIComponent(q)}`),
    createEmployee: (data: object) => apiService.post('/api/admin/create-employee', data),
    addHoliday: (data: object) => apiService.post('/api/holidays', data),
    deleteHoliday: (id: string) => apiService.delete(`/api/holidays?id=${id}`),
};
