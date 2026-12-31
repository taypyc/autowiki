import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bold, Code, Italic, Link2, Unlink } from 'lucide-react';

import { Button } from '@components/Button';
import { Input } from '@components/Input';
import { sanitizeCommentHtml } from '@utils/sanitizeHtml';
import { isValidHttpUrl } from '@utils/validation';

import type {
    ActiveTags,
    FormatTag,
    InlineTag,
    RichTextEditorProps,
} from './types';

const EMPTY_ACTIVE_TAGS: ActiveTags = {
    strong: false,
    i: false,
    code: false,
    a: false,
};

const ZERO_WIDTH_SPACE = '\u200b';

const matchesTag = (node: Node, tag: FormatTag): node is HTMLElement => {
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    const name = (node as HTMLElement).tagName.toLowerCase();
    if (tag === 'strong') return name === 'strong' || name === 'b';
    if (tag === 'i') return name === 'i' || name === 'em';
    return name === tag;
};

const findAncestor = (
    node: Node | null,
    tag: FormatTag,
    root: HTMLElement
): HTMLElement | null => {
    let curr: Node | null = node;
    while (curr && curr !== root) {
        if (matchesTag(curr, tag)) return curr;
        curr = curr.parentNode;
    }
    return null;
};

const unwrapElement = (el: HTMLElement) => {
    const parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) {
        parent.insertBefore(el.firstChild, el);
    }
    parent.removeChild(el);
};

const unwrapMatchingInside = (container: ParentNode, tag: FormatTag) => {
    const selector =
        tag === 'strong' ? 'strong, b' : tag === 'i' ? 'i, em' : tag;
    const matches = Array.from(container.querySelectorAll(selector)).reverse();
    matches.forEach((el) => unwrapElement(el as HTMLElement));
};

const hasVisibleFragmentContent = (frag: DocumentFragment): boolean =>
    (frag.textContent ?? '').length > 0;

const isFragmentFullyTagged = (
    frag: DocumentFragment,
    tag: InlineTag
): boolean => {
    let hasText = false;
    let allTagged = true;

    const walk = (node: Node, insideTag: boolean) => {
        if (!allTagged) return;
        if (node.nodeType === Node.TEXT_NODE) {
            const text = (node.textContent ?? '').replace(/\u200b/g, '');
            if (text.trim().length > 0) {
                hasText = true;
                if (!insideTag) allTagged = false;
            }
            return;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
            const nextInside = insideTag || matchesTag(node, tag);
            node.childNodes.forEach((child) => walk(child, nextInside));
        }
    };

    frag.childNodes.forEach((child) => walk(child, false));
    return hasText && allTagged;
};

const selectInsertedNodes = (
    selection: Selection,
    nodes: Node[]
) => {
    const valid = nodes.filter((node) => node.parentNode !== null);
    if (valid.length === 0) return;
    const nextRange = document.createRange();
    nextRange.setStartBefore(valid[0]);
    nextRange.setEndAfter(valid[valid.length - 1]);
    selection.removeAllRanges();
    selection.addRange(nextRange);
};

const splitAncestorAroundRange = (
    ancestor: HTMLElement,
    range: Range,
    selection: Selection,
    tag: InlineTag
) => {
    const beforeRange = document.createRange();
    beforeRange.setStart(ancestor, 0);
    beforeRange.setEnd(range.startContainer, range.startOffset);

    const afterRange = document.createRange();
    afterRange.setStart(range.endContainer, range.endOffset);
    afterRange.setEnd(ancestor, ancestor.childNodes.length);

    const beforeFrag = beforeRange.cloneContents();
    const midFrag = range.cloneContents();
    const afterFrag = afterRange.cloneContents();

    unwrapMatchingInside(midFrag, tag);

    const replacement = document.createDocumentFragment();
    if (hasVisibleFragmentContent(beforeFrag)) {
        const beforeEl = ancestor.cloneNode(false) as HTMLElement;
        beforeEl.appendChild(beforeFrag);
        replacement.appendChild(beforeEl);
    }

    const midNodes = Array.from(midFrag.childNodes);
    replacement.appendChild(midFrag);

    if (hasVisibleFragmentContent(afterFrag)) {
        const afterEl = ancestor.cloneNode(false) as HTMLElement;
        afterEl.appendChild(afterFrag);
        replacement.appendChild(afterEl);
    }

    ancestor.parentNode?.replaceChild(replacement, ancestor);
    selectInsertedNodes(selection, midNodes);
};

