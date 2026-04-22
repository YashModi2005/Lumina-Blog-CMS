export interface User {
    id?: number;
    name: string;
    email: string;
    role: 'admin' | 'user' | 'guest';
    password?: string; // Optional, usually not stored in frontend state
    createdAt?: string;
}
