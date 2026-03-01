import React, { useEffect, useState } from 'react';
import { Activity, ShieldAlert, Calendar, MapPin, ChevronRight, Info, AlertTriangle, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import { cn } from '../utils/cn';
import { useTheme } from '../context/ThemeContext';
import {
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area
} from 'recharts';

const DISEASE_GUIDELINES = {
    "Dengue": {
        symptoms: ["High fever", "Severe headache", "Joint & muscle pain", "Skin rash"],
        precautions: ["Use mosquito repellents", "Eliminate standing water", "Wear long-sleeved clothes"]
    },
    "Malaria": {
        symptoms: ["Fever & chills", "Profuse sweating", "Headache", "Nausea & vomiting"],
        precautions: ["Use mosquito nets", "Indoor residual spraying", "Prevent water stagnation"]
    },
    "Chikungunya": {
        symptoms: ["Fever", "Severe joint pain", "Muscle pain", "Rash"],
        precautions: ["Prevent mosquito bites", "Clear stagnant water", "Rest and hydrate"]
    },
    "Typhoid": {
        symptoms: ["Prolonged fever", "Fatigue", "Stomach pain", "Headache"],
        precautions: ["Drink boiled/purified water", "Eat fully cooked food", "Wash hands frequently"]
    },
    "Scrub Typhus": {
        symptoms: ["Fever", "Headache", "Body ache", "Eschar (dark scab)"],
        precautions: ["Avoid sitting on bare grass", "Wear protective clothing", "Use mite repellents"]
    },
    "Japanese Encephalitis": {
        symptoms: ["Fever", "Headache", "Vomiting", "Confusion", "Seizures"],
        precautions: ["Get vaccinated", "Use mosquito repellents", "Avoid outdoors at dusk/dawn"]
    },
    "Cholera": {
        symptoms: ["Severe diarrhea", "Vomiting", "Leg cramps", "Dehydration"],
        precautions: ["Drink safe water", "Wash hands with soap", "Cook food thoroughly"]
    },
    "Leptospirosis": {
        symptoms: ["High fever", "Headache", "Chills", "Muscle aches", "Jaundice"],
        precautions: ["Avoid wading in floodwater", "Wear protective footwear", "Control rat population"]
    }
};

const getGuidelines = (disease) => DISEASE_GUIDELINES[disease] || {
    symptoms: ["Fever", "Fatigue", "Body Ache"],
    precautions: ["Consult a doctor immediately", "Stay hydrated", "Maintain personal hygiene"]
};

const DashboardPage = () => {
    const { user } = useAuth();
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [districtData, setDistrictData] = useState(null);
    const [trendData, setTrendData] = useState([]);
    const [emergencyAlerts, setEmergencyAlerts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [riskRes, trendRes, alertRes] = await Promise.all([
                    api.get(`/risk/${user.state}/${user.district}`),
                    api.get(`/risk-trend/${user.state}/${user.district}`),
                    api.get(`/my-alerts/${user.state}/${user.district}`)
                ]);
                setDistrictData(riskRes.data);
                // Sum all disease cases for the aggregate dashboard chart
                const processedTrend = trendRes.data.map(item => {
                    const totalCases = Object.keys(item).reduce((sum, key) => {
                        return key !== 'date' ? sum + (item[key] || 0) : sum;
                    }, 0);
                    return { ...item, cases: totalCases };
                });
                setTrendData(processedTrend);
                setEmergencyAlerts(alertRes.data);
            } catch (error) {
                console.error("Failed to fetch dashboard data:", error);
            } finally {
                setLoading(false);
            }
        };

        if (user) fetchData();
    }, [user]);

    if (loading) {
        return (
            <div className="flex h-full min-h-[400px] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
            </div>
        );
    }

    const getTierColor = (tier) => {
        switch (tier) {
            case 'Critical': return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
            case 'High': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
            case 'Moderate': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
            default: return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
        }
    };

    return (
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            <div className="mx-auto max-w-7xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {/* Emergency Alert Banner */}
                {emergencyAlerts.length > 0 && (
                    <div className={cn(
                        "relative overflow-hidden rounded-2xl border p-5 backdrop-blur-xl",
                        emergencyAlerts.some(a => a.risk_tier === 'Critical')
                            ? "bg-rose-500/10 border-rose-500/40"
                            : "bg-orange-500/10 border-orange-500/40"
                    )}>
                        <div className="absolute top-0 right-0 h-full w-1/3 bg-gradient-to-l from-rose-500/5 to-transparent"></div>
                        <div className="relative flex items-center gap-4">
                            <div className={cn(
                                "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
                                emergencyAlerts.some(a => a.risk_tier === 'Critical') ? "bg-rose-500/20 text-rose-400" : "bg-orange-500/20 text-orange-400"
                            )}>
                                <AlertTriangle className="h-6 w-6" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                    <div className={cn(
                                        "h-2 w-2 rounded-full animate-pulse",
                                        emergencyAlerts.some(a => a.risk_tier === 'Critical') ? "bg-rose-500" : "bg-orange-500"
                                    )}></div>
                                    <span className={cn(
                                        "text-[10px] font-black uppercase tracking-widest",
                                        emergencyAlerts.some(a => a.risk_tier === 'Critical') ? "text-rose-400" : "text-orange-400"
                                    )}>
                                        {emergencyAlerts.length} Active Emergency Alert{emergencyAlerts.length > 1 ? 's' : ''}
                                    </span>
                                    <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                                    <span className="text-xs font-semibold text-slate-900 dark:text-white transition-colors">
                                        {emergencyAlerts.map(a => a.disease).join(', ')} detected in {user.district}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-400">
                                    Elevated outbreak risk in your region. Immediate preventive action is recommended.
                                </p>
                            </div>
                            <button
                                onClick={() => navigate('/alerts')}
                                className="shrink-0 flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 transition px-4 py-2"
                            >
                                <Bell className="h-4 w-4 text-white" />
                                <span className="text-xs font-black text-white uppercase tracking-widest">View Alerts</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* Header */}
                <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight transition-colors">Outbreak Intelligence</h1>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">Monitoring real-time health signals for {user.district}.</p>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 px-4 py-2 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl transition-colors">
                        <Calendar className="h-4 w-4 text-brand-600 dark:text-brand-500" />
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-300 uppercase tracking-widest">
                            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                    </div>
                </header>

                {/* Hero Overview */}
                <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-10 shadow-sm dark:shadow-2xl transition-all">
                    <div className="absolute top-0 right-0 h-full w-1/2 bg-gradient-to-l from-brand-500/5 to-transparent"></div>
                    <div className="relative z-10 grid gap-8 md:grid-cols-2">
                        <div>
                            <div className="mb-4 flex items-center gap-2 text-brand-600 dark:text-brand-500">
                                <MapPin className="h-5 w-5" />
                                <span className="font-black uppercase tracking-[0.2em] text-[10px]">{districtData?.state || user.state}</span>
                            </div>
                            <h2 className="text-6xl font-black text-slate-900 dark:text-white leading-none tracking-tighter">{districtData?.district || user.district}</h2>
                            <div className="mt-8 flex flex-wrap gap-4">
                                <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-2">
                                    <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                                    <span className="text-[10px] font-black uppercase text-slate-300 tracking-wider">Surveillance Active</span>
                                </div>
                                <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2 text-slate-500">
                                    <ShieldAlert className="h-3.5 w-3.5" />
                                    <span className="text-[10px] font-black uppercase tracking-wider">Node: FED-{user.district.substring(0, 3).toUpperCase()}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col justify-center md:items-end">
                            <p className="text-[10px] font-black text-slate-500 mb-2 uppercase tracking-[0.2em]">Aggregated District Threat</p>
                            <div className={cn(
                                "inline-flex items-center gap-3 rounded-2xl border px-8 py-4 text-3xl font-black shadow-2xl",
                                getTierColor(districtData?.diseases[0]?.risk_tier || 'Low')
                            )}>
                                <ShieldAlert className="h-8 w-8" />
                                {districtData?.diseases[0]?.risk_tier?.toUpperCase() || 'LOW'}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Disease Breakdown */}
                <section>
                    <div className="mb-6 flex items-center justify-between">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-[0.3em] flex items-center gap-3">
                            <Activity className="h-5 w-5 text-brand-600 dark:text-brand-500" />
                            Target Pathogens
                        </h3>
                    </div>
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {districtData?.diseases.map((item, idx) => (
                            <div key={idx} className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30 p-8 transition-all hover:border-brand-500/30 hover:bg-slate-50 dark:hover:bg-slate-900/50 shadow-sm hover:shadow-md">
                                <div className="mb-6 flex items-center justify-between">
                                    <span className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{item.disease}</span>
                                    <div className={cn("rounded-lg border px-3 py-1 text-[10px] font-black uppercase tracking-widest", getTierColor(item.risk_tier))}>
                                        {item.risk_tier}
                                    </div>
                                </div>

                                <div className="mb-8">
                                    <div className="mb-3 flex items-center justify-between">
                                        <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Risk Index</span>
                                        <span className="text-sm font-black text-brand-400">{(item.risk_score * 100).toFixed(1)}%</span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950 ring-1 ring-slate-800">
                                        <div
                                            className={cn("h-full transition-all duration-1000", item.risk_tier === 'Low' ? 'bg-emerald-500' : item.risk_tier === 'Moderate' ? 'bg-amber-500' : item.risk_tier === 'High' ? 'bg-orange-500' : 'bg-rose-500')}
                                            style={{ width: `${item.risk_score * 100}%` }}
                                        ></div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Info className="h-3 w-3 text-slate-500" />
                                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Protocol Recommendation</p>
                                    </div>
                                    <ul className="space-y-3">
                                        {item.risk_tier === 'Low' ? (
                                            <li className="flex items-start gap-3 text-xs text-slate-400">
                                                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></div>
                                                Passive monitoring mode engaged.
                                            </li>
                                        ) : (
                                            <>
                                                <li className="flex items-start gap-3 text-xs text-slate-400">
                                                    <div className="h-1.5 w-1.5 rounded-full bg-brand-500 mt-1.5 shrink-0 shadow-[0_0_8px_rgba(249,115,22,0.3)]"></div>
                                                    Mandatory cluster reporting for PHCs.
                                                </li>
                                                <li className="flex items-start gap-3 text-xs text-slate-400">
                                                    <div className="h-1.5 w-1.5 rounded-full bg-brand-500 mt-1.5 shrink-0"></div>
                                                    Initiate community vector control.
                                                </li>
                                            </>
                                        )}
                                    </ul>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Secondary Grid */}
                <div className="grid gap-8 lg:grid-cols-3">
                    <div className="lg:col-span-2 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/20 p-8 shadow-sm dark:shadow-inner overflow-hidden transition-colors">
                        <div className="flex items-center justify-between mb-8">
                            <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2">
                                <Activity className="h-4 w-4 text-brand-600 dark:text-brand-500" />
                                Live Outbreak Trend
                            </h4>
                            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Temporal Scale: 8 Weeks</div>
                        </div>

                        <div className="h-[280px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={trendData}>
                                    <defs>
                                        <linearGradient id="colorCases" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={theme === 'dark' ? '#0ea5e9' : '#0284c7'} stopOpacity={0.3} />
                                            <stop offset="95%" stopColor={theme === 'dark' ? '#0ea5e9' : '#0284c7'} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#1e293b' : '#e2e8f0'} />
                                    <XAxis
                                        dataKey="date"
                                        stroke={theme === 'dark' ? '#475569' : '#94a3b8'}
                                        fontSize={10}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(val) => new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                    />
                                    <YAxis
                                        stroke={theme === 'dark' ? '#475569' : '#94a3b8'}
                                        fontSize={10}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
                                            border: theme === 'dark' ? '1px solid #1e293b' : '1px solid #e2e8f0',
                                            borderRadius: '12px',
                                            fontSize: '10px',
                                            color: theme === 'dark' ? '#fff' : '#0f172a',
                                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                                        }}
                                        itemStyle={{ color: '#0ea5e9', fontWeight: 'bold' }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="cases"
                                        stroke="#0ea5e9"
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#colorCases)"
                                        animationDuration={1500}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-brand-500/5 p-8 border-brand-500/10 shadow-sm dark:shadow-xl flex flex-col max-h-[420px] transition-colors">
                        <h4 className="mb-6 text-xs font-black text-slate-900 dark:text-white flex items-center justify-between uppercase tracking-[0.2em] shrink-0">
                            Symptoms & Precautions
                            <Info className="h-4 w-4 text-brand-600 dark:text-brand-500" />
                        </h4>

                        <div className="overflow-y-auto custom-scrollbar pr-2 space-y-6 flex-1">
                            {districtData?.diseases.map((item, idx) => {
                                const guidelines = getGuidelines(item.disease);
                                return (
                                    <div key={idx} className="space-y-4">
                                        <h5 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">{item.disease}</h5>
                                        <div className="space-y-4">
                                            <div>
                                                <p className="text-[10px] font-black text-rose-500 dark:text-rose-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                    <Activity className="h-3 w-3" /> Symptoms
                                                </p>
                                                <div className="flex flex-wrap gap-2">
                                                    {guidelines.symptoms.map((sym, i) => (
                                                        <span key={i} className="text-[10px] font-medium bg-rose-500/10 text-rose-700 dark:text-rose-300 px-2 py-1.5 rounded-md border border-rose-500/20 shadow-sm">{sym}</span>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                    <ShieldAlert className="h-3 w-3" /> Precautions
                                                </p>
                                                <ul className="space-y-2">
                                                    {guidelines.precautions.map((prec, i) => (
                                                        <li key={i} className="text-xs text-slate-600 dark:text-slate-400 flex items-start gap-3">
                                                            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0 shadow-[0_0_8px_rgba(16,185,129,0.3)]"></div>
                                                            <span className="leading-relaxed">{prec}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
