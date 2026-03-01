import React, { useEffect, useState } from 'react';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import { Bell, ShieldAlert, CheckCircle2, AlertTriangle, Clock, Activity, Zap } from 'lucide-react';
import { cn } from '../utils/cn';

const AlertsPage = () => {
    const { user } = useAuth();
    const [alerts, setAlerts] = useState([]);
    const [globalAlerts, setGlobalAlerts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [myRes, globalRes] = await Promise.all([
                    api.get(`/my-alerts/${user.state}/${user.district}`),
                    api.get('/alerts')
                ]);
                setAlerts(myRes.data);
                setGlobalAlerts(globalRes.data);
            } catch (error) {
                console.error("Failed to fetch alerts:", error);
            } finally {
                setLoading(false);
            }
        };
        if (user) fetchData();
    }, [user]);

    const getTierConfig = (tier) => {
        switch (tier) {
            case 'Critical':
                return {
                    bg: 'bg-rose-500/10 border-rose-500/30',
                    icon: 'text-rose-500 bg-rose-500/20',
                    badge: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
                    dot: 'bg-rose-500 shadow-[0_0_10px_rgba(239,68,68,0.7)]',
                    label: 'CRITICAL'
                };
            case 'High':
                return {
                    bg: 'bg-orange-500/10 border-orange-500/30',
                    icon: 'text-orange-500 bg-orange-500/20',
                    badge: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
                    dot: 'bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.7)]',
                    label: 'HIGH RISK'
                };
            default:
                return {
                    bg: 'bg-amber-500/10 border-amber-500/30',
                    icon: 'text-amber-500 bg-amber-500/20',
                    badge: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
                    dot: 'bg-amber-500',
                    label: 'MODERATE'
                };
        }
    };

    return (
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            <div className="mx-auto max-w-4xl space-y-8 animate-in fade-in duration-700">
                <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <div>
                        <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-3 transition-colors">
                            <Bell className="h-7 w-7 text-brand-600 dark:text-brand-500" />
                            Emergency Alerts
                        </h1>
                        <p className="mt-1 text-slate-600 dark:text-slate-400 text-sm">
                            Personalized outbreak triggers for {user.district}, {user.state}.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900/50 px-4 py-2 border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
                        {alerts.length > 0 ? (
                            <>
                                <div className="h-2 w-2 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
                                <span className="text-xs font-black text-rose-400 uppercase tracking-widest">
                                    {alerts.length} Active Alert{alerts.length > 1 ? 's' : ''}
                                </span>
                            </>
                        ) : (
                            <>
                                <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                                <span className="text-xs font-black text-emerald-400 uppercase tracking-widest">All Clear</span>
                            </>
                        )}
                    </div>
                </header>

                {loading ? (
                    <div className="flex py-24 items-center justify-center">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
                    </div>
                ) : (
                    <>
                        {/* Personalized District Alerts */}
                        <section>
                            <h2 className="text-xs font-black text-slate-500 uppercase tracking-[0.25em] mb-4 flex items-center gap-2">
                                <Zap className="h-4 w-4 text-brand-500" />
                                Your District — {user.district}
                            </h2>

                            {alerts.length > 0 ? (
                                <div className="space-y-4">
                                    {alerts.map((alert, idx) => {
                                        const config = getTierConfig(alert.risk_tier);
                                        return (
                                            <div key={idx} className={cn("rounded-2xl border p-6 backdrop-blur-xl transition-all shadow-sm", config.bg)}>
                                                <div className="flex gap-4">
                                                    <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", config.icon)}>
                                                        <AlertTriangle className="h-6 w-6" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="mb-2 flex flex-wrap items-center gap-3">
                                                            <div className="flex items-center gap-2">
                                                                <div className={cn("h-2 w-2 rounded-full animate-pulse", config.dot)}></div>
                                                                <span className={cn("text-[10px] font-black px-2 py-1 rounded-md border uppercase tracking-widest", config.badge)}>
                                                                    {config.label}
                                                                </span>
                                                            </div>
                                                            <span className="text-xs font-bold text-slate-900 dark:text-white transition-colors">{alert.disease}</span>
                                                            <span className={cn("text-[10px] font-bold px-2 py-1 rounded-md border",
                                                                alert.data_source === "Live IDSP"
                                                                    ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                                                                    : "text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                                                            )}>
                                                                {alert.data_source === "Live IDSP" ? "⬤ Live IDSP" : "Model"}
                                                            </span>
                                                        </div>
                                                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-4 transition-colors">{alert.message}</p>
                                                        <div className="flex flex-wrap items-center gap-4">
                                                            <div className="flex items-center gap-2">
                                                                <Activity className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                                                                <span className="text-xs font-bold text-brand-600 dark:text-brand-400">
                                                                    {(alert.risk_score * 100).toFixed(1)}% outbreak probability
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                                                <Clock className="h-3.5 w-3.5" />
                                                                {new Date(alert.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30 py-16 text-center shadow-sm">
                                    <div className="mb-5 rounded-full bg-emerald-500/10 p-5">
                                        <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                                    </div>
                                    <h2 className="text-lg font-black text-slate-900 dark:text-white transition-colors">District Clear</h2>
                                    <p className="mt-2 text-slate-500 text-sm max-w-xs transition-colors">
                                        No High or Critical risk diseases detected in {user.district} right now.
                                    </p>
                                </div>
                            )}
                        </section>

                        {/* Global Surveillance Alerts (from backend DB) */}
                        {globalAlerts.length > 0 && (
                            <section>
                                <h2 className="text-xs font-black text-slate-500 uppercase tracking-[0.25em] mb-4 flex items-center gap-2">
                                    <ShieldAlert className="h-4 w-4 text-slate-500" />
                                    System Surveillance Log
                                </h2>
                                <div className="space-y-3">
                                    {globalAlerts.map((alert, idx) => (
                                        <div key={idx} className="flex gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30 p-5 shadow-sm">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
                                                <Bell className="h-5 w-5" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="mb-1 flex items-center justify-between gap-2">
                                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white transition-colors">System Notification</h3>
                                                    <span className="text-[10px] text-slate-500 shrink-0">
                                                        {new Date(alert.timestamp).toLocaleString()}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">{alert.message}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default AlertsPage;
