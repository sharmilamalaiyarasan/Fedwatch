import React, { useEffect, useState, useRef, useCallback } from 'react';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp, Activity, Radio, ChevronDown, Zap, Loader2, Database, Shield, Play, Pause, RefreshCw, Calendar, ShieldCheck } from 'lucide-react';
import { cn } from '../utils/cn';
import { useTheme } from '../context/ThemeContext';

const STATE_DISTRICTS = {
    "Kerala": ["Ernakulam", "Thrissur", "Kozhikode", "Malappuram", "Thiruvananthapuram", "Pathanamthitta", "Kollam", "Kottayam", "Idukki", "Palakkad", "Alappuzha", "Wayanad", "Kannur", "Kasaragod"],
    "Karnataka": ["Mysuru", "Ballari", "Bengaluru", "Belagavi", "Mangaluru", "Kalaburagi", "Tumkur", "Udupi", "Shivamogga", "Vijayapura"],
    "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Tirunelveli", "Vellore", "Erode", "Thoothukudi", "Dindigul"],
    "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Khammam", "Nalgonda", "Adilabad", "Mahbubnagar"],
    "Andhra Pradesh": ["Visakhapatnam", "Guntur", "Vijayawada", "Tirupati", "Kurnool", "Rajahmundry", "Nellore", "Kakinada", "Alluri Sitharama Raju"],
};

const DISEASES = ["All", "Dengue", "Malaria", "Cholera", "Typhoid"];
const DISEASE_COLORS = {
    "Dengue": "#0ea5e9",
    "Malaria": "#22c55e",
    "Cholera": "#f59e0b",
    "Typhoid": "#a855f7",
    "All": "#0ea5e9"
};

