import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => (
    <footer className="border-t border-black/6 bg-white/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 p-4 text-xs text-stone-500 sm:flex-row sm:items-center">
            <Link
                to="/"
                className="flex items-baseline gap-2 text-left transition-opacity active:opacity-75 hover:opacity-85"
            >
                <span className="text-xl font-semibold tracking-tight text-stone-900">
                    AutoWiki
                </span>
                <span className="text-xs">Car catalog</span>
            </Link>

            <nav
                aria-label="Footer navigation"
                className="flex flex-wrap items-center gap-4"
            >
                <Link
                    to="/"
                    className="transition-colors hover:text-stone-900"
                >
                    Catalog
                </Link>
                <Link
                    to="/auth"
                    className="transition-colors hover:text-stone-900"
                >
                    Account
                </Link>
            </nav>
        </div>
    </footer>
);
