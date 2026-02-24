import {
    format,
    formatDistanceToNow,
    startOfWeek,
    endOfWeek,
    startOfMonth,
    endOfMonth,
    isToday,
    isThisWeek,
    startOfDay,
} from 'date-fns';

export function formatDate(date: Date | string): string {
    return format(new Date(date), 'MMM dd, yyyy');
}

export function formatTime(date: Date | string): string {
    return format(new Date(date), 'hh:mm a');
}

export function getRelativeTime(date: Date | string): string {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function calculateHours(clockIn: Date | string, clockOut: Date | string): number {
    const start = new Date(clockIn).getTime();
    const end = new Date(clockOut).getTime();
    return Math.round(((end - start) / (1000 * 60 * 60)) * 100) / 100;
}

export function formatDuration(hours: number): string {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
}

export function isOnTime(clockInTime: Date | string): boolean {
    const clockIn = new Date(clockInTime);
    const hours = clockIn.getHours();
    const minutes = clockIn.getMinutes();
    return hours < 9 || (hours === 9 && minutes <= 30);
}

export function getAttendanceStatus(clockIn?: Date | string, clockOut?: Date | string): string {
    if (!clockIn) return 'absent';
    if (!clockOut) return 'working';
    const hours = calculateHours(clockIn, clockOut);
    if (hours >= 7) return 'present';
    if (hours >= 4) return 'half-day';
    return 'present';
}

export function getCurrentWeekRange(): { start: Date; end: Date } {
    const now = new Date();
    return {
        start: startOfWeek(now, { weekStartsOn: 1 }), // Monday
        end: endOfWeek(now, { weekStartsOn: 1 }), // Sunday
    };
}

export function getCurrentMonthRange(): { start: Date; end: Date } {
    const now = new Date();
    return {
        start: startOfMonth(now),
        end: endOfMonth(now),
    };
}

export function isDateToday(date: Date | string): boolean {
    return isToday(new Date(date));
}

export function isDateThisWeek(date: Date | string): boolean {
    return isThisWeek(new Date(date), { weekStartsOn: 1 });
}

export function getInitials(name: string): string {
    return name
        .split(' ')
        .map((part) => part.charAt(0))
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

export function getAvatarColor(name: string): string {
    const colors = [
        'from-amber-400 to-amber-600',
        'from-blue-400 to-blue-600',
        'from-green-400 to-green-600',
        'from-purple-400 to-purple-600',
        'from-red-400 to-red-600',
        'from-teal-400 to-teal-600',
        'from-pink-400 to-pink-600',
        'from-indigo-400 to-indigo-600',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

export function normalizeDate(date: Date | string): Date {
    return startOfDay(new Date(date));
}

export function getToday(): Date {
    return startOfDay(new Date());
}
