export interface Comment {
    id: number;
    blogId: number;
    text: string;
    username: string;
    role?: string;
    createdAt: string;
}
