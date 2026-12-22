export type AttachmentMimeType =
    | 'image/jpeg'
    | 'image/png'
    | 'image/gif'
    | 'text/plain';

export interface CommentAttachment {
    name: string;
    type: AttachmentMimeType;
    size: number;
    data: string;
    width?: number;
    height?: number;
}

export interface CommentFormValues {
    author: string;
    email: string;
    homePage: string;
    captcha: string;
    text: string;
}

export interface CommentFormErrors {
    author?: string;
    email?: string;
    homePage?: string;
    captcha?: string;
    text?: string;
}

export type GenerateId = () => string;
