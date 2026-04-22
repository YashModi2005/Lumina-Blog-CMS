import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BlogService } from '../../services/blog.service';
import { AuthService } from '../../services/auth.service';
import { UiUtils } from '../../utils/ui.utils';
import { Blog } from '../../blog';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-blog-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './blog-list.html',
  styleUrl: './blog-list.css'
})
export class BlogListComponent implements OnInit {

  currentPage = 1;
  pageSize = 6;
  totalBlogs = 0;

  blogs: Blog[] = [];
  filteredBlogs: Blog[] = [];

  searchText = '';
  selectedCategory = 'All';
  sortBy = 'newest'; // ✅ Sort State
  toastMessage = '';

  loading: boolean = false;
  errorMessage: string = '';
  greeting: string = '';
  username: string = '';
  pendingCount: number = 0;

  // PREMIUM MODAL & TOAST
  showConfirmModal = false;
  confirmMessage = '';
  modalTitle = 'Confirmation';
  modalIcon = '❓';
  private pendingAction: (() => void) | null = null;

  categories: string[] = ['All', 'Tech', 'AI', 'Travel', 'Health', 'Business', 'Others'];

  constructor(
    private blogService: BlogService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) { }

  ngOnInit(): void {
    // alert('TS LOGIC LOADED'); // DEBUG
    this.updateGreeting();
    const user = this.authService.getCurrentUser();
    this.username = user ? user.name : 'Guest';

    if (this.isAdmin()) {
      this.fetchPendingCount();
    }

    this.loadBlogs();
  }

  fetchPendingCount() {
    console.log('Admin detected, checking for pending blogs...');
    this.blogService.getAll(1, 1, 'pending').subscribe({
      next: (res: any) => {
        this.pendingCount = res.total || 0;
        console.log('Pending count result:', this.pendingCount);
        if (this.pendingCount > 0) {
          const msg = `You have ${this.pendingCount} blog approval request${this.pendingCount > 1 ? 's' : ''} pending.`;
          console.log('Triggering toast:', msg);
          this.showToast(msg);
        }
      },
      error: (err) => console.error('Error checking pending count:', err)
    });
  }

  updateGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) this.greeting = 'Good Morning';
    else if (hour < 18) this.greeting = 'Good Afternoon';
    else this.greeting = 'Good Evening';
  }

  loadBlogs() {
    this.loading = true;
    this.errorMessage = '';
    console.log('Fetching blogs...', {
      page: this.currentPage,
      search: this.searchText,
      category: this.selectedCategory,
      sort: this.sortBy
    });

    this.blogService.getAll(
      this.currentPage,
      this.pageSize,
      'published',
      undefined,
      undefined,
      this.searchText,
      this.selectedCategory,
      this.sortBy
    ).subscribe({
      next: (res) => {
        console.log('Blogs data received:', res);
        this.blogs = res.data || [];
        this.filteredBlogs = res.data || []; // ✅ Direct assignment
        this.totalBlogs = res.total;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching blogs:', err);
        this.errorMessage = 'Failed to load content.';
        this.blogs = [];
        this.filteredBlogs = [];
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ✅ Server-side Search
  onSearchChange() {
    this.currentPage = 1;
    this.loadBlogs();
  }

  // ✅ Server-side Category
  filterByCategory(category: string) {
    this.selectedCategory = category;
    this.currentPage = 1;
    this.loadBlogs();
  }

  // ✅ Server-side Sort
  onSortChange(sort: string) {
    this.sortBy = sort;
    this.currentPage = 1;
    this.loadBlogs();
  }

  delete(id?: number) {
    if (!id) return;

    this.openConfirm(
      'Are you sure you want to delete this blog? This action is permanent and cannot be undone.',
      () => {
        this.loading = true;
        this.blogService.delete(id).subscribe({
          next: () => {
            this.showToast('Blog deleted successfully');
            this.loadBlogs();
          },
          error: (err) => {
            console.error('Delete failed', err);
            this.showToast('Failed to delete blog');
            this.loading = false;
          }
        });
      },
      'Delete Blog?',
      '🗑️'
    );
  }

  /* CUSTOM CONFIRM MODAL LOGIC */
  openConfirm(message: string, action: () => void, title: string = 'Confirmation', icon: string = '❓') {
    this.modalTitle = title;
    this.modalIcon = icon;
    this.confirmMessage = message;
    this.pendingAction = action;
    this.showConfirmModal = true;
  }

  confirmAction() {
    if (this.pendingAction) {
      this.pendingAction();
    }
    this.closeConfirm();
  }

  closeConfirm() {
    this.showConfirmModal = false;
    this.pendingAction = null;
  }

  nextPage() {
    if (this.currentPage * this.pageSize >= this.totalBlogs) return;
    this.currentPage++;
    this.loadBlogs();
  }

  prevPage() {
    if (this.currentPage === 1) return;
    this.currentPage--;
    this.loadBlogs();
  }

  showToast(message: string) {
    this.toastMessage = message;
    setTimeout(() => this.toastMessage = '', 3000);
  }

  trackById(index: number, blog: Blog) {
    return blog.id;
  }

  getReadTime(content: string): number {
    const words = (content || '').split(' ').length || 0;
    return Math.ceil(words / 200);
  }

  toggleSave(blogId: number) {
    if (!this.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    const savedIds = JSON.parse(localStorage.getItem('savedBlogIds') || '[]');
    const index = savedIds.indexOf(blogId);

    if (index === -1) {
      savedIds.push(blogId); // Save
      this.showToast('Blog saved to your profile');
    } else {
      savedIds.splice(index, 1); // Unsave
      this.showToast('Blog removed from saved');
    }

    localStorage.setItem('savedBlogIds', JSON.stringify(savedIds));
  }

  /* ================= LIKES ================= */

  toggleLike(blog: Blog) {
    if (!this.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    if (!blog.id) return;

    this.blogService.like(blog.id).subscribe({
      next: (res: any) => {
        // Update local blog object
        blog.likes = res.likes;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error toggling like', err)
    });
  }

  isLiked(blog: Blog): boolean {
    const user = this.authService.getCurrentUser();
    if (!user || !blog.likes) return false;
    return blog.likes.includes(user.email);
  }

  isSaved(blogId: number): boolean {
    const savedIds = JSON.parse(localStorage.getItem('savedBlogIds') || '[]');
    return savedIds.includes(blogId);
  }

  isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  handleImageError(event: any, category?: string) {
    UiUtils.handleImageError(event, category);
  }

  getCategoryFallback(category?: string): string {
    return UiUtils.getCategoryFallback(category);
  }
  get totalPages(): number {
    return Math.ceil(this.totalBlogs / this.pageSize);
  }
}
