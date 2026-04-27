'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import {
    MapPin,
    Clock,
    Calendar,
    Briefcase,
    ChevronDown,
    ChevronUp,
    ArrowRight,
    CheckCircle,
    Star,
    Users,
    Zap,
    Award,
    Send,
    Phone,
    Mail,
    Globe,
    Linkedin,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Job {
    id: string;
    title: string;
    department: string;
    location: string;
    type: string;
    postedDate: string;
    salaryRange: string;
    color: string;
    icon: string;
    description: string;
    responsibilities: string[];
    requirements: string[];
    niceToHave: string[];
}

interface FormData {
    name: string;
    email: string;
    phone: string;
    role: string;
    experience: string;
    coverLetter: string;
    linkedinUrl: string;
    portfolioUrl: string;
}

// ─── Jobs Data ────────────────────────────────────────────────────────────────

const jobs: Job[] = [
    {
        id: 'interior-designer',
        title: 'Interior Designer',
        department: 'Design',
        location: 'Hyderabad, Telangana',
        type: 'Full-time · On-site',
        postedDate: 'April 2026',
        salaryRange: 'As per market standards',
        color: '#8CA09B',
        icon: '🎨',
        description:
            'Join our creative studio and shape extraordinary living and commercial spaces. You will work end-to-end on residential and commercial projects — from concept ideation to final installation, translating client visions into stunning, functional realities.',
        responsibilities: [
            'Develop innovative design concepts aligned with client briefs and brand guidelines',
            'Create detailed AutoCAD drawings, elevations, sections, and 3D renders (SketchUp / 3ds Max)',
            'Prepare mood boards, material palettes, and visualisation decks for client presentations',
            'Select finishes, furniture, fixtures, lighting and soft furnishings within approved budgets',
            'Coordinate with contractors, vendors, and the site team for faithful execution',
            'Conduct regular site visits to verify design intent and quality standards',
            'Manage multiple projects simultaneously while meeting strict deadlines',
        ],
        requirements: [
            "Bachelor's degree in Interior Design, Architecture, or equivalent",
            '1+ years of hands-on interior design experience (residential or commercial)',
            'Strong proficiency in AutoCAD and SketchUp / 3ds Max',
            'Sound knowledge of materials, finishes, and construction methods',
            'Excellent client communication and presentation skills',
            'Keen eye for composition, colour, and spatial detail',
        ],
        niceToHave: [
            'Experience with Lumion, Enscape, or similar real-time rendering tools',
            'Portfolio of delivered residential or hospitality projects',
            'Knowledge of local vendor ecosystem in Hyderabad',
        ],
    },
    {
        id: 'site-engineer',
        title: 'Site Engineer',
        department: 'Engineering',
        location: 'Hyderabad, Telangana',
        type: 'Full-time · On-site',
        postedDate: 'April 2026',
        salaryRange: 'As per market standards',
        color: '#B08968',
        icon: '🏗️',
        description:
            "Be the bridge between design excellence and flawless execution. As Site Engineer you will oversee day-to-day operations at active interior project sites, ensuring every element is executed to spec, on time, and to Dhwaara's exacting quality standards.",
        responsibilities: [
            'Supervise day-to-day site activities and ensure smooth execution of interior works',
            'Monitor site progress and ensure work is completed per drawings, timelines, and quality standards',
            'Take accurate site measurements and coordinate with the design team for changes or updates',
            'Read and interpret drawings (layouts, elevations, details) and ensure correct implementation on site',
            'Coordinate with contractors, carpenters, electricians, and vendors for timely execution',
            'Track materials, manage site resources, ensure proper usage without wastage',
            'Maintain site diaries, progress reports, and photographic documentation',
        ],
        requirements: [
            "Diploma or Bachelor's degree in Civil Engineering, Architecture, or related field",
            '1+ years experience in interior design site supervision',
            'Proficiency in reading architectural and interior drawings',
            'Ability to coordinate multiple vendors and trades simultaneously',
            'Strong attention to detail and quality standards',
            'Can start immediately — comfortable working on-site',
        ],
        niceToHave: [
            'Prior experience in sustainable / green construction practices',
            'Knowledge of MEP coordination in interior projects',
            'Familiarity with project management tools',
        ],
    },
];

