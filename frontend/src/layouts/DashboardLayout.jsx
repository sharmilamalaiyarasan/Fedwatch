import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';

const DashboardLayout = () => {
    return (
        <div className="flex h-screen w-full bg-white dark:bg-slate-950 overflow-hidden transition-colors duration-300">
            <Sidebar />
            <main className="relative flex-1 min-w-0 h-screen overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-950">
                <Outlet />
            </main>
        </div>
    );
};

export default DashboardLayout;
