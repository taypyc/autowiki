import React from 'react';

import { CommentsList } from '../CommentsList';

export const App: React.FC = () => {
    return (
        <div className="min-h-screen bg-white text-slate-800 antialiased">
            <CommentsList />
        </div>
    );
};
