import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, User, MapPin, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

import ThemeToggle from '../components/ThemeToggle';

const RegisterPage = () => {
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        state: '',
        district: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            return setError('Passwords do not match');
        }

        setLoading(true);
        try {
            await register({
                email: formData.email,
                password: formData.password,
                state: formData.state,
                district: formData.district
            });
            navigate('/login');
        } catch (err) {
            setError(err.response?.data?.detail || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-950 px-6 py-12 transition-colors duration-300">
            <div className="absolute top-8 right-8 z-50">
                <ThemeToggle />
            </div>

            <div className="absolute top-0 right-0 h-96 w-96 rounded-full bg-brand-500/5 blur-[100px]"></div>
            <div className="absolute bottom-0 left-0 h-96 w-96 rounded-full bg-blue-500/5 blur-[100px]"></div>

            <div className="z-10 w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/50 p-8 backdrop-blur-xl md:p-10 shadow-xl dark:shadow-2xl transition-all">
                <div className="mb-10 text-center">
                    <Link to="/" className="inline-flex items-center gap-2 mb-4">
                        <Shield className="h-10 w-10 text-brand-600 dark:text-brand-500" />
                        <span className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">FedWatch</span>
                    </Link>
                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">Create your account</h2>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Join the intelligence network</p>
                </div>

                {error && (
                    <div className="mb-6 rounded-lg bg-rose-500/10 p-3 text-sm font-medium text-rose-500 border border-rose-500/20">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-4">
                        <div className="relative">
                            <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400 dark:text-slate-500" />
                            <input
                                name="email"
                                type="email"
                                required
                                placeholder="Email address"
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 py-2.5 pl-10 pr-4 text-slate-900 dark:text-white outline-none transition-all focus:border-brand-500 dark:focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                                onChange={handleChange}
                            />
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400 dark:text-slate-500" />
                            <input
                                name="password"
                                type="password"
                                required
                                placeholder="Password"
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 py-2.5 pl-10 pr-4 text-slate-900 dark:text-white outline-none transition-all focus:border-brand-500 dark:focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                                onChange={handleChange}
                            />
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400 dark:text-slate-500" />
                            <input
                                name="confirmPassword"
                                type="password"
                                required
                                placeholder="Confirm Password"
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 py-2.5 pl-10 pr-4 text-slate-900 dark:text-white outline-none transition-all focus:border-brand-500 dark:focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="relative">
                            <Globe className="absolute left-3 top-3 h-5 w-5 text-slate-400 dark:text-slate-500" />
                            <input
                                name="state"
                                type="text"
                                required
                                placeholder="State"
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 py-2.5 pl-10 pr-4 text-slate-900 dark:text-white outline-none transition-all focus:border-brand-500 dark:focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                                onChange={handleChange}
                            />
                        </div>
                        <div className="relative">
                            <MapPin className="absolute left-3 top-3 h-5 w-5 text-slate-400 dark:text-slate-500" />
                            <input
                                name="district"
                                type="text"
                                required
                                placeholder="District"
                                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 py-2.5 pl-10 pr-4 text-slate-900 dark:text-white outline-none transition-all focus:border-brand-500 dark:focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center rounded-xl bg-brand-600 py-3 font-bold text-white transition-all hover:bg-brand-500 hover:shadow-[0_0_20px_rgba(14,165,233,0.3)] disabled:opacity-50"
                    >
                        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Create Account'}
                    </button>
                </form>

                <p className="mt-8 text-center text-sm text-slate-500">
                    Already have an account?{' '}
                    <Link to="/login" className="font-semibold text-brand-600 dark:text-brand-500 hover:text-brand-500 dark:hover:text-brand-400">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
};

// Simplified Globe icon since Lucide might not have it or I misremembered
const Globe = (props) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
);

export default RegisterPage;
