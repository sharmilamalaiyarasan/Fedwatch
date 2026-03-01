import React, { useEffect, useState } from 'react';
import api from '../api/api';
import { Search, Activity, ShieldAlert } from 'lucide-react';
import { cn } from '../utils/cn';

const RankingsPage = () => {
    const [districts, setDistricts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sourceFilter, setSourceFilter] = useState('All'); // 'All', 'Live IDSP', 'Model Estimate'

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await api.get('/rank-districts');
                setDistricts(response.data);
            } catch (error) {
                console.error("Failed to fetch rankings:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const filteredDistricts = districts.filter(d => {
        const matchesSearch = d.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
            d.state.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesSource = sourceFilter === 'All' ||
            (sourceFilter === 'IDSP' && d.data_source === 'Live IDSP') ||
            (sourceFilter === 'Model' && d.data_source !== 'Live IDSP');
        return matchesSearch && matchesSource;
    });

    const getTierStyles = (tier) => {
        switch (tier) {
            case 'Critical': return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
            case 'High': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
            case 'Moderate': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
            default: return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
        }
    };

    const getRankBadge = (idx) => {
        if (idx === 0) return 'bg-rose-500 text-white shadow-lg shadow-rose-500/20';
        if (idx === 1) return 'bg-orange-500 text-white shadow-lg shadow-orange-500/20';
        if (idx === 2) return 'bg-amber-500 text-white shadow-lg shadow-amber-500/20';
        return 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-brand-600/20 group-hover:text-brand-600 dark:group-hover:text-brand-400 shadow-sm';
    };

    return (
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            <div className="mx-auto max-w-7xl space-y-8 animate-in fade-in duration-700">
                <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <div>
                        <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-colors">District Rankings</h1>
                        <p className="mt-1 text-slate-600 dark:text-slate-400 text-sm">
                            Surveillance monitoring across {loading ? '...' : districts.length} tracked regions.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900/50 px-4 py-2 border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
                        <ShieldAlert className="h-4 w-4 text-brand-600 dark:text-brand-500" />
                        <span className="text-xs font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest">Live Intelligence Feed</span>
                    </div>
                </header>

                {/* Filters */}
                <div className="flex flex-col gap-4 md:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-3 h-5 w-5 text-slate-400 dark:text-slate-500" />
                        <input
                            type="text"
                            placeholder="Search districts or states..."
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-3 pl-12 pr-4 text-slate-900 dark:text-white outline-none focus:border-brand-500 transition-all text-sm shadow-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-1.5 shadow-sm">
                        {['All', 'IDSP', 'Model'].map((opt) => (
                            <button
                                key={opt}
                                onClick={() => setSourceFilter(opt)}
                                className={cn(
                                    'px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all',
                                    sourceFilter === opt
                                        ? opt === 'IDSP'
                                            ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                                            : opt === 'Model'
                                                ? 'bg-brand-600/20 text-brand-600 dark:text-brand-400 border border-brand-500/30'
                                                : 'bg-slate-700 text-white'
                                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                                )}
                            >
                                {opt === 'IDSP' ? '⬤ IDSP' : opt}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30 backdrop-blur-xl shadow-sm dark:shadow-2xl transition-all">
                    {loading ? (
                        <div className="flex py-24 items-center justify-center">
                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
                        </div>
                    ) : filteredDistricts.length === 0 ? (
                        <div className="py-24 text-center">
                            <ShieldAlert className="h-10 w-10 text-slate-600 mx-auto mb-4" />
                            <p className="text-slate-500 text-sm">No districts found matching your search.</p>
                        </div>
                    ) : (
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Rank</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Region</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 text-center">Top Pathogen</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Severity</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Source</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">Risk %</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                                {filteredDistricts.map((district, idx) => (
                                    <tr key={idx} className="group hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                                        <td className="px-6 py-4">
                                            <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg text-xs font-black transition-all", getRankBadge(idx))}>
                                                {idx + 1}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-slate-900 dark:text-white text-sm transition-colors">{district.district}</div>
                                            <div className="text-xs text-slate-500 mt-0.5">{district.state}</div>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
                                                <Activity className="h-3.5 w-3.5 text-brand-500" />
                                                {district.disease}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className={cn("inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest", getTierStyles(district.risk_tier))}>
                                                {district.risk_tier}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={cn(
                                                "text-[10px] font-bold px-2 py-1 rounded-md border",
                                                district.data_source === "Live IDSP"
                                                    ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                                                    : "text-slate-400 bg-slate-800 border-slate-700"
                                            )}>
                                                {district.data_source === "Live IDSP" ? "⬤ Live" : "Model"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-sm font-black text-brand-400">
                                                {(district.risk_score * 100).toFixed(1)}%
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

export default RankingsPage;
