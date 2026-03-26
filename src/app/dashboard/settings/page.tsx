'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { Save, Camera, User } from 'lucide-react';

export default function SettingsPage() {
    const { data: session, update } = useSession();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [form, setForm] = useState({
        name: '', phone: '', location: '', businessUnit: '',
        about: '', jobLove: '', hobbies: '', profilePicture: '',
    });
    const [preview, setPreview]   = useState('');
    const [loading, setLoading]   = useState(true);
    const [saving, setSaving]     = useState(false);
    const [success, setSuccess]   = useState('');
    const [error, setError]       = useState('');

    /* Load profile on mount */
    useEffect(() => {
        async function loadProfile() {
            try {
                const res = await fetch('/api/user/profile');
                if (res.ok) {
                    const { user } = await res.json();
                    setForm({
                        name: user.name || '',
                        phone: user.phone || '',
                        location: user.location || '',
                        businessUnit: user.businessUnit || '',
                        about: user.about || '',
                        jobLove: user.jobLove || '',
                        hobbies: user.hobbies || '',
                        profilePicture: user.profilePicture || '',
                    });
                    setPreview(user.profilePicture || '');
                }
            } catch (e) { console.error(e); }
            finally { setLoading(false); }
        }
        loadProfile();
    }, []);

    /* Photo pick */
    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { setError('Image must be under 2 MB'); return; }
        const reader = new FileReader();
        reader.onload = ev => {
            const dataUrl = ev.target?.result as string;
            setPreview(dataUrl);
            setForm(f => ({ ...f, profilePicture: dataUrl }));
        };
        reader.readAsDataURL(file);
    };

    /* Submit */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(''); setSuccess(''); setSaving(true);
        try {
            const res = await fetch('/api/user/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (res.ok) {
                setSuccess('Profile updated successfully!');
                // Refresh next-auth session so name / avatar update in the nav
                await update({ name: form.name });
            } else {
                setError(data.error || 'Failed to update profile');
            }
        } catch { setError('Network error — please try again'); }
        finally { setSaving(false); }
    };

    if (loading) return <div className="p-6 text-slate-500">Loading…</div>;

    const initials = form.name.charAt(0).toUpperCase() || '?';

    return (
        <div className="p-6 max-w-3xl">
            <h1 className="text-2xl font-bold text-slate-900 mb-6">Edit Profile</h1>

            <form onSubmit={handleSubmit} className="space-y-6">

                {/* ── Photo + name header ── */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 flex items-center gap-6">
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                        <div className="w-20 h-20 rounded-full overflow-hidden bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center border-2 border-white shadow">
                            {preview
                                ? <img src={preview} alt="Profile" className="w-full h-full object-cover" />
                                : <span className="text-white text-3xl font-bold">{initials}</span>}
                        </div>
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="absolute bottom-0 right-0 w-7 h-7 bg-amber-600 rounded-full flex items-center justify-center border-2 border-white hover:bg-amber-700 transition"
                            title="Upload photo"
                        >
                            <Camera size={13} className="text-white" />
                        </button>
                        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                    </div>

                    <div className="flex-1 space-y-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name *</label>
                            <input type="text" value={form.name} required
                                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                                <input type="email" value={(session?.user?.email) || ''} disabled
                                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-400" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Employee ID</label>
                                <input type="text" value={(session?.user as any)?.employeeId || ''} disabled
                                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-400" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Contact & Work info ── */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                    <h2 className="text-sm font-bold text-slate-700 mb-4">Contact &amp; Work Info</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            { key: 'phone',        label: 'Phone Number',   type: 'tel',  placeholder: '+91 XXXXX XXXXX' },
                            { key: 'location',     label: 'Location',       type: 'text', placeholder: 'City, e.g. Hyderabad', disabled: true },
                            { key: 'businessUnit', label: 'Business Unit',  type: 'text', placeholder: 'e.g. Dhwaara Interiors', disabled: true },
                        ].map(f => (
                            <div key={f.key}>
                                <label className="block text-xs font-medium text-slate-600 mb-1">{f.label}</label>
                                <input type={f.type} placeholder={f.placeholder}
                                    value={(form as any)[f.key]}
                                    onChange={e => !f.disabled && setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                                    disabled={f.disabled}
                                    className={`w-full border border-slate-200 rounded-lg px-3 py-2 text-sm ${f.disabled ? 'bg-slate-50 text-slate-400' : 'focus:ring-2 focus:ring-amber-500 outline-none'}`} />
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── About / Bio section ── */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                    <h2 className="text-sm font-bold text-slate-700 mb-4">About</h2>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">About me</label>
                            <textarea rows={3} placeholder="Write a short bio about yourself…"
                                value={form.about}
                                onChange={e => setForm(f => ({ ...f, about: e.target.value }))}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none resize-none" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">What I love about my job?</label>
                            <textarea rows={2} placeholder="Describe what excites you about your work…"
                                value={form.jobLove}
                                onChange={e => setForm(f => ({ ...f, jobLove: e.target.value }))}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none resize-none" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">My interests and hobbies</label>
                            <textarea rows={2} placeholder="Share your hobbies and interests…"
                                value={form.hobbies}
                                onChange={e => setForm(f => ({ ...f, hobbies: e.target.value }))}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none resize-none" />
                        </div>
                    </div>
                </div>

                {/* Feedback */}
                {success && <div className="bg-green-50 border border-green-100 text-green-700 text-sm rounded-lg px-4 py-3">{success}</div>}
                {error   && <div className="bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg px-4 py-3">{error}</div>}

                <button type="submit" disabled={saving}
                    className="w-full flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-medium py-2.5 rounded-xl transition disabled:opacity-60">
                    <Save size={17} />
                    {saving ? 'Saving…' : 'Save Changes'}
                </button>
            </form>
        </div>
    );
}
