import React from 'react';

import { useCommentsStore } from '../../data/stores/useCommentsStore';
import { InputPlus } from '../components/InputPlus';
import { InputComment } from '../components/InputComment';

export const CommentsList: React.FC = () => {
    const [
        comments,
        createComment,
        updateComment,
        removeComment,
        voteComment,
    ] = useCommentsStore((state) => [
        state.comments,
        state.createComment,
        state.updateComment,
        state.removeComment,
        state.voteComment,
    ]);

    return (
        <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
            <p className="mb-5">
                <img
                    src="https://placehold.co/900x600"
                    alt="Placeholder Image"
                    width={900}
                    height={600}
                    className="h-auto w-full rounded-md"
                />
            </p>
            <p className="mb-8 text-[15px] leading-relaxed text-slate-700">
                It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout. The point of using Lorem Ipsum is that it has a more-or-less normal distribution of letters, as opposed to using 'Content here, content here', making it look like readable English. Many desktop publishing packages and web page editors now use Lorem Ipsum as their default model text, and a search for 'lorem ipsum' will uncover many web sites still in their infancy. Various versions have evolved over the years, sometimes by accident, sometimes on purpose (injected humour and the like).
            </p>

            <section className="mb-8">
                <InputPlus
                    onAdd={(title, author) => {
                        if (title) {
                            createComment(title, undefined, author);
                        }
                    }}
                />
            </section>

            <section className="space-y-6">
                {!comments.length && (
                    <p className="py-6 text-center text-sm text-slate-400">
                        There are no comments yet.
                    </p>
                )}
                {comments.map((comment) => (
                    <InputComment
                        key={comment.id}
                        comment={comment}
                        onReply={(parentId, title, author) =>
                            createComment(title, parentId, author)
                        }
                        onEdited={updateComment}
                        onRemoved={removeComment}
                        onVote={voteComment}
                    />
                ))}
            </section>
        </article>
    );
};
