import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import {
    User, MapPin, Shield, Mail, Lock, Save,
    Loader2, CheckCircle2, AlertCircle, ChevronDown,
    Globe, Smartphone, Fingerprint, Eye, EyeOff, X
} from 'lucide-react';
import { cn } from '../utils/cn';

const STATE_DISTRICTS = {
    "Kerala": ["Ernakulam", "Thrissur", "Kozhikode", "Malappuram", "Thiruvananthapuram", "Pathanamthitta", "Kollam", "Kottayam", "Idukki", "Palakkad", "Alappuzha", "Wayanad", "Kannur", "Kasaragod"],
    "Karnataka": ["Mysuru", "Ballari", "Bengaluru", "Belagavi", "Mangaluru", "Kalaburagi", "Tumkur", "Udupi", "Shivamogga", "Vijayapura"],
    "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Tirunelveli", "Vellore", "Erode", "Thoothukudi", "Dindigul"],
    "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Khammam", "Nalgonda", "Adilabad", "Mahbubnagar"],
    "Andhra Pradesh": ["Visakhapatnam", "Guntur", "Vijayawada", "Tirupati", "Kurnool", "Rajahmundry", "Nellore", "Kakinada", "Alluri Sitharama Raju"],
};

const ProfilePage = () => {
    const { user, updateUser } = useAuth();
    const [formData, setFormData] = useState({
        state: user?.state || 'Kerala',
        district: user?.district || 'Ernakulam'
    });
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState({ type: null, message: '' });

    // Password Reset State
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordData, setPasswordData] = useState({ current: '', new: '', confirm: '' });
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordStatus, setPasswordStatus] = useState({ type: null, message: '' });
    const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });

    useEffect(() => {
        if (user) {
            setFormData({
                state: user.state,
                district: user.district
            });
        }
    }, [user]);

    const handleSave = async () => {
        setSaving(true);
        setStatus({ type: null, message: '' });

        try {
            const response = await api.put(`/update-profile?email=${user.email}`, {
                state: formData.state,
                district: formData.district
            });
            updateUser(response.data);
            setStatus({ type: 'success', message: 'Success! Your surveillance region has been updated.' });
        } catch (error) {
            console.error("Failed to update profile:", error);
            setStatus({ type: 'error', message: 'Update failed. Please check your connection.' });
        } finally {
            setSaving(false);
            setTimeout(() => setStatus({ type: null, message: '' }), 4000);
        }
    };

    const handlePasswordUpdate = async (e) => {
        e.preventDefault();
        if (passwordData.new !== passwordData.confirm) {
            setPasswordStatus({ type: 'error', message: 'Passwords do not match!' });
            return;
        }

        setPasswordSaving(true);
        setPasswordStatus({ type: null, message: '' });

        try {
            await api.post(`/update-password?email=${user.email}`, {
                current_password: passwordData.current,
                new_password: passwordData.new
            });
            setPasswordStatus({ type: 'success', message: 'Password updated successfully!' });
            setTimeout(() => {
                setShowPasswordModal(false);
                setPasswordData({ current: '', new: '', confirm: '' });
                setPasswordStatus({ type: null, message: '' });
            }, 2000);
        } catch (error) {
            setPasswordStatus({ type: 'error', message: error.response?.data?.detail || 'Failed to update password.' });
        } finally {
            setPasswordSaving(false);
        }
    };

    return (
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-slate-50/50 dark:bg-slate-950/20 transition-colors">
            <div className="mx-auto max-w-5xl animate-in fade-in slide-in-from-bottom-4 duration-700">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <div className="h-1 w-8 bg-brand-600 dark:bg-brand-500 rounded-full"></div>
                            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-600 dark:text-brand-500">Security Sector</span>
                        </div>
                        <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight transition-colors">Agent Profile</h1>
                        <p className="mt-2 text-slate-600 dark:text-slate-400 text-sm max-w-md">Customize your surveillance parameters and secure your access credentials.</p>
                    </div>

                    <div className="flex items-center gap-4">
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className={cn(
                                "group relative overflow-hidden flex items-center gap-3 rounded-2xl px-8 py-4 font-black text-xs uppercase tracking-widest text-white transition-all shadow-xl disabled:opacity-50",
                                status.type === 'success' ? "bg-emerald-600 shadow-emerald-900/20" : "bg-slate-900 dark:bg-brand-600 shadow-brand-900/20 hover:scale-[1.02] active:scale-[0.98]"
                            )}
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
                            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> :
                                status.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                            {saving ? 'Updating...' : status.type === 'success' ? 'Saved' : 'Push Changes'}
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                    {/* Left Column: Identity Card */}
                    <div className="lg:col-span-4 space-y-6">
                        <div className="group relative overflow-hidden rounded-[2.5rem] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-1 backdrop-blur-2xl transition-all hover:border-slate-300 dark:hover:border-slate-700 shadow-sm">
                            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-brand-600/10 dark:from-brand-600/20 to-transparent"></div>

                            <div className="relative p-8 flex flex-col items-center text-center">
                                <div className="relative mb-6">
                                    <div className="absolute -inset-1 rounded-[2rem] bg-gradient-to-tr from-brand-600 to-blue-600 opacity-10 dark:opacity-20 blur group-hover:opacity-30 dark:group-hover:opacity-40 transition-opacity"></div>
                                    <div className="relative h-24 w-24 rounded-[1.8rem] bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 flex items-center justify-center text-2xl font-black text-slate-900 dark:text-white shadow-xl">
                                        {user?.email?.[0].toUpperCase()}
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 h-8 w-8 rounded-xl bg-emerald-500 border-4 border-white dark:border-slate-900 flex items-center justify-center shadow-lg">
                                        <Shield className="h-3.5 w-3.5 text-white dark:text-slate-900 fill-white dark:fill-slate-900" />
                                    </div>
                                </div>

                                <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight leading-tight mb-1">
                                    {user?.email?.split('@')[0]}
                                </h3>
                                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 mb-6">
                                    <div className="h-1 w-1 rounded-full bg-emerald-500 dark:bg-emerald-400"></div>
                                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate max-w-[120px] uppercase tracking-wider">{user?.email}</span>
                                </div>

                                <div className="w-full space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800/50">
                                    <div className="flex items-center justify-between text-xs px-2">
                                        <span className="text-slate-500 font-bold uppercase tracking-widest">Clearance</span>
                                        <span className="text-brand-600 dark:text-brand-400 font-black tracking-widest">LEVEL 04</span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs px-2">
                                        <span className="text-slate-500 font-bold uppercase tracking-widest">Active Site</span>
                                        <span className="text-slate-900 dark:text-white font-bold">{user?.district}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs px-2">
                                        <span className="text-slate-500 font-bold uppercase tracking-widest">Status</span>
                                        <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                                            <div className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse"></div>
                                            Operational
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Security Metadata */}
                        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/20 p-6 space-y-4 shadow-sm">
                            <div className="flex items-start gap-4 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-100 dark:border-white/[0.03]">
                                <Fingerprint className="h-5 w-5 text-brand-600 dark:text-brand-500 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider mb-1 transition-colors">Identity Verified</h4>
                                    <p className="text-[10px] text-slate-500 leading-relaxed transition-colors">Multifactor authentication is active for this terminal session.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-100 dark:border-white/[0.03]">
                                <Globe className="h-5 w-5 text-blue-600 dark:text-blue-500 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider mb-1 transition-colors">Geospatial Link</h4>
                                    <p className="text-[10px] text-slate-500 leading-relaxed transition-colors">Intelligence parameters are synchronized with your regional node.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Interactive Settings */}
                    <div className="lg:col-span-8 space-y-8">

                        {/* Region Settings Card */}
                        <div className="rounded-[2.5rem] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30 p-10 relative overflow-hidden group shadow-sm transition-colors">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/5 blur-[80px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
                            <div className="relative">
                                <div className="flex items-center gap-3 mb-8">
                                    <div className="h-10 w-10 rounded-2xl bg-brand-600/10 dark:bg-brand-500/10 flex items-center justify-center text-brand-600 dark:text-brand-500">
                                        <MapPin className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight transition-colors">Intelligence Parameters</h3>
                                        <p className="text-xs text-slate-500 transition-colors">Define your primary surveillance theater.</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Target State</label>
                                            <Globe className="h-3 w-3 text-slate-700" />
                                        </div>
                                        <div className="relative group/select">
                                            <select
                                                value={formData.state}
                                                onChange={(e) => setFormData({ ...formData, state: e.target.value, district: STATE_DISTRICTS[e.target.value][0] })}
                                                className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 px-5 py-4 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 transition-all appearance-none cursor-pointer"
                                            >
                                                {Object.keys(STATE_DISTRICTS).map(s => <option key={s} value={s} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{s}</option>)}
                                            </select>
                                            <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none group-hover/select:text-brand-600 dark:group-hover/select:text-brand-400 transition-colors" />
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Assigned District</label>
                                            <MapPin className="h-3 w-3 text-slate-700" />
                                        </div>
                                        <div className="relative group/select">
                                            <select
                                                value={formData.district}
                                                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                                                className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 px-5 py-4 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 transition-all appearance-none cursor-pointer"
                                            >
                                                {STATE_DISTRICTS[formData.state]?.map(d => <option key={d} value={d} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{d}</option>)}
                                            </select>
                                            <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none group-hover/select:text-brand-600 dark:group-hover/select:text-brand-400 transition-colors" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Security Section Card */}
                        <div className="rounded-[2.5rem] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30 p-10 relative overflow-hidden shadow-sm transition-colors">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                                <div className="flex items-center gap-4">
                                    <div className="h-12 w-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-500 transition-colors">
                                        <Lock className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest mb-1 transition-colors">Security Credentials</h3>
                                        <p className="text-xs text-slate-500 transition-colors">Regular rotation of security protocol credentials is recommended.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowPasswordModal(true)}
                                    type="button"
                                    className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 px-6 py-3 text-xs font-black uppercase tracking-widest text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-all active:scale-95 shadow-sm"
                                >
                                    <Lock className="h-4 w-4" />
                                    Change Password
                                </button>
                            </div>
                        </div>

                        {/* Status Messaging (Floating Style) */}
                        {status.message && (
                            <div className={cn(
                                "flex items-center gap-4 p-5 rounded-3xl border-2 shadow-2xl animate-in slide-in-from-right-4 duration-500",
                                status.type === 'success' ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                            )}>
                                <div className={cn("h-10 w-10 rounded-2xl flex items-center justify-center", status.type === 'success' ? "bg-emerald-500/20" : "bg-rose-500/20")}>
                                    {status.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                                </div>
                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest mb-0.5">{status.type === 'success' ? 'Protocol Success' : 'Protocol Alert'}</p>
                                    <p className="text-sm font-medium opacity-80">{status.message}</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Password Modal */}
            {showPasswordModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-md bg-white/60 dark:bg-slate-950/60 transition-colors">
                    <div className="relative w-full max-w-md animate-in zoom-in-95 fade-in duration-300">
                        <div className="rounded-[2.5rem] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-3xl transition-colors">
                            <button
                                onClick={() => setShowPasswordModal(false)}
                                className="absolute top-6 right-6 h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition"
                            >
                                <X className="h-5 w-5" />
                            </button>

                            <div className="flex items-center gap-4 mb-10">
                                <div className="h-14 w-14 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-500 transition-colors">
                                    <Lock className="h-7 w-7" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight transition-colors">Update Password</h2>
                                    <p className="text-xs text-slate-500 transition-colors">Modify your security sector access key.</p>
                                </div>
                            </div>

                            <form onSubmit={handlePasswordUpdate} className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Current Password</label>
                                    <div className="relative">
                                        <input
                                            type={showPasswords.current ? "text" : "password"}
                                            required
                                            value={passwordData.current}
                                            onChange={(e) => setPasswordData({ ...passwordData, current: e.target.value })}
                                            className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-5 py-4 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-brand-500 transition-all pr-12 shadow-sm"
                                            placeholder="••••••••"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400"
                                        >
                                            {showPasswords.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">New Password</label>
                                    <div className="relative">
                                        <input
                                            type={showPasswords.new ? "text" : "password"}
                                            required
                                            value={passwordData.new}
                                            onChange={(e) => setPasswordData({ ...passwordData, new: e.target.value })}
                                            className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-5 py-4 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-brand-500 transition-all pr-12 shadow-sm"
                                            placeholder="••••••••"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400"
                                        >
                                            {showPasswords.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Confirm New Password</label>
                                    <div className="relative">
                                        <input
                                            type={showPasswords.confirm ? "text" : "password"}
                                            required
                                            value={passwordData.confirm}
                                            onChange={(e) => setPasswordData({ ...passwordData, confirm: e.target.value })}
                                            className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-5 py-4 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-brand-500 transition-all pr-12 shadow-sm"
                                            placeholder="••••••••"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400"
                                        >
                                            {showPasswords.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </div>

                                {passwordStatus.message && (
                                    <div className={cn(
                                        "flex items-center gap-3 p-4 rounded-2xl border animate-in slide-in-from-top-2",
                                        passwordStatus.type === 'success' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                                    )}>
                                        {passwordStatus.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                                        <p className="text-xs font-bold leading-tight">{passwordStatus.message}</p>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={passwordSaving}
                                    className="w-full flex items-center justify-center gap-3 rounded-2xl bg-slate-900 dark:bg-brand-600 py-5 text-xs font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-brand-950/30 hover:bg-brand-500 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                                >
                                    {passwordSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <span>Update Logic</span>}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProfilePage;
