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
import { Footer } from '@components/Footer';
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
            <div className="flex min-h-screen flex-col bg-[#f5f5f7] text-stone-900 antialiased">
                <header className="apple-glass-bar sticky top-0 z-10 border-b border-white/10 text-white">
                    <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5">
                        <Link
                            to="/"
                            className="flex items-baseline gap-2 text-left transition-opacity active:opacity-75 hover:opacity-85"
                        >
                            <span className="text-xl font-semibold tracking-tight text-white">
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
                                        className="cursor-pointer rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-white transition duration-100 ease-out hover:bg-white/20 active:scale-[0.97] motion-reduce:active:scale-100"
                                    >
                                        Sign out
                                    </Button>
                                </>
                            ) : (
                                <Link
                                    to="/auth"
                                    className="rounded-full bg-white px-3.5 py-1 text-xs font-medium text-black transition duration-100 ease-out hover:bg-neutral-200 active:scale-[0.97] motion-reduce:active:scale-100"
                                >
                                    Account
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                <div className="flex-1">
                    <Routes>
                        <Route path="/" element={<WikiCatalog />} />
                        <Route
                            path="/auth"
                            element={
                                user ? <Navigate to="/" replace /> : <AuthView />
                            }
                        />
                        <Route
                            path="/vehicles/:slug"
                            element={<VehicleDetailView />}
                        />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </div>
                <Footer />
                <Toaster position="bottom-center" richColors />
                <SpeedInsights />
            </div>
        </BrowserRouter>
    );
};
