import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BlogService } from '../../services/blog.service';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin, finalize } from 'rxjs';
import { User } from '../../models/user.model';
import { Blog } from '../../blog';

@Component({
    selector: 'app-admin-dashboard',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './admin-dashboard.html',
    styleUrls: ['./admin-dashboard.css']
})
export class AdminDashboardComponent implements OnInit {

    activeTab: 'users' | 'approvals' | 'pendings' | 'analytics' = 'users';

    // ANALYTICS DATA
    analyticsData: any = null;

    // START DATA
    users: User[] = [];
    pendingBlogs: Blog[] = [];
    publishedBlogs: Blog[] = []; // for 'Approvals' tab (Live Posts)

    // FILTERED DATA (for search)
    filteredUsers: User[] = [];
    filteredPending: Blog[] = [];
    filteredPublished: Blog[] = [];

    // STATS
    totalUsers = 0;
    livePosts = 0;
    pendingCount = 0;

    searchText = '';
    loading = true;
    toastMessage = '';

    // CONFIRM MODAL
    showConfirmModal = false;
    confirmMessage = '';
    modalTitle = 'Confirmation';
    modalIcon = '❓';
    pendingAction: (() => void) | null = null;
    showRejectionInput = false;
    rejectionReason = '';

    constructor(
        private blogService: BlogService,
        private userService: UserService,
        private authService: AuthService,
        private router: Router,
        private cdr: ChangeDetectorRef
    ) { }

    ngOnInit() {
        this.checkAdmin();
        this.loadAllData();
    }

    checkAdmin() {
        if (!this.authService.isAdmin()) {
            this.router.navigate(['/']);
        }
    }

    loadAllData() {
        this.loading = true;

        const users$ = this.userService.getAll();
        const pending$ = this.blogService.getPendingBlogs(1, 1000);
        const published$ = this.blogService.getPublishedBlogs(1, 1000);

        forkJoin([users$, pending$, published$])
            .pipe(finalize(() => {
                this.loading = false;
                this.cdr.detectChanges();
            }))
            .subscribe({
                next: ([users, pendingRes, publishedRes]) => {
                    // 1. Users
                    this.users = users || [];
                    this.filteredUsers = this.users;
                    this.totalUsers = this.users.length;

                    // 2. Pending - Now using dedicated API
                    this.pendingBlogs = pendingRes?.data || [];
                    this.filteredPending = this.pendingBlogs;
                    this.pendingCount = pendingRes?.total || 0;

                    // 3. Published - Now using dedicated API
                    this.publishedBlogs = publishedRes?.data || [];
                    this.filteredPublished = this.publishedBlogs;
                    this.livePosts = publishedRes?.total || 0;

                    // Fetch Analytics too
                    this.loadAnalytics();
                },
                error: (err) => {
                    console.error('Error loading dashboard data', err);
                    this.showToast('Failed to load some data');
                }
            });
    }

    /* TABS */
    setTab(tab: 'users' | 'approvals' | 'pendings' | 'analytics') {
        this.activeTab = tab;
        this.searchText = ''; // clear search on tab switch
        this.applySearch();   // reset lists
        if (tab === 'analytics') {
            this.loading = true; // Show spinner while loading analytics
            this.loadAnalytics();
        }
    }

    /* ANALYTICS LOGIC */
    loadAnalytics() {
        this.blogService.getAnalytics()
            .pipe(finalize(() => {
                this.loading = false;
                this.cdr.detectChanges();
            }))
            .subscribe({
                next: (data) => {
                    this.analyticsData = data;
                    this.cdr.detectChanges();
                },
                error: (err) => {
                    console.error('Analytics load error', err);
                    this.loading = false;
                }
            });
    }

    getCategoryKeys() {
        return this.analyticsData?.categoryStats ? Object.keys(this.analyticsData.categoryStats) : [];
    }


    /* ACTIONS */
    approve(id: number) {
        this.openConfirm(
            'Are you sure you want to approve this blog post for publication?',
            () => {
                if (!id) return;
                this.blogService.approve(id).subscribe(() => {
                    this.showToast('Blog approved successfully');
                    this.loadAllData();
                });
            },
            'Approve Blog?',
            '✅'
        );
    }

