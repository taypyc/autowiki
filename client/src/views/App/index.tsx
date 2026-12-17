import React from 'react';
import { Toaster } from 'sonner';

import { CommentsList } from '../CommentsList';

export const App: React.FC = () => {
    return (
        <div className="min-h-screen bg-white text-slate-800 antialiased">
            <CommentsList />
            <Toaster position="bottom-center" richColors />
        </div>
    );
};
