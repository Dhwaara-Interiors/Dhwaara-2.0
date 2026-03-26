'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import {
    Home,
    User,
    Users,
    Mail,
    Building2,
    TrendingUp,
    Menu,
    X,
    LogOut,
    Search,
    ClipboardList,
    Loader,
    ChevronDown,
} from 'lucide-react';

interface SearchResult {
    employees: { _id: string; name: string; email: string; department: string }[];
    pages: { label: string; path: string }[];
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const { data: session, status } = useSession();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
    const [showSearch, setShowSearch] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [profilePicture, setProfilePicture] = useState('');
    const searchRef = useRef<HTMLDivElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);

    const navigationItems = [
        { icon: Home, label: 'Home', path: '/dashboard' },
        { icon: User, label: 'Me', path: '/dashboard/attendance' },
        { icon: Users, label: 'My Team', path: '/dashboard/team' },
        { icon: Mail, label: 'Inbox', path: '/dashboard/inbox' },
        { icon: ClipboardList, label: 'Tasks', path: '/dashboard/tasks' },
        { icon: Building2, label: 'Organization', path: '/dashboard/organization' },
        { icon: TrendingUp, label: 'Performance', path: '/dashboard/performance' },
    ];

    const handleLogout = async () => {
        await signOut({ callbackUrl: '/login' });
    };

    const isActive = (path: string) => pathname === path;

    const userName = session?.user?.name || 'User';
    const userRole = (session?.user as any)?.role || 'employee';

    // Search handler
    const handleSearch = async (q: string) => {
        setSearchQuery(q);
        if (q.length < 2) {
            setSearchResults(null);
            setShowSearch(false);
            return;
        }
        try {
            const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
            if (res.ok) {
                const data = await res.json();
                setSearchResults(data);
                setShowSearch(true);
            }
        } catch {
            // silent
        }
    };

    // Click outside handlers
    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
                setShowSearch(false);
            }
            if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
                setShowProfileMenu(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Fetch profile picture
    useEffect(() => {
        async function loadPic() {
            try {
                const res = await fetch('/api/user/profile');
                if (res.ok) {
                    const { user } = await res.json();
                    setProfilePicture(user.profilePicture || '');
                }
            } catch { /* silent */ }
        }
        if (status === 'authenticated') loadPic();
    }, [status]);

    // Guard AFTER all hooks
    if (status === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader className="animate-spin text-brand-primary" size={40} />
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-brand-bg">
            <div
                className={`fixed inset-0 bg-black bg-opacity-50 transition-opacity lg:hidden ${sidebarOpen ? 'opacity-100 z-40' : 'opacity-0 pointer-events-none'
                    }`}
                onClick={() => setSidebarOpen(false)}
            />

            <aside
                className={`fixed lg:relative w-72 h-screen bg-white border-r border-slate-200 transition-transform lg:translate-x-0 z-50 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
            >
                <div className="p-6">
                    <div className="flex flex-col gap-1">
                        <img
                            src="/dhwaara logo.PNG"
                            alt="Dhwaara Interiors"
                            className="h-20 w-auto object-contain"
                        />
                        <p> </p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-medium">Employee Portal</p>
                    </div>
                </div>

                <nav className="px-4 space-y-2 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 120px)' }}>
                    {navigationItems.map((item) => (
                        <button
                            key={item.path}
                            onClick={() => {
                                router.push(item.path);
                                setSidebarOpen(false);
                            }}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${isActive(item.path)
                                ? 'bg-brand-primary/10 text-brand-primary font-medium'
                                : 'text-slate-600 hover:bg-slate-50'
                                }`}
                        >
                            <item.icon size={20} />
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-200 bg-white">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-600 hover:bg-slate-50 transition"
                    >
                        <LogOut size={20} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                        <button
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                            className="lg:hidden p-2 hover:bg-slate-100 rounded-lg"
                        >
                            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>

                        {/* Search bar & Title */}
                        <div className="hidden lg:flex items-center gap-6 flex-1 max-w-xl">
                            <h1 className="text-slate-800 font-bold text-xl tracking-tight shrink-0 select-none">
                                Dhwaara Designs
                            </h1>
                            
                            <div ref={searchRef} className="relative flex-1">
                                <div className="flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-lg transition-colors hover:bg-slate-200 focus-within:bg-slate-200">
                                    <Search size={18} className="text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Search employees, features..."
                                        value={searchQuery}
                                        onChange={(e) => handleSearch(e.target.value)}
                                        onFocus={() => searchQuery.length >= 2 && setShowSearch(true)}
                                        className="bg-transparent outline-none text-sm w-full"
                                    />
                                </div>

                            {/* Search dropdown */}
                            {showSearch && searchResults && (
                                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-slate-200 z-50 max-h-80 overflow-y-auto">
                                    {searchResults.employees.length > 0 && (
                                        <div className="p-2">
                                            <p className="text-xs font-semibold text-slate-400 px-2 py-1 uppercase">Employees</p>
                                            {searchResults.employees.map((emp) => (
                                                <button
                                                    key={emp._id}
                                                    onClick={() => {
                                                        router.push(`/dashboard/employee/${emp._id}`);
                                                        setShowSearch(false);
                                                        setSearchQuery('');
                                                    }}
                                                    className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded flex items-center gap-3"
                                                >
                                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center text-xs font-bold">
                                                        {emp.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-slate-900">{emp.name}</p>
                                                        <p className="text-xs text-slate-500">{emp.email}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {searchResults.pages.length > 0 && (
                                        <div className="p-2 border-t border-slate-100">
                                            <p className="text-xs font-semibold text-slate-400 px-2 py-1 uppercase">Pages</p>
                                            {searchResults.pages.map((page) => (
                                                <button
                                                    key={page.path}
                                                    onClick={() => {
                                                        router.push(page.path);
                                                        setShowSearch(false);
                                                        setSearchQuery('');
                                                    }}
                                                    className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded text-sm text-slate-700"
                                                >
                                                    {page.label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {searchResults.employees.length === 0 && searchResults.pages.length === 0 && (
                                        <div className="p-4 text-center text-sm text-slate-500">No results found</div>
                                    )}
                                </div>
                            )}
                            </div>
                        </div>
                    </div>


                    <div className="flex items-center gap-3">
                        {/* Profile avatar dropdown */}
                        <div ref={profileRef} className="relative">
                            <button
                                onClick={() => setShowProfileMenu(!showProfileMenu)}
                                className="flex items-center gap-2 hover:bg-slate-50 rounded-lg px-2 py-1 transition"
                            >
                                <div className="w-10 h-10 rounded-full overflow-hidden bg-brand-primary text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                                    {profilePicture
                                        ? <img src={profilePicture} alt={userName} className="w-full h-full object-cover" />
                                        : <span>{userName.charAt(0).toUpperCase()}</span>}
                                </div>
                                <div className="hidden md:block text-left">
                                    <p className="text-sm font-medium text-slate-900">{userName}</p>
                                    <p className="text-xs text-slate-500 capitalize">{userRole}</p>
                                </div>
                                <ChevronDown size={16} className="text-slate-400 hidden md:block" />
                            </button>

                            {showProfileMenu && (
                                <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-slate-200 z-50 py-1">
                                    <button
                                        onClick={() => {
                                            router.push('/dashboard/settings');
                                            setShowProfileMenu(false);
                                        }}
                                        className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                    >
                                        <User size={16} />
                                        Edit Profile
                                    </button>
                                    <hr className="my-1 border-slate-100" />
                                    <button
                                        onClick={() => {
                                            handleLogout();
                                            setShowProfileMenu(false);
                                        }}
                                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                                    >
                                        <LogOut size={16} />
                                        Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <main className="flex-1 overflow-auto">{children}</main>
            </div>
        </div>
    );
}
