export interface Blog {
  id?: number;
  title: string;
  author: string;
  authorEmail?: string; // ✅ Optional for now
  category: string;
  content: string;
  createdAt: string; // ✅ STRING ONLY
  image?: string;     // 🖼️ SAFE (optional)
  status?: 'pending' | 'published' | 'rejected' | 'draft';
  adminComment?: string;
  likes?: string[];
  viewCount?: number;
}
