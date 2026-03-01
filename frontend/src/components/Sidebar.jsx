import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Map as MapIcon, BarChart3, Bell, User, LogOut, Shield, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/cn';
import ThemeToggle from './ThemeToggle';

const Sidebar = () => {
    const location = useLocation();
    const { logout, user } = useAuth();

    const menuItems = [
        { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
        { name: 'Map View', icon: MapIcon, path: '/map' },
        { name: 'District Rankings', icon: BarChart3, path: '/rankings' },
        { name: 'Alerts', icon: Bell, path: '/alerts' },
        { name: 'Trend View', icon: TrendingUp, path: '/trends' },
        { name: 'Profile', icon: User, path: '/profile' },
    ];

    return (
        <div className="flex h-screen w-64 flex-col border-r border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl transition-colors duration-300">
            <div className="flex items-center justify-between px-6 py-8">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
                        <Shield className="h-6 w-6 text-white" />
                    </div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">FedWatch</h1>
                </div>
            </div>

            <nav className="flex-1 space-y-1 px-3">
                {menuItems.map((item) => (
                    <Link
                        key={item.name}
                        to={item.path}
                        className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                            location.pathname === item.path
                                ? "bg-brand-600/10 text-brand-600 dark:text-brand-500 shadow-[0_0_20px_rgba(14,165,233,0.1)]"
                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200"
                        )}
                    >
                        <item.icon className="h-5 w-5" />
                        {item.name}
                    </Link>
                ))}
            </nav>

            <div className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-4">
                <div className="flex items-center justify-between px-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Appearance</span>
                    <ThemeToggle className="scale-75 origin-right" />
                </div>

                <div className="flex items-center gap-3 px-2">
                    <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300">
                        {user?.email?.[0].toUpperCase()}
                    </div>
                    <div className="overflow-hidden">
                        <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-300">{user?.email}</p>
                        <p className="text-[10px] text-slate-500">{user?.district}, {user?.state}</p>
                    </div>
                </div>
                <button
                    onClick={logout}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400 transition-all duration-200 hover:bg-rose-500/10 hover:text-rose-500"
                >
                    <LogOut className="h-5 w-5" />
                    Logout
                </button>
            </div>
        </div>
    );
};

export default Sidebar;