    reject(id: number) {
        this.rejectionReason = '';
        this.showRejectionInput = true;
        this.openConfirm(
            'Please provide a reason for rejecting this blog post. This will help the author improve their content.',
            () => {
                if (!id || !this.rejectionReason.trim()) return;
                this.blogService.reject(id, this.rejectionReason.trim()).subscribe(() => {
                    this.showToast('Blog rejected successfully');
                    this.loadAllData();
                    this.showRejectionInput = false;
                });
            },
            'Reject Blog?',
            '❌'
        );
    }

    deleteBlog(id: number) {
        this.openConfirm(
            'Are you sure you want to PERMANENTLY delete this blog post? This action cannot be reversed.',
            () => {
                if (!id) return;
                this.blogService.delete(id).subscribe({
                    next: () => {
                        this.showToast('Blog deleted successfully');
                        this.loadAllData();
                    },
                    error: (err) => {
                        console.error('Delete error', err);
                        this.showToast('Failed to delete blog');
                    }
                });
            },
            'Permanently Delete?',
            '🗑️'
        );
    }

    deleteUser(id: number) {
        this.openConfirm('Are you sure you want to delete this user?', () => {
            if (!id) return;
            // Implement delete user logic here if backend supports it
            this.showToast('User deletion not yet implemented on backend');
        });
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
        this.showRejectionInput = false;
    }

    showToast(message: string) {
        this.toastMessage = message;
        setTimeout(() => {
            this.toastMessage = '';
        }, 3000);
    }

    /* AI ANALYSIS LOGIC */
    getAISafetyScore(blog: Blog): number {
        if (!blog.content || !blog.title) return 10;
        
        const fullText = (blog.title + ' ' + blog.content).toLowerCase();
        const words = fullText.split(/\s+/).filter(w => w.length > 0);
        
        // 1. GIBBERISH DETECTION (Heuristic)
        // Check for extremely long words or lack of vowels which usually means gibberish
        const avgWordLength = words.reduce((acc, w) => acc + w.length, 0) / words.length;
        const gibberishFactor = words.some(w => w.length > 20) || avgWordLength > 12;
        
        // 2. BASE SCORE based on length (Professional blogs are usually > 100 words)
        let score = blog.content.length > 200 ? 80 : 50;
        
        // 3. KEYWORD ANALYSIS
        const redFlags = ['spam', 'fake', 'junk', 'test', 'badword', 'dummy', 'asdf'];
        redFlags.forEach(word => {
            if (fullText.includes(word)) score -= 30;
        });
        
        // 4. PENALIZE GIBBERISH
        if (gibberishFactor) score -= 40;
        if (blog.title.length < 5) score -= 20;
        
        // 5. BONUS for Premium attributes
        if (blog.image) score += 10;
        if (blog.category && blog.category !== 'Other') score += 5;
        
        // Clamp result
        return Math.min(Math.max(score, 5), 99);
    }

    getAIRecommendation(blog: Blog): 'Fast-Track' | 'Review' | 'High Risk' {
        const score = this.getAISafetyScore(blog);
        if (score >= 90) return 'Fast-Track';
        if (score >= 65) return 'Review';
        return 'High Risk';
    }

    applySearch() {
        const term = this.searchText.toLowerCase().trim();

        if (!term) {
            this.filteredUsers = this.users;
            this.filteredPending = this.pendingBlogs;
            this.filteredPublished = this.publishedBlogs;
            return;
        }

        // Filter Users
        this.filteredUsers = this.users.filter(u =>
            u.name.toLowerCase().includes(term) ||
            u.email.toLowerCase().includes(term)
        );

        // Filter Pending
        this.filteredPending = this.pendingBlogs.filter(b =>
            (b.title?.toLowerCase() || '').includes(term) ||
            (b.author?.toLowerCase() || '').includes(term)
        );

        // Filter Published
        this.filteredPublished = this.publishedBlogs.filter(b =>
            (b.title?.toLowerCase() || '').includes(term) ||
            (b.author?.toLowerCase() || '').includes(term)
        );
    }
}