const exitCollapsedAncestor = (
    ancestor: HTMLElement,
    range: Range,
    selection: Selection
) => {
    const afterRange = document.createRange();
    afterRange.setStart(range.endContainer, range.endOffset);
    afterRange.setEnd(ancestor, ancestor.childNodes.length);

    const beforeRange = document.createRange();
    beforeRange.setStart(ancestor, 0);
    beforeRange.setEnd(range.startContainer, range.startOffset);

    const beforeFrag = beforeRange.cloneContents();
    const afterFrag = afterRange.cloneContents();
    const marker = document.createTextNode(ZERO_WIDTH_SPACE);

    if (!hasVisibleFragmentContent(afterFrag)) {
        ancestor.parentNode?.insertBefore(marker, ancestor.nextSibling);
    } else if (!hasVisibleFragmentContent(beforeFrag)) {
        ancestor.parentNode?.insertBefore(marker, ancestor);
    } else {
        const replacement = document.createDocumentFragment();
        const beforeEl = ancestor.cloneNode(false) as HTMLElement;
        beforeEl.appendChild(beforeFrag);
        const afterEl = ancestor.cloneNode(false) as HTMLElement;
        afterEl.appendChild(afterFrag);
        replacement.appendChild(beforeEl);
        replacement.appendChild(marker);
        replacement.appendChild(afterEl);
        ancestor.parentNode?.replaceChild(replacement, ancestor);
    }

    const nextRange = document.createRange();
    nextRange.setStartAfter(marker);
    nextRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(nextRange);
};

const toggleInlineTag = (editor: HTMLDivElement, tag: InlineTag): boolean => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return false;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return false;

    const ancestor = findAncestor(range.commonAncestorContainer, tag, editor);

    if (range.collapsed) {
        if (ancestor) {
            exitCollapsedAncestor(ancestor, range, selection);
            return true;
        }
        const el = document.createElement(tag);
        el.textContent = 'text';
        range.insertNode(el);
        const nextRange = document.createRange();
        nextRange.selectNodeContents(el);
        selection.removeAllRanges();
        selection.addRange(nextRange);
        return true;
    }

    if (ancestor) {
        splitAncestorAroundRange(ancestor, range, selection, tag);
        let outer = findAncestor(
            selection.getRangeAt(0).commonAncestorContainer,
            tag,
            editor
        );
        while (outer) {
            splitAncestorAroundRange(outer, selection.getRangeAt(0), selection, tag);
            outer = findAncestor(
                selection.getRangeAt(0).commonAncestorContainer,
                tag,
                editor
            );
        }
        return true;
    }

    const preview = range.cloneContents();
    if (isFragmentFullyTagged(preview, tag)) {
        const extracted = range.extractContents();
        unwrapMatchingInside(extracted, tag);
        const nodes = Array.from(extracted.childNodes);
        range.insertNode(extracted);
        selectInsertedNodes(selection, nodes);
        return true;
    }

    const extracted = range.extractContents();
    unwrapMatchingInside(extracted, tag);
    const el = document.createElement(tag);
    el.appendChild(extracted);
    range.insertNode(el);
    const nextRange = document.createRange();
    nextRange.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(nextRange);
    return true;
};

