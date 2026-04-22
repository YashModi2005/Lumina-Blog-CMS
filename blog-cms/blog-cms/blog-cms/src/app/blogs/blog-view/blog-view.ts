import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Location } from '@angular/common';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { BlogService } from '../../services/blog.service';
import { CommentService } from '../../services/comment.service';
import { AuthService } from '../../services/auth.service';
import { UiUtils } from '../../utils/ui.utils';
import { Blog } from '../../blog';
import { Comment } from '../../models/comment.model';

@Component({
  selector: 'app-blog-view',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, RouterModule],
  templateUrl: './blog-view.html',
  styleUrls: ['./blog-view.css']
})
export class BlogViewComponent implements OnInit {

  blog!: Blog;
  loading = true;
  allowComment = false;
  comments: Comment[] = [];
  commentText = '';
  isSubmitting = false;
  currentUserEmail = '';
  currentUserDisplayName = '';

  // TOAST & MODAL STATE
  toastMessage = '';
  showConfirmModal = false;
  confirmMessage = '';
  pendingAction: (() => void) | null = null;
  showRejectionInput = false;
  rejectionReason = '';

  // AI STATES
  isSummarizing = false;
  blogSummary = '';
  sentimentLabel = '';
  readabilityLabel = '';

  heroImage: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private blogService: BlogService,
    private commentService: CommentService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private location: Location
  ) { }

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    this.currentUserEmail = user ? user.email : '';
    this.currentUserDisplayName = user ? user.name : '';

    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));
      this.loading = true;

      this.blogService.getById(id).subscribe({
        next: (blog) => {
          this.blog = blog;
          this.loading = false;

          // Force image using UiUtils
          this.heroImage = blog.image || this.getCategoryFallback(blog.category);

          // Fragment control
          this.route.fragment.subscribe(fragment => {
            this.allowComment = fragment === 'add-comment';
          });

          this.loadComments();
          this.runNeuralAnalysis(); // ✅ Trigger AI Analysis
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
    });
  }

  getCategoryFallback(category?: string): string {
    return UiUtils.getCategoryFallback(category);
  }

  handleImageError(event: any) {
    if (event && event.target) {
      event.target.src = 'https://placehold.co/1200x600/6366f1/ffffff?text=Blog+Cover';
      event.target.onerror = null;
    }
  }

  /* ================= COMMENTS ================= */

  loadComments() {
    if (!this.blog?.id) return;

    this.commentService.getComments(this.blog.id).subscribe({
      next: (data) => {
        this.comments = data.map(c => ({
          ...c,
          role: c.username.toLowerCase().includes('admin') ? 'admin' : 'user' // Basic heuristic if role not backend-driven
        }));
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error(err)
    });
  }

  addComment() {
    if (!this.commentText.trim() || !this.blog?.id || this.isSubmitting) return;

    this.isSubmitting = true;
    this.commentService
      .addComment(this.blog.id, this.commentText)
      .pipe(finalize(() => {
        this.isSubmitting = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (comment) => {
          // Add manually with local role check for immediate feedback
          const newComment = {
            ...comment,
            role: comment.username.toLowerCase().includes('admin') ? 'admin' : 'user'
          };
          this.comments.push(newComment);
          this.commentText = '';
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          console.error(err);
          this.isSubmitting = false;
          this.cdr.detectChanges();
        }
      });
  }

  autoExpand(event: any) {
    const textarea = event.target;
    // Debounce/Throttling via requestAnimationFrame to prevent layout thrashing
    requestAnimationFrame(() => {
      textarea.style.height = 'auto';
      textarea.style.height = textarea.scrollHeight + 'px';
    });
  }

  trackByComment(index: number, item: Comment): number {
    return item.id;
  }

  /* ================= AI LOGIC ================= */

  runNeuralAnalysis() {
    if (!this.blog?.content) return;
    
    // Simulate complex NLP analysis
    const content = this.blog.content.toLowerCase();
    const wordCount = this.blog.content.split(' ').length;
    
    // 1. Sentiment Detection
    const positiveWords = ['great', 'excellent', 'happy', 'love', 'amazing', 'good', 'success', 'future'];
    const negativeWords = ['bad', 'hate', 'terrible', 'fail', 'error', 'sad', 'problem', 'risk'];
    
    let score = 0;
    positiveWords.forEach(w => { if (content.includes(w)) score++; });
    negativeWords.forEach(w => { if (content.includes(w)) score--; });
    
    if (score > 1) this.sentimentLabel = 'Positive';
    else if (score < -1) this.sentimentLabel = 'Critical';
    else this.sentimentLabel = 'Informative';
    
    // 2. Readability Analysis
    if (wordCount < 100) this.readabilityLabel = 'Beginner';
    else if (wordCount < 300) this.readabilityLabel = 'Intermediate';
    else this.readabilityLabel = 'Advanced';
  }

  summarizeBlog() {
    if (!this.blog?.content || this.isSummarizing) return;
    
    this.isSummarizing = true;
    this.blogSummary = '';
    
    // Simulate Neural Generation
    setTimeout(() => {
      const sentences = this.blog.content.split(/[.!?]/).filter(s => s.trim().length > 20);
      const summaryPoints = sentences.slice(0, 3).map(s => s.trim());
      
      if (summaryPoints.length === 0) {
        this.blogSummary = "This content is too short to be summarized by AI.";
      } else {
        this.blogSummary = summaryPoints.join('. ') + '.';
      }
      
      this.isSummarizing = false;
      this.cdr.detectChanges();
    }, 2000);
  }

  /* ================= LIKES ================= */

  toggleLike() {
    if (!this.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    if (!this.blog?.id) return;

    this.blogService.like(this.blog.id).subscribe({
      next: (res: any) => {
        // res usually contains { likes: string[], isLiked: boolean }
        if (this.blog) {
          this.blog.likes = res.likes;
          this.cdr.detectChanges();
        }
      },
      error: (err) => console.error('Error toggling like', err)
    });
  }

  get isLiked(): boolean {
    if (!this.blog?.likes || !this.currentUserEmail) return false;
    return this.blog.likes.includes(this.currentUserEmail);
  }

  scrollToComments() {
    const el = document.querySelector('.island-comments');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  /* ================= ADMIN ACTIONS ================= */

  approve() {
    if (!this.blog?.id) return;
    const blogId = this.blog.id;
    this.openConfirm('Approve this blog?', () => {
      this.blogService.approve(blogId).subscribe(() => {
        this.showToast('Blog Approved!');
        setTimeout(() => this.location.back(), 1500);
      });
    });
  }

  reject() {
    if (!this.blog?.id) return;
    const blogId = this.blog.id;
    this.rejectionReason = '';
    this.showRejectionInput = true;
    this.openConfirm('Please provide a reason for rejecting this blog post.', () => {
      if (!this.rejectionReason.trim()) return;
      this.blogService.reject(blogId, this.rejectionReason.trim()).subscribe(() => {
        this.showToast('Blog Rejected!');
        this.showRejectionInput = false;
        setTimeout(() => this.location.back(), 1500);
      });
    });
  }

  /* ================= MODAL & TOAST LOGIC ================= */

  openConfirm(message: string, action: () => void) {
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
    this.showRejectionInput = false;
  }

  showToast(message: string) {
    this.toastMessage = message;
    setTimeout(() => {
      this.toastMessage = '';
    }, 3000);
  }

  /* ================= HELPERS ================= */

  isAdmin(): boolean {
    return sessionStorage.getItem('role') === 'admin';
  }

  isLoggedIn(): boolean {
    return !!sessionStorage.getItem('role');
  }

  getInitials(name: string | undefined): string {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  }

  goBack() {
    this.location.back();
  }
}
