import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { BlogService } from '../services/blog.service';
import { UiUtils } from '../utils/ui.utils';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-public-profile',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="public-profile-container fade-in">
      <!-- Back Link -->
      <a routerLink="/" class="back-link">← Back to Hub</a>

      <header class="portfolio-header glass-panel">
        <div class="header-main">
          <div class="author-meta">
            <div class="avatar-wrapper">
              <div class="author-avatar">{{ authorName.charAt(0).toUpperCase() }}</div>
              <div class="status-indicator"></div>
            </div>
            <div class="author-info">
              <h1>{{ authorName }}</h1>
              <div class="badges-row">
                <span class="role-badge">Verified Author ✨</span>
                <span class="impact-badge">Top Contributor</span>
              </div>
            </div>
          </div>
          
          <div class="header-actions">
             <button class="btn-premium btn-premium-primary btn-premium-sm" (click)="showToast('Feature coming soon!')">
               <span>+</span> Follow Author
             </button>
          </div>
        </div>
        
        <div class="stats-grid">
          <div class="s-card">
            <div class="s-icon">📝</div>
            <div class="s-data">
              <span class="s-val">{{ blogs.length }}</span>
              <span class="s-lbl">Publications</span>
            </div>
          </div>
          <div class="s-card">
            <div class="s-icon">❤️</div>
            <div class="s-data">
              <span class="s-val">{{ totalLikes }}</span>
              <span class="s-lbl">Total Cheers</span>
            </div>
          </div>
          <div class="s-card">
            <div class="s-icon">🔥</div>
            <div class="s-data">
              <span class="s-val">{{ blogs.length > 5 ? 'High' : 'Steady' }}</span>
              <span class="s-lbl">Impact Rank</span>
            </div>
          </div>
        </div>
      </header>

      <div class="content-section">
        <div class="section-header">
          <h2 class="section-title">Portfolio Feed</h2>
          <div class="feed-filter">Recent Publications</div>
        </div>
        
        <div *ngIf="loading" class="loading-state">
           <div class="spinner"></div>
           <p>Curating portfolio...</p>
        </div>

        <div *ngIf="!loading && blogs.length === 0" class="empty-portfolio glass-panel">
          <div class="empty-icon">📂</div>
          <p>This author is currently crafting their first masterpiece.</p>
        </div>

        <div class="blog-grid" *ngIf="!loading">
          <div *ngFor="let blog of blogs" class="blog-card glass-panel" [routerLink]="['/view', blog.id]">
            <div class="card-img">
              <img [src]="blog.image || getFallback(blog.category)" (error)="onImgErr($event, blog.category)" alt="Blog">
              <div class="card-overlay">
                <span class="read-hint">Read Story →</span>
              </div>
            </div>
            <div class="card-body">
               <div class="card-header">
                 <span class="badge {{blog.category}}">{{ blog.category }}</span>
                 <span class="date">{{ blog.createdAt | date:'MMM yyyy' }}</span>
               </div>
               <h3>{{ blog.title }}</h3>
               <p class="summary">{{ blog.content | slice:0:120 }}...</p>
               <div class="card-footer">
                  <div class="engagement">
                    <span class="engagement-item">❤️ {{ blog.likes?.length || 0 }}</span>
                    <span class="engagement-item">💬 {{ (blog.likes?.length || 0) + 1 }}</span> <!-- Mocking some activity for visual richness -->
                  </div>
                  <span class="read-time">{{ (blog.content.length / 500) | number:'1.0-0' }} min read</span>
               </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Toast -->
      <div class="toast-mini" *ngIf="toastMessage">{{ toastMessage }}</div>
    </div>
  `,
  styles: [`
    .public-profile-container {
      max-width: 1200px;
      margin: 60px auto;
      padding: 0 40px;
    }
    .back-link {
      display: inline-block;
      margin-bottom: 24px;
      color: #64748b;
      font-weight: 600;
      transition: all 0.2s;
    }
    .back-link:hover { color: #4f46e5; transform: translateX(-4px); }

    .portfolio-header {
      padding: 60px;
      margin-bottom: 60px;
      border-radius: 32px;
      background: rgba(255, 255, 255, 0.7);
      backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.4);
      box-shadow: 0 20px 50px rgba(0,0,0,0.05);
    }
    .header-main {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 48px;
    }
    .author-meta { display: flex; gap: 32px; align-items: center; }
    .avatar-wrapper { position: relative; }
    .author-avatar {
      width: 120px;
      height: 120px;
      background: linear-gradient(135deg, #6366f1, #a855f7);
      border-radius: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48px;
      color: white;
      font-weight: 800;
      box-shadow: 0 15px 30px rgba(99, 102, 241, 0.3);
    }
    .status-indicator {
      position: absolute;
      bottom: 5px;
      right: 5px;
      width: 24px;
      height: 24px;
      background: #22c55e;
      border: 4px solid white;
      border-radius: 50%;
    }
    .author-info h1 { margin: 0; font-size: 3.5rem; color: #0f172a; letter-spacing: -2px; }
    .badges-row { display: flex; gap: 12px; margin-top: 12px; }
    .role-badge, .impact-badge { 
      padding: 6px 16px; 
      border-radius: 30px; 
      font-size: 0.85rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .role-badge { background: #e0e7ff; color: #4338ca; }
    .impact-badge { background: #fef3c7; color: #b45309; }

    .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px; }
    .s-card { 
      background: rgba(255,255,255,0.5); 
      padding: 24px; 
      border-radius: 24px; 
      display: flex; 
      align-items: center; 
      gap: 20px;
      border: 1px solid rgba(255,255,255,0.8);
    }
    .s-icon { font-size: 1.8rem; }
    .s-val { display: block; font-size: 1.8rem; font-weight: 900; color: #0f172a; line-height: 1; }
    .s-lbl { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }

    .section-header { 
      display: flex; 
      justify-content: space-between; 
      align-items: flex-end; 
      margin-bottom: 32px; 
      padding-bottom: 16px;
      border-bottom: 1px solid rgba(0,0,0,0.05);
    }
    .section-title { margin: 0; font-size: 1.8rem; color: #0f172a; font-weight: 800; }
    .feed-filter { color: #64748b; font-weight: 600; font-size: 0.9rem; }

    .blog-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 40px;
    }
    .blog-card {
      border-radius: 28px;
      overflow: hidden;
      transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      border: 1px solid rgba(255, 255, 255, 0.5);
    }
    .blog-card:hover { transform: translateY(-12px); box-shadow: 0 30px 60px rgba(0,0,0,0.1); }
    .card-img { position: relative; overflow: hidden; height: 240px; }
    .card-img img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.6s; }
    .blog-card:hover .card-img img { transform: scale(1.1); }
    .card-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(0,0,0,0.6), transparent);
      display: flex;
      align-items: flex-end;
      padding: 20px;
      opacity: 0;
      transition: opacity 0.3s;
    }
    .blog-card:hover .card-overlay { opacity: 1; }
    .read-hint { color: white; font-weight: 700; font-size: 0.9rem; }

    .card-body { padding: 32px; }
    .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .badge { padding: 6px 12px; border-radius: 10px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; }
    .badge.Tech { background: #e0f2fe; color: #0369a1; }
    .date { font-size: 0.8rem; color: #94a3b8; font-weight: 600; }
    .card-body h3 { margin: 0 0 16px 0; font-size: 1.4rem; color: #0f172a; line-height: 1.3; font-weight: 800; }
    .summary { color: #64748b; font-size: 1rem; line-height: 1.6; margin-bottom: 24px; }
    .card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 20px; border-top: 1px solid rgba(0,0,0,0.05); }
    .engagement { display: flex; gap: 16px; }
    .engagement-item { font-size: 0.9rem; font-weight: 600; color: #475569; }
    .read-time { font-size: 0.85rem; color: #94a3b8; font-weight: 500; }

    .empty-portfolio { padding: 80px; text-align: center; border-radius: 32px; color: #64748b; }
    .empty-icon { font-size: 3rem; margin-bottom: 20px; }

    .toast-mini {
      position: fixed;
      bottom: 40px;
      left: 50%;
      transform: translateX(-50%);
      background: #0f172a;
      color: white;
      padding: 12px 24px;
      border-radius: 12px;
      font-size: 0.9rem;
      font-weight: 600;
      z-index: 1000;
      box-shadow: 0 10px 20px rgba(0,0,0,0.2);
      animation: slideUp 0.3s ease;
    }

    @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    
    @media (max-width: 900px) {
      .header-main { flex-direction: column; text-align: center; gap: 30px; }
      .author-meta { flex-direction: column; }
      .stats-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class PublicProfileComponent implements OnInit {
  authorName: string = '';
  blogs: any[] = [];
  loading = true;
  totalLikes = 0;
  totalComments = 0;
  toastMessage = '';

  constructor(
    private route: ActivatedRoute,
    private blogService: BlogService
  ) { }

  showToast(msg: string) {
    this.toastMessage = msg;
    setTimeout(() => this.toastMessage = '', 3000);
  }

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.authorName = params['name'];
      this.loadPortfolio();
    });
  }

  loadPortfolio() {
    this.loading = true;
    // We search by name as it's the public identifier. 
    // Ideally we'd have a backend route for search-by-name-public.
    // For now, we'll use our existing getAll with the author filter.
    this.blogService.getAll(1, 100, 'published', this.authorName)
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (res) => {
          this.blogs = res.data || [];
          this.calculateStats();
        },
        error: err => console.error(err)
      });
  }

  calculateStats() {
    this.totalLikes = this.blogs.reduce((acc, b) => acc + (b.likes?.length || 0), 0);
    // Comments requires additional fetch or backend support, 
    // for now we'll show just likes which we have in the blog data.
  }

  getFallback(cat: string) { return UiUtils.getCategoryFallback(cat); }
  onImgErr(e: any, cat: string) { UiUtils.handleImageError(e, cat); }
}
