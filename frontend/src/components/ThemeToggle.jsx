import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { cn } from '../utils/cn';

const ThemeToggle = ({ className }) => {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            onClick={toggleTheme}
            className={cn(
                "relative flex h-9 w-16 cursor-pointer items-center rounded-full p-1 transition-all duration-300 focus:outline-none",
                theme === 'dark' ? "bg-slate-800" : "bg-slate-200",
                className
            )}
            aria-label="Toggle theme"
        >
            <div
                className={cn(
                    "flex h-7 w-7 transform items-center justify-center rounded-full bg-white shadow-md transition-all duration-500",
                    theme === 'dark' ? "translate-x-7 bg-slate-900" : "translate-x-0"
                )}
            >
                {theme === 'dark' ? (
                    <Moon className="h-4 w-4 text-brand-400" />
                ) : (
                    <Sun className="h-4 w-4 text-amber-500" />
                )}
            </div>
            <div className="absolute left-2 text-[8px] font-bold text-slate-500 opacity-50 dark:opacity-0 transition-opacity">
                LIGHT
            </div>
            <div className="absolute right-2 text-[8px] font-bold text-slate-400 opacity-0 dark:opacity-50 transition-opacity">
                DARK
            </div>
        </button>
    );
};

export default ThemeToggle;
