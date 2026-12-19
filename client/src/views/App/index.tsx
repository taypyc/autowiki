import React, { useEffect } from 'react';
import {
    BrowserRouter,
    Link,
    Navigate,
    Route,
    Routes,
    useLocation,
} from 'react-router-dom';
import { Toaster } from 'sonner';

import { VehicleDetailView } from '../VehicleDetailView';
import { WikiCatalog } from '../WikiCatalog';

const RouteEffects: React.FC = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [pathname]);

    return null;
};

export const App: React.FC = () => {
    return (
        <BrowserRouter>
            <RouteEffects />
            <div className="min-h-screen bg-stone-50 text-stone-800 antialiased">
                <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/95 backdrop-blur-xs">
                    <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
                        <Link to="/" className="flex items-baseline gap-2 text-left">
                            <span className="font-serif text-xl font-bold tracking-tight text-stone-900">
                                AutoWiki
                            </span>
                            <span className="hidden text-xs text-stone-400 sm:inline">
                                Open Automotive Encyclopedia
                            </span>
                        </Link>
                    </div>
                </header>

                <Routes>
                    <Route path="/" element={<WikiCatalog />} />
                    <Route path="/vehicles/:slug" element={<VehicleDetailView />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                <Toaster position="bottom-center" richColors />
            </div>
        </BrowserRouter>
    );
};