const CustomTooltip = ({ active, payload, label, theme }) => {
    if (active && payload && payload.length) {
        return (
            <div className="rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 shadow-xl backdrop-blur-md transition-colors">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">{label}</p>
                {payload.map((p) => (
                    <div key={p.dataKey} className="flex items-center justify-between gap-6 mb-1.5">
                        <div className="flex items-center gap-2">
                            <div className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: p.color }}></div>
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{p.dataKey}</span>
                        </div>
                        <span className="text-[10px] font-black text-slate-900 dark:text-white transition-colors">{p.value} <span className="text-[8px] text-slate-500 font-normal ml-0.5">cases</span></span>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

const Dropdown = ({ label, value, options, onChange }) => {
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={containerRef}>
            <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 px-5 py-3 text-sm font-bold text-slate-900 dark:text-white hover:border-brand-500/30 dark:hover:border-brand-500/30 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-all min-w-[180px] justify-between group shadow-sm"
            >
                <span className="truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors uppercase tracking-widest text-[10px]">{value}</span>
                <ChevronDown className={cn("h-4 w-4 text-slate-400 dark:text-slate-500 transition-transform shrink-0", open && "rotate-180")} />
            </button>
            {open && (
                <div className="absolute top-full mt-2 left-0 z-50 w-full min-w-[200px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    <div className="max-h-68 overflow-y-auto custom-scrollbar p-1">
                        {options.map(opt => (
                            <button
                                key={opt}
                                onClick={() => { onChange(opt); setOpen(false); }}
                                className={cn(
                                    "w-full text-left px-4 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all rounded-lg mb-1 last:mb-0",
                                    value === opt ? "bg-brand-600/10 text-brand-600 dark:text-brand-400 shadow-inner" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white"
                                )}
                            >
                                {opt}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

const TrendPage = () => {
    const { user } = useAuth();
    const { theme } = useTheme();
    const [selectedState, setSelectedState] = useState(user?.state || "Kerala");
    const [selectedDistrict, setSelectedDistrict] = useState(user?.district || "Ernakulam");
    const [selectedDisease, setSelectedDisease] = useState("All");
    const [allData, setAllData] = useState([]);
    const [chartData, setChartData] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isLive, setIsLive] = useState(true); // Default to live/dynamic
    const [lastUpdate, setLastUpdate] = useState(new Date());
    const [pulse, setPulse] = useState(false);
    const intervalRef = useRef(null);

    const fetchTrendData = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get(`/risk-trend/${selectedState}/${selectedDistrict}`);
            if (response.data && response.data.length > 0) {
                const formatted = response.data.map(d => ({
                    ...d,
                    time: new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
                }));
                setAllData(formatted);
                // Start with a small window of initial points
                const initialWindow = Math.min(10, formatted.length);
                setChartData(formatted.slice(0, initialWindow));
                setCurrentIndex(initialWindow - 1);
                setLastUpdate(new Date());
            } else {
                setAllData([]);
                setChartData([]);
                setCurrentIndex(0);
            }
        } catch (error) {
            console.error("Failed to fetch trend data:", error);
        } finally {
            setLoading(false);
        }
    }, [selectedState, selectedDistrict]);

    useEffect(() => {
        fetchTrendData();
    }, [fetchTrendData]);

    const tick = useCallback(() => {
        if (!isLive || allData.length === 0) return;

        setPulse(true);
        setTimeout(() => setPulse(false), 400);

        setCurrentIndex(prev => {
            const next = prev + 1;
            if (next < allData.length) {
                setChartData(allData.slice(0, next + 1).slice(-30)); // Show rolling 30 points
                return next;
            } else {
                // Loop back but keep window
                setChartData(allData.slice(0, 10));
                return 9;
            }
        });
        setLastUpdate(new Date());
    }, [isLive, allData]);

    useEffect(() => {
        if (isLive) {
            intervalRef.current = setInterval(tick, 2500); // Dynamic update every 2.5s
        } else {
            clearInterval(intervalRef.current);
        }
        return () => clearInterval(intervalRef.current);
    }, [isLive, tick]);

    const activeDiseases = selectedDisease === "All"
        ? ["Dengue", "Malaria", "Cholera", "Typhoid"]
        : [selectedDisease];

    const latestPoint = chartData[chartData.length - 1] || {};
    const totalCases = activeDiseases.reduce((sum, d) => sum + (latestPoint[d] || 0), 0);

    const handleReset = () => {
        const initialWindow = Math.min(10, allData.length);
        setChartData(allData.slice(0, initialWindow));
        setCurrentIndex(initialWindow - 1);
        setIsLive(true);
    };

    return (
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-slate-50/50 dark:bg-slate-950/20 transition-colors">
            <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-700">

                {/* Header Section */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-12">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <div className="h-1 w-8 bg-brand-600 dark:bg-brand-500 rounded-full transition-colors"></div>
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-600 dark:text-brand-500">Node Dynamic Pulse</span>
                        </div>
                        <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight transition-colors">Intelligence Stream</h1>
                        <p className="mt-2 text-slate-600 dark:text-slate-400 text-sm max-w-xl flex items-center gap-2 transition-colors">
                            <Database className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600" />
                            Streaming verified surveillance temporal data for {selectedDistrict}.
                        </p>
                    </div>

                    <div className="flex items-center gap-3 bg-white dark:bg-slate-900/60 p-2 rounded-[1.25rem] border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
                        <button
                            onClick={() => setIsLive(!isLive)}
                            className={cn(
                                "flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                isLive ? "bg-brand-600 text-white shadow-lg shadow-brand-900/20" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            )}
                        >
                            {isLive ? <Pause className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
                            {isLive ? "Pause Stream" : "Resume Stream"}
                        </button>
                        <button
                            onClick={handleReset}
                            className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-all shadow-sm"
                            title="Reset History"
                        >
                            <RefreshCw className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-4 mb-10 p-6 rounded-[2rem] bg-white dark:bg-slate-900/20 border border-slate-200 dark:border-slate-800/40 backdrop-blur-sm shadow-sm transition-colors">
                    <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest mr-4">
                        <Radio className="h-4 w-4 text-brand-600 dark:text-brand-500 animate-pulse" />
                        Vector Selection
                    </div>
                    <Dropdown
                        label="State"
                        value={selectedState}
                        options={Object.keys(STATE_DISTRICTS)}
                        onChange={(val) => { setSelectedState(val); setSelectedDistrict(STATE_DISTRICTS[val][0]); }}
                    />
                    <Dropdown
                        label="District"
                        value={selectedDistrict}
                        options={STATE_DISTRICTS[selectedState] || []}
                        onChange={setSelectedDistrict}
                    />
                    <Dropdown
                        label="Pathogen"
                        value={selectedDisease}
                        options={DISEASES}
                        onChange={setSelectedDisease}
                    />
                    {loading && <Loader2 className="h-4 w-4 animate-spin text-brand-500 ml-auto" />}
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-2 gap-6 md:grid-cols-4 mb-10">
                    {activeDiseases.map((disease) => (
                        <div key={disease} className="relative group overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30 p-6 transition-all hover:bg-slate-50 dark:hover:bg-slate-900/50 hover:border-brand-500/30 shadow-sm hover:shadow-xl">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-brand-500/5 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{disease}</span>
                                <Zap className={cn("h-3 w-3 transition-colors", pulse ? "text-brand-600 dark:text-brand-500" : "text-slate-300 dark:text-slate-700")} />
                            </div>
                            <div className={cn("text-4xl font-black transition-all", pulse ? "scale-105" : "scale-100")} style={{ color: DISEASE_COLORS[disease] }}>
                                {latestPoint[disease] ?? 0}
                            </div>
                            <p className="text-[9px] text-slate-500 dark:text-slate-600 mt-2 font-bold uppercase tracking-widest transition-colors">{latestPoint.time || 'Awaiting Node'}</p>
                        </div>
                    ))}
                </div>

                {/* Main Dynamic View */}
                <div className="rounded-[3.5rem] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/20 p-12 shadow-sm dark:shadow-[0_0_60px_rgba(0,0,0,0.4)] relative overflow-hidden mb-10 transition-colors">
                    <div className="absolute -top-32 -right-32 w-[30rem] h-[30rem] bg-brand-500/5 blur-[150px] rounded-full"></div>

                    <div className="relative">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-14">
                            <div>
                                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter flex items-center gap-4 transition-colors">
                                    <TrendingUp className="h-8 w-8 text-brand-600 dark:text-brand-500 shadow-brand-500/20" />
                                    Dynamic Surveillance Signal
                                </h2>
                                <p className="text-xs text-slate-500 mt-2 flex items-center gap-2 font-medium transition-colors">
                                    <Shield className="h-4 w-4 text-emerald-600 dark:text-emerald-500/50" />
                                    Active Playback: {chartData.length} records in window / {allData.length} total authenticated nodes.
                                </p>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-100 dark:border-slate-800 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-[0.2em] shadow-sm transition-colors">
                                    {isLive ? (
                                        <>
                                            <div className="h-2 w-2 rounded-full bg-brand-600 dark:bg-brand-500 animate-ping"></div>
                                            <span>Streaming Mode</span>
                                        </>
                                    ) : (
                                        <span>Stream Paused</span>
                                    )}
                                </div>
                                <div className="text-[10px] text-slate-600 font-bold uppercase tracking-widest hidden md:block">
                                    Last Payload: {lastUpdate.toLocaleTimeString('en-IN')}
                                </div>
                            </div>
                        </div>

                        <div className="h-[480px] w-full">
                            {loading && allData.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center gap-5 text-slate-400 dark:text-slate-500 transition-colors">
                                    <div className="h-12 w-12 border-4 border-slate-100 dark:border-slate-800 border-t-brand-600 dark:border-t-brand-500 rounded-full animate-spin"></div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">Initializing Data Stream...</p>
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                        <defs>
                                            {activeDiseases.map(disease => (
                                                <linearGradient key={disease} id={`grad_${disease}`} x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={DISEASE_COLORS[disease]} stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor={DISEASE_COLORS[disease]} stopOpacity={0} />
                                                </linearGradient>
                                            ))}
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? "#1e293b" : "#e2e8f0"} opacity={theme === 'dark' ? 0.4 : 1} />
                                        <XAxis
                                            dataKey="time"
                                            stroke={theme === 'dark' ? "#334155" : "#94a3b8"}
                                            fontSize={10}
                                            tickLine={false}
                                            axisLine={false}
                                            interval="preserveStartEnd"
                                            tick={{ fontWeight: 800, fill: theme === 'dark' ? '#475569' : '#64748b' }}
                                        />
                                        <YAxis
                                            stroke={theme === 'dark' ? "#334155" : "#94a3b8"}
                                            fontSize={10}
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{ fontWeight: 800, fill: theme === 'dark' ? '#475569' : '#64748b' }}
                                        />
                                        <Tooltip content={<CustomTooltip theme={theme} />} cursor={{ stroke: theme === 'dark' ? '#334155' : '#cbd5e1', strokeWidth: 1 }} />
                                        <Legend
                                            wrapperStyle={{ paddingTop: '40px', fontSize: '9px', fontWeight: '900', color: theme === 'dark' ? '#64748b' : '#475569', textTransform: 'uppercase', letterSpacing: '0.4em' }}
                                        />
                                        {activeDiseases.map((disease, idx) => (
                                            <Area
                                                key={disease}
                                                type="monotone"
                                                dataKey={disease}
                                                stroke={DISEASE_COLORS[disease]}
                                                strokeWidth={3}
                                                fillOpacity={1}
                                                fill={`url(#grad_${disease})`}
                                                dot={false}
                                                activeDot={{ r: 6, strokeWidth: 4, stroke: theme === 'dark' ? '#0f172a' : '#ffffff', fill: DISEASE_COLORS[disease] }}
                                                isAnimationActive={true}
                                                animationDuration={800}
                                            />
                                        ))}
                                    </AreaChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>
                </div>

                {/* Stream Intelligence Overview */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 pb-16">
                    <div className="lg:col-span-3 rounded-[3rem] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-10 flex items-center justify-between gap-12 group shadow-sm hover:shadow-xl dark:shadow-2xl transition-all hover:bg-slate-50 dark:hover:bg-slate-900/60">
                        <div className="flex items-center gap-8">
                            <div className="h-20 w-20 rounded-[2rem] bg-brand-600/10 dark:bg-brand-500/10 flex items-center justify-center relative overflow-hidden transition-transform group-hover:scale-105">
                                <div className="absolute inset-0 bg-brand-600/5 dark:bg-brand-500/5 animate-pulse"></div>
                                <Zap className="h-10 w-10 text-brand-600 dark:text-brand-500 relative z-10 transition-colors" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] mb-2 transition-colors">Aggregate Node Volatility</p>
                                <p className="text-4xl font-black text-slate-900 dark:text-white transition-colors">{totalCases} <span className="text-sm text-slate-400 dark:text-slate-500 font-black uppercase tracking-widest ml-4 transition-colors">Current Cases</span></p>
                            </div>
                        </div>
                        <div className="max-w-xs hidden xl:block text-right">
                            <p className="text-[10px] text-slate-500 leading-relaxed font-black uppercase tracking-widest opacity-60">
                                Dynamic playback active. Visualizing temporal progression through the IDSP surveillance data lake. Node verification: 0x82f...
                            </p>
                        </div>
                    </div>

                    <div className="rounded-[2.5rem] border border-slate-200 dark:border-slate-800 bg-white dark:bg-brand-500/5 p-10 flex flex-col justify-center items-center text-center shadow-sm transition-colors">
                        <Play className="h-6 w-6 text-brand-600 dark:text-brand-500 mb-4 animate-pulse" />
                        <h4 className="text-[10px] font-black text-slate-900 dark:text-white uppercase tracking-[0.2em] mb-2 transition-colors">Stream Logic</h4>
                        <div className="h-1 w-8 bg-brand-600/30 dark:bg-brand-500/30 rounded-full mb-4"></div>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-relaxed transition-colors">
                            Points revealed at <br /> 2.5s intervals <br /> from verified CSV
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TrendPage;