const wrapSelection = (
    editor: HTMLDivElement,
    createElement: () => HTMLElement
): boolean => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return false;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return false;

    const el = createElement();
    if (range.collapsed) {
        const placeholderText =
            el.tagName.toLowerCase() === 'a'
                ? el.getAttribute('title') || el.getAttribute('href') || 'link'
                : 'text';
        el.textContent = placeholderText;
        range.insertNode(el);
    } else {
        el.appendChild(range.extractContents());
        range.insertNode(el);
    }
    const nextRange = document.createRange();
    nextRange.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(nextRange);
    return true;
};

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
    id,
    ariaLabelledBy,
    value,
    onChange,
    placeholder = 'Write a comment...',
    minHeightClass = 'min-h-24',
}) => {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const savedRangeRef = useRef<Range | null>(null);
    const lastEmittedRef = useRef<string>(value);

    const [activeTags, setActiveTags] = useState<ActiveTags>(EMPTY_ACTIVE_TAGS);
    const [isLinkOpen, setIsLinkOpen] = useState(false);
    const [isEditingLink, setIsEditingLink] = useState(false);
    const [linkHref, setLinkHref] = useState('');
    const [linkTitle, setLinkTitle] = useState('');
    const [linkError, setLinkError] = useState<string | null>(null);

    const syncActiveTags = useCallback(() => {
        const editor = editorRef.current;
        const selection = window.getSelection();
        if (
            !editor ||
            !selection ||
            selection.rangeCount === 0 ||
            !editor.contains(selection.getRangeAt(0).commonAncestorContainer)
        ) {
            return;
        }
        const range = selection.getRangeAt(0);
        const node = range.commonAncestorContainer;
        const preview = !range.collapsed ? range.cloneContents() : null;

        setActiveTags({
            strong:
                Boolean(findAncestor(node, 'strong', editor)) ||
                Boolean(preview && isFragmentFullyTagged(preview, 'strong')),
            i:
                Boolean(findAncestor(node, 'i', editor)) ||
                Boolean(preview && isFragmentFullyTagged(preview, 'i')),
            code:
                Boolean(findAncestor(node, 'code', editor)) ||
                Boolean(preview && isFragmentFullyTagged(preview, 'code')),
            a: Boolean(findAncestor(node, 'a', editor)),
        });
    }, []);

    useEffect(() => {
        const handleSelectionChange = () => syncActiveTags();
        document.addEventListener('selectionchange', handleSelectionChange);
        return () => {
            document.removeEventListener('selectionchange', handleSelectionChange);
        };
    }, [syncActiveTags]);

    useEffect(() => {
        const editor = editorRef.current;
        if (!editor) return;
        if (value === lastEmittedRef.current) return;
        editor.innerHTML = sanitizeCommentHtml(value);
        lastEmittedRef.current = value;
    }, [value]);

    useEffect(() => {
        const editor = editorRef.current;
        if (!editor) return;
        editor.innerHTML = sanitizeCommentHtml(value);
    }, []);

    const emitChange = () => {
        const editor = editorRef.current;
        if (!editor) return;
        const sanitized = sanitizeCommentHtml(editor.innerHTML);
        lastEmittedRef.current = sanitized;
        onChange(sanitized);
    };

    const applyInlineTag = (tag: InlineTag) => {
        const editor = editorRef.current;
        if (!editor) return;
        editor.focus();
        if (toggleInlineTag(editor, tag)) {
            emitChange();
            syncActiveTags();
        }
    };

    const openLinkPopover = () => {
        const editor = editorRef.current;
        const selection = window.getSelection();
        let existingLink: HTMLElement | null = null;

        if (
            editor &&
            selection &&
            selection.rangeCount > 0 &&
            editor.contains(selection.getRangeAt(0).commonAncestorContainer)
        ) {
            const range = selection.getRangeAt(0);
            savedRangeRef.current = range.cloneRange();
            existingLink = findAncestor(range.commonAncestorContainer, 'a', editor);
        } else {
            savedRangeRef.current = null;
        }

        if (existingLink) {
            setIsEditingLink(true);
            setLinkHref(existingLink.getAttribute('href') ?? '');
            setLinkTitle(existingLink.getAttribute('title') ?? '');
        } else {
            setIsEditingLink(false);
            setLinkHref('');
            setLinkTitle('');
        }
        setLinkError(null);
        setIsLinkOpen((prev) => !prev);
    };

    const removeLink = () => {
        const editor = editorRef.current;
        if (!editor) return;
        editor.focus();

        const selection = window.getSelection();
        if (selection && savedRangeRef.current) {
            selection.removeAllRanges();
            selection.addRange(savedRangeRef.current);
        }

        const currentSelection = window.getSelection();
        if (currentSelection && currentSelection.rangeCount > 0) {
            const range = currentSelection.getRangeAt(0);
            const anchor = findAncestor(range.commonAncestorContainer, 'a', editor);
            if (anchor) {
                const nodes = Array.from(anchor.childNodes);
                unwrapElement(anchor);
                selectInsertedNodes(currentSelection, nodes);
                emitChange();
                syncActiveTags();
            }
        }

        savedRangeRef.current = null;
        setIsLinkOpen(false);
        setIsEditingLink(false);
        setLinkHref('');
        setLinkTitle('');
        setLinkError(null);
    };

    const applyLink = () => {
        const href = linkHref.trim();
        const title = linkTitle.trim();
        if (!isValidHttpUrl(href)) {
            setLinkError('Enter a valid http:// or https:// URL.');
            return;
        }

        const editor = editorRef.current;
        if (!editor) return;
        editor.focus();

        const selection = window.getSelection();
        if (selection && savedRangeRef.current) {
            selection.removeAllRanges();
            selection.addRange(savedRangeRef.current);
        }

        const existingLink =
            selection && selection.rangeCount > 0
                ? findAncestor(selection.getRangeAt(0).commonAncestorContainer, 'a', editor)
                : null;

        if (existingLink) {
            existingLink.setAttribute('href', href);
            if (title) {
                existingLink.setAttribute('title', title);
            } else {
                existingLink.removeAttribute('title');
            }
        } else {
            const created = wrapSelection(editor, () => {
                const a = document.createElement('a');
                a.setAttribute('href', href);
                if (title) a.setAttribute('title', title);
                return a;
            });

            if (!created) {
                const a = document.createElement('a');
                a.setAttribute('href', href);
                if (title) a.setAttribute('title', title);
                a.textContent = title || href;
                editor.appendChild(a);
            }
        }

        emitChange();
        syncActiveTags();
        savedRangeRef.current = null;
        setIsLinkOpen(false);
        setIsEditingLink(false);
        setLinkHref('');
        setLinkTitle('');
        setLinkError(null);
    };

    const handleKeyDown = (evt: React.KeyboardEvent<HTMLDivElement>) => {
        if (evt.key === 'Enter' && !evt.shiftKey && !evt.metaKey && !evt.ctrlKey) {
            evt.preventDefault();
            const selection = window.getSelection();
            if (!selection || selection.rangeCount === 0) return;
            const range = selection.getRangeAt(0);
            range.deleteContents();
            const nl = document.createTextNode('\n');
            range.insertNode(nl);
            range.setStartAfter(nl);
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
            emitChange();
            return;
        }

        if (evt.metaKey || evt.ctrlKey) {
            const key = evt.key.toLowerCase();
            if (key === 'b') {
                evt.preventDefault();
                applyInlineTag('strong');
            } else if (key === 'i') {
                evt.preventDefault();
                applyInlineTag('i');
            } else if (key === 'e') {
                evt.preventDefault();
                applyInlineTag('code');
            }
        }
    };

    const handlePaste = (evt: React.ClipboardEvent<HTMLDivElement>) => {
        evt.preventDefault();
        const plain = evt.clipboardData.getData('text/plain');
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        const range = selection.getRangeAt(0);
        range.deleteContents();
        const node = document.createTextNode(plain);
        range.insertNode(node);
        range.setStartAfter(node);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
        emitChange();
    };

    const toolbarButtonClass = (active: boolean) =>
        `cursor-pointer rounded p-1.5 transition ${
            active
                ? 'bg-sky-100 text-sky-800 hover:bg-sky-200/80'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
        }`;

    const isEmpty = !value || value.trim().length === 0;

    return (
        <div className="overflow-hidden rounded border border-slate-200 bg-white focus-within:border-slate-400">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 p-2">
                <Button
                    variant="unstyled"
                    title="Bold (<strong>)"
                    aria-label="Bold"
                    aria-pressed={activeTags.strong}
                    onMouseDown={(evt) => evt.preventDefault()}
                    onClick={() => applyInlineTag('strong')}
                    className={toolbarButtonClass(activeTags.strong)}
                >
                    <Bold className="h-3.5 w-3.5" strokeWidth={2.4} />
                </Button>
                <Button
                    variant="unstyled"
                    title="Italic (<i>)"
                    aria-label="Italic"
                    aria-pressed={activeTags.i}
                    onMouseDown={(evt) => evt.preventDefault()}
                    onClick={() => applyInlineTag('i')}
                    className={toolbarButtonClass(activeTags.i)}
                >
                    <Italic className="h-3.5 w-3.5" strokeWidth={2.2} />
                </Button>
                <Button
                    variant="unstyled"
                    title="Code (<code>)"
                    aria-label="Code"
                    aria-pressed={activeTags.code}
                    onMouseDown={(evt) => evt.preventDefault()}
                    onClick={() => applyInlineTag('code')}
                    className={toolbarButtonClass(activeTags.code)}
                >
                    <Code className="h-3.5 w-3.5" strokeWidth={2.2} />
                </Button>
                <Button
                    variant="unstyled"
                    title='Link (<a href="" title="">)'
                    aria-label="Insert link"
                    aria-pressed={isLinkOpen || activeTags.a}
                    onMouseDown={(evt) => evt.preventDefault()}
                    onClick={openLinkPopover}
                    className={toolbarButtonClass(isLinkOpen || activeTags.a)}
                >
                    <Link2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                </Button>

                <span className="ml-auto hidden text-[11px] text-slate-400 sm:inline">
                    Allowed: &lt;a&gt; &lt;code&gt; &lt;i&gt; &lt;strong&gt;
                </span>
            </div>

            {isLinkOpen && (
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-sky-50/60 px-2.5 py-2 text-xs">
                    <div className="min-w-44 flex-1">
                        <Input
                            id={id ? `${id}-link-url` : undefined}
                            name="linkUrl"
                            type="url"
                            aria-label="Link URL"
                            value={linkHref}
                            onChange={(evt) => {
                                setLinkHref(evt.target.value);
                                setLinkError(null);
                            }}
                            placeholder="https://example.com"
                            containerClassName="h-8"
                            className="rounded px-2 text-xs text-slate-800 placeholder:text-slate-400"
                        />
                    </div>
                    <div className="min-w-32 flex-1">
                        <Input
                            id={id ? `${id}-link-title` : undefined}
                            name="linkTitle"
                            type="text"
                            aria-label="Link title"
                            value={linkTitle}
                            onChange={(evt) => setLinkTitle(evt.target.value)}
                            placeholder="Title (optional)"
                            containerClassName="h-8"
                            className="rounded px-2 text-xs text-slate-800 placeholder:text-slate-400"
                        />
                    </div>
                    <Button
                        variant="unstyled"
                        onClick={applyLink}
                        className="cursor-pointer rounded bg-slate-800 px-2.5 py-1 font-medium text-white hover:bg-slate-700"
                    >
                        {isEditingLink ? 'Update' : 'Insert'}
                    </Button>
                    {isEditingLink && (
                        <Button
                            variant="unstyled"
                            onClick={removeLink}
                            className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-rose-700 hover:bg-rose-100"
                        >
                            <Unlink className="h-3 w-3" />
                            Remove
                        </Button>
                    )}
                    <Button
                        variant="unstyled"
                        onClick={() => {
                            setIsLinkOpen(false);
                            setIsEditingLink(false);
                            setLinkError(null);
                        }}
                        className="cursor-pointer rounded px-2 py-1 text-slate-600 hover:bg-slate-200/70"
                    >
                        Cancel
                    </Button>
                    {linkError && (
                        <p className="w-full text-xs text-rose-600">{linkError}</p>
                    )}
                </div>
            )}

            <div className="relative">
                {isEmpty && (
                    <span className="pointer-events-none absolute top-2 left-3 text-base text-slate-400">
                        {placeholder}
                    </span>
                )}
                <div
                    ref={editorRef}
                    id={id}
                    contentEditable
                    role="textbox"
                    aria-multiline="true"
                    aria-labelledby={ariaLabelledBy}
                    suppressContentEditableWarning
                    onInput={emitChange}
                    onBlur={emitChange}
                    onFocus={syncActiveTags}
                    onKeyUp={syncActiveTags}
                    onMouseUp={syncActiveTags}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    className={`rich-comment-content ${minHeightClass} max-h-80 w-full resize-y overflow-y-auto px-3 py-2 text-base leading-relaxed whitespace-pre-wrap text-slate-800 focus:outline-none`}
                />
            </div>
        </div>
    );
};