// ─── Stats ────────────────────────────────────────────────────────────────────

const stats = [
    { value: '50+', label: 'Projects Delivered', icon: Award },
    { value: '5+', label: 'Years of Excellence', icon: Star },
    { value: '100%', label: 'Client Satisfaction', icon: CheckCircle },
    { value: '2', label: 'Open Positions', icon: Briefcase },
];

// ─── Perks ────────────────────────────────────────────────────────────────────

const perks = [
    {
        icon: Star,
        title: 'Premium Projects',
        description:
            'Work on high-end villas, corporate offices, restaurants, and hospitality spaces across Hyderabad.',
        color: 'text-amber-600',
        bg: 'bg-amber-50',
    },
    {
        icon: Zap,
        title: 'Fast Career Growth',
        description:
            'Take real ownership from day one. With mentorship and visibility, your growth here is accelerated.',
        color: 'text-blue-600',
        bg: 'bg-blue-50',
    },
    {
        icon: Users,
        title: 'Collaborative Culture',
        description:
            'A tight-knit, passionate team that celebrates wins together and supports through every challenge.',
        color: 'text-green-600',
        bg: 'bg-green-50',
    },
    {
        icon: Award,
        title: 'Creative Freedom',
        description:
            'Your ideas matter here. Fresh design perspectives are actively encouraged and always valued.',
        color: 'text-purple-600',
        bg: 'bg-purple-50',
    },
];

// ─── Page Component ───────────────────────────────────────────────────────────

