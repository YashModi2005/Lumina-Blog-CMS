import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { BlogService } from '../services/blog.service';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { UiUtils } from '../utils/ui.utils';
import { Blog } from '../blog';
import { User } from '../models/user.model';
import { FormsModule } from '@angular/forms';
import { finalize, timeout, catchError, of } from 'rxjs';

@Component({
    selector: 'app-profile',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule],
    templateUrl: './profile.component.html',
    styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {

    user: User | any = null;
    myBlogs: Blog[] = [];
    pendingBlogs: Blog[] = [];
    draftBlogs: Blog[] = [];
    rejectedBlogs: Blog[] = [];
    savedBlogs: any[] = [];
    toastMessage: string = '';
    showConfirmModal: boolean = false;
    pendingDeleteId: number | null = null;
    activeTab: string = 'my-blogs';
    loading = true;
    isOwnProfile = false;
    totalLikes = 0;
    totalViews = 0;

    // Editing State
    isEditing = false;
    editData = { name: '', bio: '' };
    isSaving = false;

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private blogService: BlogService,
        private authService: AuthService,
        private userService: UserService,
        private cdr: ChangeDetectorRef
    ) { }

    ngOnInit() {
        const routeId = this.route.snapshot.paramMap.get('id');
        if (routeId) {
            this.isOwnProfile = false;
            this.loadUserById(Number(routeId));
        } else {
            this.isOwnProfile = true;
            this.loadUserFromSession();
        }
    }

    loadUserById(id: number) {
        this.userService.getUserById(id).subscribe({
            next: (user) => {
                this.user = {
                    ...user,
                    username: user.name, // Ensure consistency
                    joinDate: this.formatJoinDate(user.createdAt || user.id)
                };
                this.loadBlogsForUser(this.user.username || this.user.name, this.user.email);
            },
            error: (err) => {
                console.error('User not found', err);
                this.router.navigate(['/']);
            }
        });
    }

    loadUserFromSession() {
        const user = this.authService.getCurrentUser();

        if (!user || !user.id) {
            this.router.navigate(['/login']);
            return;
        }

        // Fetch latest data from backend to get the bio
        this.userService.getUserById(user.id).subscribe({
            next: (fullUser) => {
                this.user = {
                    ...fullUser,
                    username: fullUser.name,
                    joinDate: this.formatJoinDate(fullUser.createdAt || fullUser.id)
                };
                this.loadBlogsForUser(this.user.username, this.user.email);
                this.loadSavedBlogs();
            },
            error: () => {
                // Fallback to session data if backend fails
                this.user = {
                    id: user.id, // Preserve ID for saving!
                    username: user.name,
                    email: user.email,
                    role: user.role,
                    bio: '',
                    joinDate: this.formatJoinDate(user.createdAt || user.id)
                };
                this.loadBlogsForUser(user.name, user.email);
                this.loadSavedBlogs();
            }
        });
    }

    // --- EDITING ACTIONS ---
    startEditing() {
        if (!this.isOwnProfile) return;
        this.editData = {
            name: this.user.username || this.user.name,
            bio: this.user.bio || ''
        };
        this.isEditing = true;
    }

    cancelEditing() {
        this.isEditing = false;
    }

    saveProfile() {
        if (!this.user?.id) return;
        
        // Final sanity check: Do we have the ID in session storage for the headers?
        if (!sessionStorage.getItem('id')) {
            this.showToast('⚠️ Session expired. Please Log Out and Log In again.');
            return;
        }

        this.isSaving = true;

        this.userService.updateUser(this.user.id, this.editData)
            .pipe(
                timeout(10000), // 10 second timeout
                finalize(() => {
                    this.isSaving = false;
                    this.cdr.detectChanges();
                })
            )
            .subscribe({
                next: (res) => {
                    this.showToast('✅ Profile updated successfully');
                    this.user.username = res.user.name;
                    this.user.bio = res.user.bio;
                    
                    // Update session storage so navbar reflects new name
                    sessionStorage.setItem('username', res.user.name);
                    
                    this.isEditing = false;
                    this.cdr.detectChanges();
                },
                error: (err) => {
                    console.error('Update failed', err);
                    if (err.name === 'TimeoutError') {
                        this.showToast('⌛ Saving took too long. Please check your connection.');
                    } else {
                        this.showToast('❌ Failed to update profile');
                    }
                }
            });
    }

    loadBlogsForUser(username: string, email: string) {
        if (!email) {
            console.error('ERROR: No email provided for fetching author blogs!');
            this.loading = false;
            return;
        }

        console.log('DEBUG Profile: Fetching blogs for email:', email);

        this.blogService.getByAuthor(email)
            .pipe(finalize(() => {
                this.loading = false;
                this.cdr.detectChanges();
            }))
            .subscribe({
                next: (allBlogs) => {
                    console.log(`DEBUG: Received ${allBlogs.length} blogs for author.`, allBlogs.map(b => ({ id: b.id, status: b.status })));

                    this.totalLikes = allBlogs.reduce((acc, b) => acc + (b.likes?.length || 0), 0);
                    this.totalViews = allBlogs.length * 12 + 5;

                    if (this.isOwnProfile) {
                        this.pendingBlogs = allBlogs.filter(b => b.status === 'pending');
                        this.draftBlogs = allBlogs.filter(b => b.status === 'draft');
                        this.rejectedBlogs = allBlogs.filter(b => b.status === 'rejected');
                        this.myBlogs = allBlogs.filter(b => b.status === 'published').sort((a, b) =>
                            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                        );
                    } else {
                        // Viewing others: Only show PUBLISHED blogs
                        this.myBlogs = allBlogs.filter(b => b.status === 'published').sort((a, b) =>
                            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                        );
                        this.pendingBlogs = [];
                        this.draftBlogs = [];
                    }
                },
                error: (err) => {
                    console.error('Error fetching profile blogs', err);
                }
            });
    }

    loadSavedBlogs() {
        if (!this.isOwnProfile) return;

        const savedIds = JSON.parse(localStorage.getItem('savedBlogIds') || '[]');

        if (savedIds.length === 0) {
            this.savedBlogs = [];
            return;
        }

        this.blogService.getAll(1, 1000, 'published')
            .pipe(finalize(() => this.cdr.detectChanges()))
            .subscribe({
                next: (res) => {
                    const allPublished = res.data || [];
                    this.savedBlogs = allPublished.filter(b => savedIds.includes(b.id));
                },
                error: (err) => console.error('Error loading saved blogs', err)
            });
    }

    showDeleteConfirm(id: number) {
        this.pendingDeleteId = id;
        this.showConfirmModal = true;
    }

    cancelDelete() {
        this.showConfirmModal = false;
        this.pendingDeleteId = null;
    }

    confirmDelete() {
        if (this.pendingDeleteId === null) return;
        const id = this.pendingDeleteId;
        this.showConfirmModal = false;
        this.pendingDeleteId = null;

        this.deleteBlog(id);
    }

    deleteBlog(id: number) {
        this.blogService.delete(id).subscribe({
            next: () => {
                this.showToast('🗑️ Draft deleted successfully');
                const email = sessionStorage.getItem('email');
                if (email) this.loadBlogsForUser(this.user?.username || '', email);
            },
            error: (err) => {
                console.error('Delete failed:', err);
                this.showToast('❌ Failed to delete draft');
            }
        });
    }

    showToast(message: string) {
        this.toastMessage = message;
        setTimeout(() => this.toastMessage = '', 3000);
    }

    logout() {
        this.authService.clearUser(); // Use authService to clear
        this.router.navigate(['/login']);
    }

    getCategoryFallback(category?: string): string {
        return UiUtils.getCategoryFallback(category);
    }

    handleImageError(event: any, category?: string) {
        UiUtils.handleImageError(event, category);
    }

    private formatJoinDate(rawDate: any): string {
        try {
            const date = rawDate ? new Date(rawDate) : new Date();
            if (isNaN(date.getTime())) return 'Member since Jan 2024';
            return 'Member since ' + date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        } catch {
            return 'Member since Jan 2024';
        }
    }
}
