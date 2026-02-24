'use client';

import { TrendingUp } from 'lucide-react';

export default function PerformancePage() {
    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold text-slate-900 mb-6">Performance</h1>
            <div className="bg-white rounded-xl shadow p-12 text-center">
                <TrendingUp size={48} className="mx-auto mb-4 opacity-30" />
                <p className="text-slate-600">Performance tracking coming soon</p>
            </div>
        </div>
    );
}