export default function CareersPage() {
    const [expandedJob, setExpandedJob] = useState<string | null>('interior-designer');
    const [activeJob, setActiveJob] = useState<Job | null>(null);
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState<FormData>({
        name: '',
        email: '',
        phone: '',
        role: '',
        experience: '',
        coverLetter: '',
        linkedinUrl: '',
        portfolioUrl: '',
    });

    const formRef = useRef<HTMLDivElement>(null);
    const jobsRef = useRef<HTMLDivElement>(null);

    function handleApply(job: Job) {
        setActiveJob(job);
        setFormData((prev) => ({ ...prev, role: job.title }));
        setSubmitted(false);
        setError('');
        setTimeout(() => {
            formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const res = await fetch('/api/careers/apply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            const data = await res.json();
            if (data.success) {
                setSubmitted(true);
                setFormData({
                    name: '',
                    email: '',
                    phone: '',
                    role: '',
                    experience: '',
                    coverLetter: '',
                    linkedinUrl: '',
                    portfolioUrl: '',
                });
            } else {
                setError(data.message || 'Something went wrong. Please try again.');
            }
        } catch {
            setError('Network error. Please check your connection and try again.');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#F2F2F2] font-sans">

            {/* ── NAVBAR ─────────────────────────────────────────────── */}
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <img
                            src="/dhwaara logo.PNG"
                            alt="Dhwaara Interiors"
                            className="h-10 w-auto object-contain"
                        />
                        <div className="hidden sm:block w-px h-6 bg-slate-200" />
                        <span className="hidden sm:block text-xs text-slate-500 uppercase tracking-widest font-medium">
                            Careers
                        </span>
                    </div>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => jobsRef.current?.scrollIntoView({ behavior: 'smooth' })}
                            className="hidden sm:block text-sm text-slate-600 hover:text-slate-900 font-medium transition"
                        >
                            Open Roles
                        </button>
                        <button
                            onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth' })}
                            className="bg-[#8CA09B] hover:bg-[#7a8e89] text-white text-sm font-medium px-5 py-2 rounded-lg transition flex items-center gap-2"
                        >
                            Apply Now
                            <ArrowRight size={16} />
                        </button>
                    </div>
                </div>
            </nav>

            {/* ── HERO ───────────────────────────────────────────────── */}
            <section
                className="relative overflow-hidden"
                style={{ minHeight: '520px' }}
            >
                {/* Background image with blur */}
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage: 'url(/hero-bg.png)',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        filter: 'blur(2px)',
                        transform: 'scale(1.05)',
                    }}
                />

                {/* Dark overlay for text readability */}
                <div className="absolute inset-0 bg-[#1a1a1a]/70" />

                {/* Amber accent glow */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-amber-600 opacity-10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#8CA09B] opacity-15 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

                <div className="relative max-w-7xl mx-auto px-6 py-20 flex flex-col lg:flex-row items-center gap-12">
                    {/* Left copy */}
                    <div className="flex-1">
                        <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 mb-6">
                            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                            <span className="text-white/80 text-xs font-medium tracking-wider uppercase">
                                2 Positions Open · Hyderabad
                            </span>
                        </div>
                        <h1 className="font-serif text-white text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
                            Build Spaces.<br />
                            <span className="text-amber-400">Build Careers.</span>
                        </h1>
                        <p className="text-slate-300 text-lg leading-relaxed mb-8 max-w-lg">
                            Dhwaara Interiors is Hyderabad's premier interior design studio. We craft
                            extraordinary spaces — and we're looking for passionate people to craft them with us.
                        </p>
                        <div className="flex flex-wrap gap-4">
                            <button
                                onClick={() => jobsRef.current?.scrollIntoView({ behavior: 'smooth' })}
                                className="bg-amber-600 hover:bg-amber-700 text-white font-medium px-6 py-3 rounded-lg transition flex items-center gap-2"
                            >
                                View Open Roles
                                <ArrowRight size={18} />
                            </button>
                            <button
                                onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth' })}
                                className="border border-white/30 hover:border-white/60 text-white font-medium px-6 py-3 rounded-lg transition"
                            >
                                Apply Directly
                            </button>
                        </div>
                    </div>

                    {/* Right stats card */}
                    <div className="w-full lg:w-auto lg:min-w-[320px]">
                        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6">
                            <p className="text-white/50 text-xs uppercase tracking-widest font-medium mb-4">
                                Studio at a Glance
                            </p>
                            <div className="grid grid-cols-2 gap-4">
                                {stats.map((stat) => (
                                    <div key={stat.label} className="text-center p-3 bg-white/5 rounded-xl">
                                        <div className="text-3xl font-bold text-white font-serif mb-1">
                                            {stat.value}
                                        </div>
                                        <div className="text-slate-400 text-xs leading-tight">
                                            {stat.label}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-3">
                                <img
                                    src="/dhwaara logo.PNG"
                                    alt="Dhwaara"
                                    className="h-8 w-auto object-contain opacity-60 invert"
                                />
                                <div>
                                    <p className="text-white text-xs font-medium">Dhwaara Designs PVT LTD</p>
                                    <p className="text-slate-400 text-xs">Hyderabad, Telangana</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── ABOUT STRIP ────────────────────────────────────────── */}
            <section className="bg-white border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-6 py-12">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                        <div className="lg:col-span-2">
                            <p className="text-xs uppercase tracking-widest text-[#8CA09B] font-semibold mb-3">
                                About Dhwaara Interiors
                            </p>
                            <h2 className="font-serif text-2xl md:text-3xl text-slate-900 font-bold mb-4">
                                Where Design Meets the Art of Living
                            </h2>
                            <p className="text-slate-600 leading-relaxed text-sm">
                                Founded with the belief that every space deserves extraordinary design, Dhwaara Interiors
                                has delivered 50+ premium residential, commercial, and hospitality projects across Hyderabad.
                                Our multidisciplinary team of designers, engineers, and craftspeople work in seamless harmony
                                — from concept sketches to on-site supervision. We don't just design, we build.
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { label: 'Residential', emoji: '🏠', count: '30+' },
                                { label: 'Commercial', emoji: '🏢', count: '15+' },
                                { label: 'Hospitality', emoji: '🏨', count: '5+' },
                                { label: 'Years Active', emoji: '📅', count: '5+' },
                            ].map((item) => (
                                <div key={item.label} className="bg-[#F2F2F2] rounded-xl p-4 text-center">
                                    <div className="text-2xl mb-1">{item.emoji}</div>
                                    <div className="font-serif font-bold text-slate-900 text-xl">{item.count}</div>
                                    <div className="text-xs text-slate-500 mt-0.5">{item.label}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* ── WHY JOIN US ────────────────────────────────────────── */}
            <section className="py-16 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-10">
                        <p className="text-xs uppercase tracking-widest text-[#8CA09B] font-semibold mb-2">
                            Why Dhwaara?
                        </p>
                        <h2 className="font-serif text-3xl md:text-4xl text-slate-900 font-bold">
                            Why Build Your Career Here
                        </h2>
                        <p className="text-slate-500 mt-3 max-w-xl mx-auto text-sm">
                            We invest in people who are passionate about beautiful spaces and proud of their craft.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {perks.map((perk) => (
                            <div
                                key={perk.title}
                                className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 hover:shadow-md transition group"
                            >
                                <div className={`w-12 h-12 ${perk.bg} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition`}>
                                    <perk.icon size={22} className={perk.color} />
                                </div>
                                <h3 className="font-serif font-bold text-slate-900 text-lg mb-2">{perk.title}</h3>
                                <p className="text-slate-500 text-sm leading-relaxed">{perk.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── OPEN POSITIONS ─────────────────────────────────────── */}
            <section className="py-8 px-6 pb-16" ref={jobsRef}>
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
                        <div>
                            <p className="text-xs uppercase tracking-widest text-[#8CA09B] font-semibold mb-2">
                                Open Roles
                            </p>
                            <h2 className="font-serif text-3xl md:text-4xl text-slate-900 font-bold">
                                Current Openings
                            </h2>
                            <p className="text-slate-500 text-sm mt-2">
                                Both roles are full-time, on-site in Hyderabad. Immediate joining preferred.
                            </p>
                        </div>
                        <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 rounded-full px-4 py-2 text-xs font-medium flex-shrink-0">
                            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                            Actively Hiring
                        </div>
                    </div>

                    <div className="space-y-4">
                        {jobs.map((job) => {
                            const isExpanded = expandedJob === job.id;
                            return (
                                <div
                                    key={job.id}
                                    className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden"
                                >
                                    {/* Job Header */}
                                    <div
                                        className="w-full text-left cursor-pointer"
                                        onClick={() => setExpandedJob(isExpanded ? null : job.id)}
                                    >
                                        <div className="p-6 flex items-start gap-4">
                                            <div
                                                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                                                style={{ background: `${job.color}20` }}
                                            >
                                                {job.icon}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex flex-wrap items-start justify-between gap-3">
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span
                                                                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                                                                style={{
                                                                    background: `${job.color}20`,
                                                                    color: job.color,
                                                                }}
                                                            >
                                                                {job.department}
                                                            </span>
                                                            <span className="text-xs text-slate-400">
                                                                Posted {job.postedDate}
                                                            </span>
                                                        </div>
                                                        <h3 className="font-serif text-xl font-bold text-slate-900">
                                                            {job.title}
                                                        </h3>
                                                        <div className="flex flex-wrap gap-4 mt-2">
                                                            <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                                                <MapPin size={13} />
                                                                {job.location}
                                                            </span>
                                                            <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                                                <Clock size={13} />
                                                                {job.type}
                                                            </span>
                                                            <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                                                <Briefcase size={13} />
                                                                {job.salaryRange}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-3 flex-shrink-0">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleApply(job);
                                                            }}
                                                            className="bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition flex items-center gap-2"
                                                        >
                                                            Apply Now
                                                            <ArrowRight size={14} />
                                                        </button>
                                                        <div className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50 transition flex-shrink-0">
                                                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Expanded Job Details */}
                                    {isExpanded && (
                                        <div className="border-t border-slate-100">
                                            <div className="p-6">
                                                {/* About the Role */}
                                                <div className="mb-6 p-5 bg-[#F2F2F2] rounded-xl">
                                                    <h4 className="font-semibold text-slate-900 text-sm mb-2 flex items-center gap-2">
                                                        <span
                                                            className="w-4 h-4 rounded-full"
                                                            style={{ background: job.color }}
                                                        />
                                                        About the Role
                                                    </h4>
                                                    <p className="text-slate-600 text-sm leading-relaxed">
                                                        {job.description}
                                                    </p>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                                    {/* Responsibilities */}
                                                    <div>
                                                        <h4 className="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
                                                            <CheckCircle size={15} className="text-[#8CA09B]" />
                                                            Key Responsibilities
                                                        </h4>
                                                        <ul className="space-y-2">
                                                            {job.responsibilities.map((r, i) => (
                                                                <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                                                                    <span className="text-[#8CA09B] mt-0.5 flex-shrink-0">›</span>
                                                                    {r}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>

                                                    {/* Requirements */}
                                                    <div>
                                                        <h4 className="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
                                                            <Star size={15} className="text-amber-500" />
                                                            Requirements
                                                        </h4>
                                                        <ul className="space-y-2">
                                                            {job.requirements.map((r, i) => (
                                                                <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                                                                    <span className="text-amber-500 mt-0.5 flex-shrink-0">›</span>
                                                                    {r}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>

                                                    {/* Nice to Have */}
                                                    <div>
                                                        <h4 className="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
                                                            <Zap size={15} className="text-purple-500" />
                                                            Nice to Have
                                                        </h4>
                                                        <ul className="space-y-2">
                                                            {job.niceToHave.map((r, i) => (
                                                                <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                                                                    <span className="text-purple-400 mt-0.5 flex-shrink-0">›</span>
                                                                    {r}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                        <div className="mt-6 p-4 border border-dashed border-slate-200 rounded-xl text-center">
                                                            <p className="text-xs text-slate-500 mb-3">
                                                                Think you'd be a great fit?
                                                            </p>
                                                            <button
                                                                onClick={() => handleApply(job)}
                                                                className="w-full bg-[#8CA09B] hover:bg-[#7a8e89] text-white text-sm font-medium py-2.5 rounded-lg transition flex items-center justify-center gap-2"
                                                            >
                                                                Apply for {job.title}
                                                                <ArrowRight size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ── INTERIOR DESIGN INSPIRATION BANNER ─────────────────── */}
            <section className="mx-6 mb-16 rounded-2xl overflow-hidden" style={{
                background: 'linear-gradient(135deg, #8CA09B 0%, #6b8178 100%)',
            }}>
                <div className="max-w-7xl mx-auto px-8 py-12 flex flex-col md:flex-row items-center justify-between gap-8">
                    <div>
                        <p className="text-white/60 text-xs uppercase tracking-widest font-medium mb-2">
                            Our Philosophy
                        </p>
                        <h3 className="font-serif text-white text-3xl font-bold leading-tight mb-3">
                            "Every space is a canvas.<br />
                            Every project, a masterpiece."
                        </h3>
                        <p className="text-white/70 text-sm">
                            — Dhwaara Interiors, Hyderabad · Doors to Elegance
                        </p>
                    </div>
                    <div className="grid grid-cols-3 gap-3 flex-shrink-0">
                        {[
                            { label: 'Design', icon: '🎨' },
                            { label: 'Execute', icon: '🔨' },
                            { label: 'Deliver', icon: '✨' },
                        ].map((item) => (
                            <div key={item.label} className="bg-white/15 rounded-xl p-4 text-center">
                                <div className="text-3xl mb-2">{item.icon}</div>
                                <p className="text-white text-xs font-medium">{item.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── APPLICATION FORM ───────────────────────────────────── */}
            <section className="py-8 px-6 pb-20" ref={formRef}>
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-10">
                        <p className="text-xs uppercase tracking-widest text-[#8CA09B] font-semibold mb-2">
                            Apply Now
                        </p>
                        <h2 className="font-serif text-3xl md:text-4xl text-slate-900 font-bold">
                            Submit Your Application
                        </h2>
                        <p className="text-slate-500 mt-3 max-w-xl mx-auto text-sm">
                            Our team personally reviews every application. Takes less than 5 minutes to complete.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Sidebar info */}
                        <div className="space-y-4">
                            {/* What happens next */}
                            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                                <h3 className="font-serif font-bold text-slate-900 mb-4 text-lg">
                                    What Happens Next?
                                </h3>
                                <div className="space-y-4">
                                    {[
                                        { step: '01', title: 'Application Received', desc: 'You get an instant confirmation email.' },
                                        { step: '02', title: 'Team Review', desc: 'We review your profile within 3–5 business days.' },
                                        { step: '03', title: 'Interview', desc: 'Shortlisted candidates are invited for a discussion.' },
                                        { step: '04', title: 'Offer & Onboarding', desc: 'Selected candidates receive an offer and join the team.' },
                                    ].map((item, i) => (
                                        <div key={i} className="flex items-start gap-4">
                                            <div className="w-8 h-8 rounded-full bg-[#8CA09B]/10 text-[#8CA09B] flex items-center justify-center text-xs font-bold flex-shrink-0">
                                                {item.step}
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                                                <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Contact info */}
                            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                                <h3 className="font-serif font-bold text-slate-900 mb-4 text-lg">
                                    Have Questions?
                                </h3>
                                <div className="space-y-3">
                                    <a
                                        href="mailto:dhwaarainteriors@gmail.com"
                                        className="flex items-center gap-3 text-sm text-slate-600 hover:text-[#8CA09B] transition group"
                                    >
                                        <div className="w-8 h-8 bg-[#F2F2F2] rounded-lg flex items-center justify-center group-hover:bg-[#8CA09B]/10 transition">
                                            <Mail size={15} className="text-slate-400 group-hover:text-[#8CA09B]" />
                                        </div>
                                        dhwaarainteriors@gmail.com
                                    </a>
                                    <a
                                        href="mailto:contact@dhwaarainteriors.com"
                                        className="flex items-center gap-3 text-sm text-slate-600 hover:text-[#8CA09B] transition group"
                                    >
                                        <div className="w-8 h-8 bg-[#F2F2F2] rounded-lg flex items-center justify-center group-hover:bg-[#8CA09B]/10 transition">
                                            <Mail size={15} className="text-slate-400 group-hover:text-[#8CA09B]" />
                                        </div>
                                        contact@dhwaarainteriors.com
                                    </a>

                                    <a
                                        href="https://dhwaarainteriors.com"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center gap-3 text-sm text-slate-600 hover:text-[#8CA09B] transition group"
                                    >
                                        <div className="w-8 h-8 bg-[#F2F2F2] rounded-lg flex items-center justify-center group-hover:bg-[#8CA09B]/10 transition">
                                            <Globe size={15} className="text-slate-400 group-hover:text-[#8CA09B]" />
                                        </div>
                                        dhwaarainteriors.com
                                    </a>
                                </div>
                            </div>

                            {/* Values reminder */}
                            <div
                                className="rounded-xl p-6 text-white"
                                style={{ background: 'linear-gradient(135deg, #1a1a1a, #2d3436)' }}
                            >
                                <img
                                    src="/dhwaara logo.PNG"
                                    alt="Dhwaara"
                                    className="h-10 w-auto object-contain invert opacity-80 mb-4"
                                />
                                <p className="text-sm text-slate-300 leading-relaxed">
                                    We're looking for people who take pride in their craft, think beyond the obvious, and
                                    believe great interior design changes lives.
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {['Design First', 'Quality Execution', 'Team Growth'].map((v) => (
                                        <span key={v} className="text-xs bg-white/10 text-white/70 rounded-full px-3 py-1">
                                            {v}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Main form */}
                        <div className="lg:col-span-2">
                            {submitted ? (
                                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-12 text-center">
                                    <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <CheckCircle size={36} className="text-green-500" />
                                    </div>
                                    <h3 className="font-serif text-3xl font-bold text-slate-900 mb-3">
                                        Application Received!
                                    </h3>
                                    <p className="text-slate-500 text-sm max-w-md mx-auto mb-6 leading-relaxed">
                                        Thank you for applying to Dhwaara Interiors. A confirmation email has been sent to your
                                        inbox. Our team will review your application and get back to you within 3–5 business days.
                                    </p>
                                    <div className="inline-flex items-center gap-2 bg-green-50 text-green-700 rounded-full px-4 py-2 text-sm font-medium mb-8">
                                        <CheckCircle size={16} />
                                        Confirmation email sent
                                    </div>
                                    <div>
                                        <button
                                            onClick={() => {
                                                setSubmitted(false);
                                                setActiveJob(null);
                                            }}
                                            className="border border-slate-200 hover:border-slate-400 text-slate-600 text-sm font-medium px-6 py-2.5 rounded-lg transition"
                                        >
                                            Submit Another Application
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                                    {/* Form header */}
                                    <div className="px-8 pt-8 pb-6 border-b border-slate-100">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h3 className="font-serif text-2xl font-bold text-slate-900">
                                                    {activeJob ? `Applying for ${activeJob.title}` : 'Apply for a Role'}
                                                </h3>
                                                <p className="text-slate-500 text-sm mt-1">
                                                    All fields marked with * are required
                                                </p>
                                            </div>
                                            {activeJob && (
                                                <div
                                                    className="text-2xl w-12 h-12 rounded-xl flex items-center justify-center"
                                                    style={{ background: `${activeJob.color}20` }}
                                                >
                                                    {activeJob.icon}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <form onSubmit={handleSubmit} className="p-8 space-y-6">
                                        {/* Personal Details */}
                                        <div>
                                            <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-4 flex items-center gap-2">
                                                <span className="w-4 h-px bg-slate-300" />
                                                Personal Details
                                                <span className="flex-1 h-px bg-slate-100" />
                                            </p>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label htmlFor="name" className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                                                        Full Name <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        id="name"
                                                        type="text"
                                                        placeholder="e.g. Priya Sharma"
                                                        required
                                                        value={formData.name}
                                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#8CA09B] focus:border-transparent outline-none transition text-sm bg-[#F2F2F2] focus:bg-white"
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="email" className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                                                        Email Address <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        id="email"
                                                        type="email"
                                                        placeholder="you@example.com"
                                                        required
                                                        value={formData.email}
                                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#8CA09B] focus:border-transparent outline-none transition text-sm bg-[#F2F2F2] focus:bg-white"
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="phone" className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                                                        Phone Number <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        id="phone"
                                                        type="tel"
                                                        placeholder="+91 98765 43210"
                                                        required
                                                        value={formData.phone}
                                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#8CA09B] focus:border-transparent outline-none transition text-sm bg-[#F2F2F2] focus:bg-white"
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="role" className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                                                        Role Applying For <span className="text-red-500">*</span>
                                                    </label>
                                                    <select
                                                        id="role"
                                                        required
                                                        value={formData.role}
                                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#8CA09B] focus:border-transparent outline-none transition text-sm bg-[#F2F2F2] focus:bg-white"
                                                    >
                                                        <option value="" disabled>Select a role</option>
                                                        <option value="Interior Designer">Interior Designer</option>
                                                        <option value="Site Engineer">Site Engineer</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Experience & Links */}
                                        <div>
                                            <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-4 flex items-center gap-2">
                                                <span className="w-4 h-px bg-slate-300" />
                                                Experience & Profile
                                                <span className="flex-1 h-px bg-slate-100" />
                                            </p>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label htmlFor="experience" className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                                                        Years of Experience <span className="text-red-500">*</span>
                                                    </label>
                                                    <select
                                                        id="experience"
                                                        required
                                                        value={formData.experience}
                                                        onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#8CA09B] focus:border-transparent outline-none transition text-sm bg-[#F2F2F2] focus:bg-white"
                                                    >
                                                        <option value="" disabled>Select experience</option>
                                                        <option value="Fresher (0 years)">Fresher (0 years)</option>
                                                        <option value="1 year">1 year</option>
                                                        <option value="2 years">2 years</option>
                                                        <option value="3 years">3 years</option>
                                                        <option value="4 years">4 years</option>
                                                        <option value="5+ years">5+ years</option>
                                                        <option value="8+ years">8+ years</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label htmlFor="linkedin" className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                                                        LinkedIn Profile <span className="text-slate-400 font-normal">(optional)</span>
                                                    </label>
                                                    <div className="relative">
                                                        <Linkedin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                                        <input
                                                            id="linkedin"
                                                            type="url"
                                                            placeholder="linkedin.com/in/yourname"
                                                            value={formData.linkedinUrl}
                                                            onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
                                                            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#8CA09B] focus:border-transparent outline-none transition text-sm bg-[#F2F2F2] focus:bg-white"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <label htmlFor="portfolio" className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                                                        Portfolio / Work Samples URL <span className="text-slate-400 font-normal">(optional)</span>
                                                    </label>
                                                    <div className="relative">
                                                        <Globe size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                                        <input
                                                            id="portfolio"
                                                            type="url"
                                                            placeholder="https://yourportfolio.com or Google Drive link"
                                                            value={formData.portfolioUrl}
                                                            onChange={(e) => setFormData({ ...formData, portfolioUrl: e.target.value })}
                                                            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#8CA09B] focus:border-transparent outline-none transition text-sm bg-[#F2F2F2] focus:bg-white"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Cover Letter */}
                                        <div>
                                            <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-4 flex items-center gap-2">
                                                <span className="w-4 h-px bg-slate-300" />
                                                Cover Letter
                                                <span className="flex-1 h-px bg-slate-100" />
                                            </p>
                                            <label htmlFor="cover" className="block text-xs font-medium text-slate-700 mb-1.5 uppercase tracking-wide">
                                                Tell us about yourself <span className="text-red-500">*</span>
                                            </label>
                                            <textarea
                                                id="cover"
                                                required
                                                rows={6}
                                                placeholder="Tell us about your design experience, your aesthetic sensibility, notable projects you've worked on, and why you'd love to join Dhwaara Interiors. Be yourself — we want to know who you are!"
                                                value={formData.coverLetter}
                                                onChange={(e) => setFormData({ ...formData, coverLetter: e.target.value })}
                                                className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#8CA09B] focus:border-transparent outline-none transition text-sm bg-[#F2F2F2] focus:bg-white resize-none"
                                            />
                                            <p className="text-xs text-slate-400 mt-1">
                                                Minimum 100 words recommended · Your information is kept strictly confidential
                                            </p>
                                        </div>

                                        {/* Error */}
                                        {error && (
                                            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
                                                <span className="mt-0.5">⚠️</span>
                                                {error}
                                            </div>
                                        )}

                                        {/* Submit */}
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2">
                                            <p className="text-xs text-slate-400 flex items-center gap-1.5">
                                                🔒 Your data is stored securely and never shared with third parties.
                                            </p>
                                            <button
                                                type="submit"
                                                id="careers-submit-btn"
                                                disabled={submitting}
                                                className="flex-shrink-0 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-medium px-8 py-3 rounded-lg transition flex items-center gap-2 disabled:cursor-wait"
                                            >
                                                {submitting ? (
                                                    <>
                                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                        Submitting…
                                                    </>
                                                ) : (
                                                    <>
                                                        <Send size={16} />
                                                        Submit Application
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* ── FOOTER ─────────────────────────────────────────────── */}
            <footer className="bg-white border-t border-slate-200">
                <div className="max-w-7xl mx-auto px-6 py-10">
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
                        <div className="flex items-center gap-4">
                            <img
                                src="/dhwaara logo.PNG"
                                alt="Dhwaara Interiors"
                                className="h-12 w-auto object-contain"
                            />
                            <div className="border-l border-slate-200 pl-4">
                                <p className="text-sm font-semibold text-slate-900">Dhwaara Designs PVT LTD</p>
                                <p className="text-xs text-slate-500 mt-0.5">Doors to Elegance · Hyderabad, Telangana</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-6 text-sm">
                            <a href="https://dhwaarainteriors.com" target="_blank" rel="noreferrer" className="text-slate-500 hover:text-[#8CA09B] transition">
                                Website
                            </a>
                            <a href="mailto:dhwaarainteriors@gmail.com" className="text-slate-500 hover:text-[#8CA09B] transition">
                                Contact HR
                            </a>
                            <a href="mailto:contact@dhwaarainteriors.com" className="text-slate-500 hover:text-[#8CA09B] transition">
                                General Contact
                            </a>
                            <a href="https://instagram.com/dhwaarainteriors" target="_blank" rel="noreferrer" className="text-slate-500 hover:text-[#8CA09B] transition">
                                Instagram
                            </a>
                            <a href="https://linkedin.com/company/dhwaara-interiors" target="_blank" rel="noreferrer" className="text-slate-500 hover:text-[#8CA09B] transition">
                                LinkedIn
                            </a>
                        </div>
                    </div>
                    <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <p className="text-xs text-slate-400">
                            © {new Date().getFullYear()} Dhwaara Designs PVT LTD. All rights reserved.
                        </p>
                        <p className="text-xs text-slate-400">
                            Careers portal · Applications to dhwaarainteriors@gmail.com & contact@dhwaarainteriors.com
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
