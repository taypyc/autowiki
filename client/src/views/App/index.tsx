import React from 'react';
import {
    BrowserRouter,
    Link,
    Navigate,
    Route,
    Routes,
} from 'react-router-dom';
import { Toaster } from 'sonner';

import { ScrollToTop } from '@components/ScrollToTop';

import { VehicleDetailView } from '../VehicleDetailView';
import { WikiCatalog } from '../WikiCatalog';

export const App: React.FC = () => (
    <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen bg-stone-50 text-stone-800 antialiased">
            <header className="sticky top-0 z-10 border-b border-neutral-800 bg-black text-white">
                <div className="mx-auto flex max-w-7xl items-center justify-between p-4">
                    <Link to="/" className="flex items-baseline gap-2 text-left">
                        <span className="text-xl font-bold tracking-tight text-white">
                            AutoWiki
                        </span>
                        <span className="hidden text-xs text-neutral-400 sm:inline">
                            Car catalog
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
