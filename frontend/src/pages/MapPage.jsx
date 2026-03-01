import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api/api';
import {
    ShieldAlert,
    Info,
    Filter,
    ChevronRight,
    Activity,
    Calendar,
    MapPin,
    Loader2,
    AlertCircle,
    X,
    TrendingUp,
    Search
} from 'lucide-react';
import { cn } from '../utils/cn';
import { useTheme } from '../context/ThemeContext';

// Constants for mapping
const RISK_COLORS = {
    "Critical": "#f43f5e", // rose-500
    "High": "#f97316",     // orange-500
    "Moderate": "#eab308", // yellow-500
    "Low": "#22c55e",      // green-500
    "Default": "#475569"   // slate-600
};

// Component to handle map center/bounds update and size invalidation
const MapController = ({ bounds }) => {
    const map = useMap();
    useEffect(() => {
        if (bounds) map.fitBounds(bounds);
        // Crucial for Leaflet when container size changes
        setTimeout(() => {
            map.invalidateSize();
        }, 100);
    }, [bounds, map]);
    return null;
};

const MapPage = () => {
    const { theme } = useTheme();
    const [mapData, setMapData] = useState([]);
    const [geoJSON, setGeoJSON] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedDistrict, setSelectedDistrict] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);

    // Filters
    const [filters, setFilters] = useState({
        disease: 'All',
        state: 'All',
        tier: 'All',
        search: ''
    });

    // Unique lists for filters
    const states = useMemo(() => ['All', ...new Set(mapData.map(d => d.state))].sort(), [mapData]);
    const diseases = useMemo(() => {
        const all = new Set();
        mapData.forEach(d => d.diseases.forEach(dis => {
            // Normalize to Title Case for visual consistency and deduplication
            const normalized = dis.disease.charAt(0).toUpperCase() + dis.disease.slice(1).toLowerCase();
            all.add(normalized);
        }));
        return ['All', ...Array.from(all)].sort();
    }, [mapData]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [dataRes, geoRes] = await Promise.all([
                    api.get('/map-data'),
                    fetch('https://raw.githubusercontent.com/geohacker/india/master/district/india_district.geojson').then(r => r.json())
                ]);
                setMapData(dataRes.data);
                setGeoJSON(geoRes);
            } catch (err) {
                console.error("Initialization error:", err);
                setError("Failed to load map intelligence.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const normalize = (name) => name?.toLowerCase().replace(/ district| girsomnath| /g, '').trim();

    const filteredData = useMemo(() => {
        return mapData.filter(d => {
            const matchesState = filters.state === 'All' || d.state === filters.state;
            const matchesTier = filters.tier === 'All' || d.overall_risk_tier === filters.tier;
            const matchesSearch = !filters.search || d.district.toLowerCase().includes(filters.search.toLowerCase());

            if (filters.disease !== 'All') {
                const diseaseInfo = d.diseases.find(dis =>
                    dis.disease.toLowerCase() === filters.disease.toLowerCase()
                );
                return matchesState && matchesTier && matchesSearch && !!diseaseInfo;
            }
            return matchesState && matchesTier && matchesSearch;
        });
    }, [mapData, filters]);

    const stats = useMemo(() => {
        const critical = filteredData.filter(d => d.overall_risk_tier === 'Critical').length;
        const high = filteredData.filter(d => d.overall_risk_tier === 'High').length;
        const moderate = filteredData.filter(d => d.overall_risk_tier === 'Moderate').length;
        return { critical, high, moderate, total: filteredData.length };
    }, [filteredData]);

    const districtStyle = (feature) => {
        const geoName = normalize(feature.properties.district || feature.properties.NAME_2);
        // Using filteredData ensures the map respects state, disease, and tier filters
        const districtInfo = filteredData.find(d => normalize(d.district) === geoName);

        let color = RISK_COLORS.Default;
        let fillOpacity = 0.1;

        if (districtInfo) {
            if (filters.disease !== 'All') {
                const dInfo = districtInfo.diseases.find(dis => dis.disease === filters.disease);
                color = RISK_COLORS[dInfo?.risk_tier] || RISK_COLORS.Default;
            } else {
                color = RISK_COLORS[districtInfo.overall_risk_tier] || RISK_COLORS.Default;
            }
            fillOpacity = 0.7;
        }

        return {
            fillColor: color,
            weight: 1,
            opacity: 0.5,
            color: theme === 'dark' ? '#334155' : '#cbd5e1',
            fillOpacity: fillOpacity
        };
    };

    const onDistrictClick = (feature) => {
        const geoName = normalize(feature.properties.district || feature.properties.NAME_2);
        const districtInfo = mapData.find(d => normalize(d.district) === geoName);
        if (districtInfo) {
            setSelectedDistrict(districtInfo);
            setDrawerOpen(true);
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen flex-col items-center justify-center gap-4 bg-white dark:bg-slate-950 transition-colors">
                <Loader2 className="h-12 w-12 animate-spin text-brand-600 dark:text-brand-500" />
                <p className="text-slate-600 dark:text-slate-400 font-medium animate-pulse">Initializing Surveillance Map...</p>
            </div>
        );
    }

    return (
        <div className="flex h-full grow flex-col overflow-hidden bg-white dark:bg-slate-950 transition-colors">
            {/* Top Professional Header - z-40 to be above everything */}
            <header className="relative z-40 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 p-4 backdrop-blur-xl">
                <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600/10 dark:bg-brand-600/20 text-brand-600 dark:text-brand-500 ring-1 ring-brand-500/30">
                                <MapPin className="h-5 w-5" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight leading-none">Regional Surveillance</h1>
                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Live Intelligence Map</p>
                            </div>
                        </div>
                        <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 hidden md:block"></div>
                        <div className="hidden items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-1.5 md:flex">
                            <Calendar className="h-3.5 w-3.5 text-brand-600 dark:text-brand-500" />
                            <span className="text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase">March 01, 2026</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative group hidden sm:block">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500 group-focus-within:text-brand-500 transition-colors" />
                            <input
                                type="text"
                                placeholder="Lookup district..."
                                className="w-48 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-2 pl-9 pr-4 text-xs font-medium text-slate-900 dark:text-white outline-none transition-all focus:border-brand-500 focus:ring-1 focus:ring-brand-500/20 md:w-64"
                                value={filters.search}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            />
                        </div>

                        <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-1">
                            <select
                                className="bg-transparent px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 outline-none hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                value={filters.disease}
                                onChange={(e) => setFilters({ ...filters, disease: e.target.value })}
                            >
                                {diseases.map(d => <option key={d} value={d} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{d}</option>)}
                            </select>
                            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800"></div>
                            <select
                                className="bg-transparent px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 outline-none hover:text-slate-900 dark:hover:text-white cursor-pointer max-w-[120px]"
                                value={filters.state}
                                onChange={(e) => setFilters({ ...filters, state: e.target.value })}
                            >
                                {states.map(s => <option key={s} value={s} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{s}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content Area - 3 Column Layout */}
            <div className="flex flex-1 overflow-hidden min-h-0">
                {/* Left Stats Panel - z-30 */}
                <aside className="relative z-30 w-80 shrink-0 hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md">
                    <div className="p-6 border-b border-slate-200 dark:border-slate-800">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 flex items-center gap-2 mb-6">
                            <Activity className="h-4 w-4 text-brand-600 dark:text-brand-500" />
                            Current Tally
                        </h3>

                        <div className="grid gap-3">
                            <div className="group rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 transition-all hover:bg-rose-500/10 shadow-sm">
                                <p className="text-[10px] font-bold text-rose-600 dark:text-rose-500 uppercase tracking-widest leading-none mb-2">Critical Outbreaks</p>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-3xl font-black text-slate-900 dark:text-white">{stats.critical}</span>
                                    <span className="text-[10px] text-rose-500 font-bold uppercase tracking-widest">Active</span>
                                </div>
                            </div>

                            <div className="group rounded-2xl border border-orange-500/20 bg-orange-500/5 p-4 transition-all hover:bg-orange-500/10 shadow-sm">
                                <p className="text-[10px] font-bold text-orange-600 dark:text-orange-500 uppercase tracking-widest leading-none mb-2">High Risk Alert</p>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-3xl font-black text-slate-900 dark:text-white">{stats.high}</span>
                                    <span className="text-[10px] text-orange-500 font-bold uppercase tracking-widest">Active</span>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4 shadow-sm">
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none mb-2">Moderate Tiers</p>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-3xl font-black text-slate-700 dark:text-slate-200">{stats.moderate}</span>
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Flagged</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 mt-auto">
                        <div className="rounded-2xl bg-brand-600/5 p-4 border border-brand-500/10 border-dashed">
                            <div className="flex items-center gap-2 text-brand-400 font-bold text-xs mb-2">
                                <ShieldAlert className="h-4 w-4" />
                                AI Confidence: 94%
                            </div>
                            <p className="text-[10px] leading-relaxed text-slate-500">
                                Data aggregated from across 700+ districts. Risk tiers are updated every 24 hours based on surveillance clusters.
                            </p>
                        </div>
                    </div>
                </aside>

                {/* Center Map Area - Flex-1 */}
                <main className="relative flex-1 bg-slate-950 overflow-hidden min-w-0 h-full">
                    <MapContainer
                        center={[22.5937, 78.9629]}
                        zoom={5}
                        className="h-full w-full outline-none"
                        style={{ background: theme === 'dark' ? '#020617' : '#f8fafc' }}
                        zoomControl={false}
                    >
                        <MapController />
                        <TileLayer
                            url={theme === 'dark'
                                ? "https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png"
                                : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png"
                            }
                            noWrap={true}
                            bounds={[[-90, -180], [90, 180]]}
                        />
                        {geoJSON && (
                            <GeoJSON
                                key={JSON.stringify(filters)}
                                data={geoJSON}
                                style={districtStyle}
                                onEachFeature={(feature, layer) => {
                                    layer.on({
                                        click: (e) => {
                                            onDistrictClick(feature);
                                            // Auto-zoom to district
                                            const map = layer._map;
                                            map.fitBounds(e.target.getBounds(), { padding: [50, 50] });
                                        },
                                        mouseover: (e) => {
                                            const layer = e.target;
                                            layer.setStyle({
                                                weight: 2,
                                                color: theme === 'dark' ? '#e2e8f0' : '#475569',
                                                fillOpacity: 0.9,
                                            });
                                            layer.bringToFront();
                                        },
                                        mouseout: (e) => {
                                            const layer = e.target;
                                            layer.setStyle(districtStyle(feature));
                                        }
                                    });
                                }}
                            />
                        )}

                        {/* Float Floating Legend - z-20 to be above map features but below panels */}
                        <div className="absolute bottom-6 left-6 z-20 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 shadow-2xl backdrop-blur-xl transition-colors">
                            <div className="bg-slate-50 dark:bg-slate-800/50 px-4 py-2 border-b border-slate-200 dark:border-slate-700/50">
                                <h4 className="text-[9px] font-black text-slate-700 dark:text-white uppercase tracking-[0.2em]">Risk Index Scale</h4>
                            </div>
                            <div className="p-4 space-y-3">
                                {[
                                    { label: 'Critical', color: 'bg-rose-500', range: '>0.5' },
                                    { label: 'High', color: 'bg-orange-500', range: '0.3-0.5' },
                                    { label: 'Moderate', color: 'bg-yellow-500', range: '0.1-0.3' },
                                    { label: 'Low', color: 'bg-green-500', range: '0.0-0.1' },
                                ].map((tier, idx) => (
                                    <div key={idx} className="flex items-center justify-between gap-6">
                                        <div className="flex items-center gap-2.5">
                                            <div className={`h-2.5 w-2.5 rounded-full ${tier.color} shadow-[0_0_10px_rgba(255,255,255,0.1)]`}></div>
                                            <span className="text-[11px] font-bold text-slate-300">{tier.label}</span>
                                        </div>
                                        <span className="text-[10px] font-mono text-slate-500">{tier.range}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </MapContainer>
                </main>

                {/* Right Details Panel - Standard Aside z-30 */}
                <aside className={cn(
                    "relative z-30 shrink-0 h-full border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
                    drawerOpen ? "w-[420px] opacity-100" : "w-0 opacity-0"
                )}>
                    {selectedDistrict && (
                        <div className="flex h-full w-[420px] flex-col relative">
                            {/* Header Panel */}
                            <div className="p-8 pb-6 border-b border-slate-200 dark:border-slate-800/50 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md">
                                <button
                                    onClick={() => setDrawerOpen(false)}
                                    className="absolute right-6 top-6 h-10 w-10 flex items-center justify-center rounded-2xl bg-white dark:bg-slate-800/50 text-slate-400 hover:text-slate-950 dark:hover:text-white transition-all ring-1 ring-slate-100 dark:ring-slate-700 shadow-sm"
                                >
                                    <X className="h-5 w-5" />
                                </button>

                                <div className="flex items-center gap-2 mb-2">
                                    <div className="h-1.5 w-1.5 rounded-full bg-brand-600 dark:bg-brand-500"></div>
                                    <span className="text-[10px] font-black uppercase text-brand-600 dark:text-brand-500 tracking-[0.2em]">{selectedDistrict.state}</span>
                                </div>
                                <h2 className="text-3xl font-black text-slate-900 dark:text-white leading-tight tracking-tight">{selectedDistrict.district}</h2>

                                <div className="mt-6 flex flex-wrap items-center gap-2">
                                    <div className={cn(
                                        "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-black uppercase tracking-widest",
                                        selectedDistrict.overall_risk_tier === 'Critical' ? 'bg-rose-500/10 border-rose-500/20 text-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.1)]' :
                                            selectedDistrict.overall_risk_tier === 'High' ? 'bg-orange-500/10 border-orange-500/20 text-orange-500' :
                                                'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                                    )}>
                                        <ShieldAlert className="h-3.5 w-3.5" />
                                        {selectedDistrict.overall_risk_tier} Risk
                                    </div>

                                    {/* Data Source Badge */}
                                    <div className={cn(
                                        "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[10px] font-black uppercase tracking-widest",
                                        selectedDistrict.data_source === 'Live IDSP'
                                            ? 'bg-brand-500/10 border-brand-500/30 text-brand-400'
                                            : 'bg-slate-800/50 border-slate-700 text-slate-400'
                                    )}>
                                        <Activity className="h-3.5 w-3.5" />
                                        {selectedDistrict.data_source}
                                    </div>

                                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-auto">Confidence: {(selectedDistrict.overall_risk_score * 100).toFixed(0)}%</div>
                                </div>
                            </div>

                            {/* Body Panel */}
                            <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar bg-slate-50/50 dark:bg-slate-900/20">
                                <section>
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-6 flex items-center gap-2">
                                        <Activity className="h-3.5 w-3.5" />
                                        Disease-Specific Indices
                                    </h4>
                                    <div className="space-y-4">
                                        {selectedDistrict.diseases.map((d, i) => (
                                            <div key={i} className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-5 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/60 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm">
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-slate-900 dark:text-white text-sm tracking-tight">{d.disease}</span>
                                                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Active Monitoring</span>
                                                    </div>
                                                    <div className={cn(
                                                        "text-[10px] font-black px-2.5 py-1 rounded-lg border",
                                                        d.risk_tier === 'Critical' ? 'border-rose-500/30 text-rose-600 dark:text-rose-500 bg-rose-500/5' :
                                                            d.risk_tier === 'High' ? 'border-orange-500/30 text-orange-600 dark:text-orange-500 bg-orange-500/5' :
                                                                'border-slate-200 dark:border-slate-800 text-slate-500'
                                                    )}>
                                                        {d.risk_tier.toUpperCase()}
                                                    </div>
                                                </div>
                                                <div className="relative h-2 w-full rounded-full bg-slate-100 dark:bg-slate-900 overflow-hidden ring-1 ring-slate-200 dark:ring-slate-800/50">
                                                    <div
                                                        className={cn("h-full transition-all duration-1000", d.risk_tier === 'Critical' ? 'bg-rose-500' : d.risk_tier === 'High' ? 'bg-orange-500' : 'bg-brand-500')}
                                                        style={{ width: `${d.risk_score * 100}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                <section className="rounded-3xl bg-brand-500/5 p-6 border border-brand-500/10 relative overflow-hidden group shadow-sm transition-colors">
                                    <div className="absolute top-0 right-0 p-4 opacity-10 transition-opacity group-hover:opacity-20 transform -rotate-12">
                                        <ShieldAlert className="h-16 w-16 text-brand-600 dark:text-brand-500" />
                                    </div>
                                    <h4 className="text-xs font-black text-brand-600 dark:text-brand-400 mb-4 flex items-center gap-2 uppercase tracking-widest">
                                        Surveillance Protocols
                                    </h4>
                                    <div className="space-y-4 relative z-10">
                                        <div className="flex gap-4">
                                            <div className="h-7 w-7 rounded-lg bg-brand-500/10 flex items-center justify-center shrink-0 border border-brand-500/20">
                                                <Info className="h-4 w-4 text-brand-600 dark:text-brand-500" />
                                            </div>
                                            <div>
                                                <h5 className="text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1 leading-none">Vector Suppression</h5>
                                                <p className="text-[10px] text-slate-500 leading-relaxed">Local deployment for stagnant water surveys in {selectedDistrict.district}.</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-4">
                                            <div className="h-7 w-7 rounded-lg bg-orange-500/10 flex items-center justify-center shrink-0 border border-orange-500/20">
                                                <Activity className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                                            </div>
                                            <div>
                                                <h5 className="text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1 leading-none">Symptomatic Tracking</h5>
                                                <p className="text-[10px] text-slate-500 leading-relaxed">Monitoring fever clusters at district PHCs.</p>
                                            </div>
                                        </div>
                                    </div>
                                </section>
                            </div>

                            <div className="p-8 border-t border-slate-200 dark:border-slate-800/50 bg-white dark:bg-slate-900/60 backdrop-blur-md transition-colors">
                                <button className="group w-full rounded-2xl bg-slate-900 dark:bg-white p-4 font-black text-white dark:text-slate-950 transition-all hover:bg-brand-600 dark:hover:bg-brand-500 hover:text-white flex items-center justify-center gap-3 active:scale-[0.98] shadow-md">
                                    <span className="text-xs uppercase tracking-widest">Dispatch Report</span>
                                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </button>
                            </div>
                        </div>
                    )}
                </aside>
            </div>
        </div>
    );
};

export default MapPage;
