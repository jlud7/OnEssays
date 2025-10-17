import React, { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';

export function useDarkMode() {
  const [darkMode, setDarkMode] = useState(() => {
    // Check localStorage first, then system preference
    const stored = localStorage.getItem('darkMode');
    if (stored !== null) {
      return stored === 'true';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    // Apply dark mode class to html element
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    // Save preference
    localStorage.setItem('darkMode', darkMode.toString());
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(!darkMode);

  return [darkMode, toggleDarkMode];
}

export default function DarkModeToggle({ className = '' }) {
  const [darkMode, toggleDarkMode] = useDarkMode();

  return (
    <button
      onClick={toggleDarkMode}
      className={`fixed bottom-6 left-6 p-3 rounded-full shadow-lg backdrop-blur-sm transition-all hover:scale-110 active:scale-95 z-50 ${
        darkMode
          ? 'bg-slate-700/90 text-yellow-300 hover:bg-slate-600/90'
          : 'bg-white/90 text-gray-700 hover:bg-gray-100/90'
      } border ${darkMode ? 'border-slate-600' : 'border-gray-200'} ${className}`}
      title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {darkMode ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
