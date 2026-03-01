import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ArrowRight, Activity, Bell, Globe, TrendingUp } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';

const LandingPage = () => {
    return (
        <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 selection:bg-brand-500/30 transition-colors duration-300">
            {/* Navbar */}
            <nav className="fixed top-0 z-50 flex w-full items-center justify-between border-b border-slate-200 dark:border-slate-800/50 bg-white/80 dark:bg-slate-950/80 px-6 py-4 backdrop-blur-xl md:px-12 transition-colors duration-300">
                <div className="flex items-center gap-2">
                    <Shield className="h-8 w-8 text-brand-600 dark:text-brand-500" />
                    <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">FedWatch</span>
                </div>
                <div className="flex items-center gap-6">
                    <ThemeToggle />
                    <Link to="/login" className="text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-brand-600 dark:hover:text-white transition-colors">Login</Link>
                    <Link to="/register" className="rounded-full bg-brand-600 px-6 py-2 text-sm font-semibold text-white transition-all hover:bg-brand-500 hover:shadow-[0_0_20px_rgba(14,165,233,0.3)]">
                        Join Now
                    </Link>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="relative overflow-hidden pt-32 pb-20 md:pt-48 md:pb-32">
                <div className="absolute top-0 right-0 -mr-20 -mt-20 h-96 w-96 rounded-full bg-brand-500/10 blur-[120px]"></div>
                <div className="absolute bottom-0 left-0 -ml-20 -mb-20 h-96 w-96 rounded-full bg-blue-500/10 blur-[120px]"></div>

                <div className="container mx-auto px-6 text-center md:px-12">
                    <div className="mx-auto max-w-4xl text-center flex flex-col items-center">
                        <h1 className="mb-6 text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-7xl">
                            Predicting Outbreaks Before They <span className="bg-gradient-to-r from-brand-500 to-blue-600 dark:from-brand-400 dark:to-blue-500 bg-clip-text text-transparent">Strike</span>
                        </h1>
                        <p className="mb-10 text-lg leading-relaxed text-slate-600 dark:text-slate-400 md:text-xl">
                            FedWatch uses advanced machine learning to provide early warning signals for infectious diseases across India. Protecting communities through data-driven outbreak intelligence.
                        </p>
                        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                            <Link to="/register" className="group flex items-center gap-2 rounded-full bg-brand-600 px-8 py-4 text-lg font-bold text-white transition-all hover:bg-brand-500 hover:scale-105 active:scale-95">
                                Get Started
                                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                            </Link>
                            <a href="#how-it-works" className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 px-8 py-4 text-lg font-bold text-slate-700 dark:text-slate-300 backdrop-blur-sm transition-all hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white shadow-sm">
                                Learn More
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* Stats Section */}
            <section className="border-y border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 py-16 backdrop-blur-sm transition-colors duration-300">
                <div className="container mx-auto px-6 md:px-12">
                    <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
                        <div className="text-center">
                            <p className="text-4xl font-bold text-slate-900 dark:text-white">700+</p>
                            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Districts Monitored</p>
                        </div>
                        <div className="text-center">
                            <p className="text-4xl font-bold text-brand-600 dark:text-brand-500">24/7</p>
                            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Live Analysis</p>
                        </div>
                        <div className="text-center">
                            <p className="text-4xl font-bold text-slate-900 dark:text-white">95%</p>
                            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Data Coverage</p>
                        </div>
                        <div className="text-center">
                            <p className="text-4xl font-bold text-rose-500">12</p>
                            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Districts at High Risk</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section id="how-it-works" className="py-24 md:py-32">
                <div className="container mx-auto px-6 md:px-12">
                    <div className="mb-20 text-center">
                        <h2 className="mb-4 text-3xl font-bold text-slate-900 dark:text-white md:text-5xl">How It Works</h2>
                        <p className="mx-auto max-w-2xl text-slate-600 dark:text-slate-400">Our pipeline combines raw health surveillance data with predictive models to deliver early warning alerts to relevant stakeholders.</p>
                    </div>

                    <div className="grid gap-12 md:grid-cols-3">
                        {[
                            { icon: Activity, title: 'ML Prediction', desc: 'Models analyze weekly trends to calculate outbreak probabilities for multiple diseases.' },
                            { icon: TrendingUp, title: 'Risk Assessment', desc: 'Probability scores are translated into clear risk tiers (Low, Moderate, High, Critical).' },
                            { icon: Bell, title: 'Instant Alerting', desc: 'When risks exceed thresholds, notifications are instantly dispatched to affected regions.' }
                        ].map((feature, idx) => (
                            <div key={idx} className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-8 pt-12 transition-all hover:border-brand-500/50 shadow-sm hover:shadow-md">
                                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600/10 text-brand-600 dark:text-brand-500 group-hover:bg-brand-600 group-hover:text-white transition-all">
                                    <feature.icon className="h-8 w-8" />
                                </div>
                                <h3 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">{feature.title}</h3>
                                <p className="leading-relaxed text-slate-600 dark:text-slate-400">{feature.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <footer className="border-t border-slate-200 dark:border-slate-800 py-12 text-center text-slate-500 transition-colors duration-300">
                <div className="flex justify-center gap-2 mb-4">
                    <Shield className="h-5 w-5 text-brand-600 dark:text-brand-500" />
                    <span className="font-bold text-slate-700 dark:text-slate-300">FedWatch</span>
                </div>
                <p>&copy; 2026 FedWatch Intelligence. All rights reserved.</p>
            </footer>
        </div>
    );
};

export default LandingPage;
