import React, { useEffect } from 'react';
import {
    BrowserRouter,
    Link,
    Navigate,
    Route,
    Routes,
} from 'react-router-dom';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Toaster } from 'sonner';

import { Button } from '@components/Button';
import { ScrollToTop } from '@components/ScrollToTop';
import { useAuthStore } from '@stores/useAuthStore';

import { AuthView } from '../AuthView';
import { VehicleDetailView } from '../VehicleDetailView';
import { WikiCatalog } from '../WikiCatalog';

export const App: React.FC = () => {
    const [user, hydrate, signOut] = useAuthStore((state) => [
        state.user,
        state.hydrate,
        state.signOut,
    ]);

    useEffect(() => {
        void hydrate();
    }, [hydrate]);

    return (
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

                        <div className="flex items-center gap-3 text-sm">
                            {user ? (
                                <>
                                    <span className="hidden text-xs text-neutral-300 sm:inline">
                                        {user.name}
                                    </span>
                                    <Button
                                        variant="unstyled"
                                        onClick={signOut}
                                        className="cursor-pointer rounded border border-neutral-700 px-3 py-1 text-xs font-medium text-white transition hover:bg-neutral-800"
                                    >
                                        Sign out
                                    </Button>
                                </>
                            ) : (
                                <Link
                                    to="/auth"
                                    className="rounded bg-white px-3 py-1 text-xs font-medium text-black transition hover:bg-neutral-200"
                                >
                                    Account
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                <Routes>
                    <Route path="/" element={<WikiCatalog />} />
                    <Route
                        path="/auth"
                        element={
                            user ? <Navigate to="/" replace /> : <AuthView />
                        }
                    />
                    <Route path="/vehicles/:slug" element={<VehicleDetailView />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                <Toaster position="bottom-center" richColors />
                <SpeedInsights />
            </div>
        </BrowserRouter>
    );
};
