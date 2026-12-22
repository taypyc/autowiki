export interface RichTextEditorProps {
    id?: string;
    ariaLabelledBy?: string;
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
    minHeightClass?: string;
}

export type InlineTag = 'strong' | 'i' | 'code';
export type FormatTag = InlineTag | 'a';

export interface ActiveTags {
    strong: boolean;
    i: boolean;
    code: boolean;
    a: boolean;
}
