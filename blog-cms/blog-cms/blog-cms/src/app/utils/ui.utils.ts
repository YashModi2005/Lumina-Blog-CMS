export class UiUtils {
    static getCategoryFallback(category?: string): string {
        switch (category) {
            case 'Tech': return 'https://images.unsplash.com/photo-1498050108023-c5249f4df085';
            case 'AI': return 'https://images.unsplash.com/photo-1677442136019-21780ecad995';
            case 'Travel': return 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e';
            case 'Health': return 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528';
            case 'Business': return 'https://images.unsplash.com/photo-1507679799987-c73779587ccf';
            default: return 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee';
        }
    }

    static handleImageError(event: any, category?: string) {
        if (event && event.target) {
            event.target.src = this.getCategoryFallback(category);
            event.target.onerror = null; // Prevent infinite loop
        }
    }
}
