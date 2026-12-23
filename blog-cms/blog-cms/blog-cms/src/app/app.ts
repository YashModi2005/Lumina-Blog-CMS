// import { Component, OnInit } from '@angular/core';
// import { Router, RouterOutlet, RouterLink } from '@angular/router';

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [
//     RouterOutlet,
//     RouterLink      // ✅ REQUIRED for routerLink to work
//   ],
//   templateUrl: './app.html',
//   styleUrls: ['./app.css']
// })
// export class AppComponent implements OnInit {



//   role: string = '';

//   constructor(private router: Router) {}

//   isLoggedIn(): boolean {
//     return localStorage.getItem('loggedIn') === 'true';
//   }

//   isAdmin(): boolean {
//     return localStorage.getItem('role') === 'admin';
//   }

//   getRole(): string {
//     return localStorage.getItem('role') || '';
//   }


// username: string = '';

// ngOnInit() {
//   // Try direct username
//   const directUsername = localStorage.getItem('username');
//   if (directUsername) {
//     this.username = directUsername;
//     return;
//   }

//   // Try user object
//   const user = localStorage.getItem('user');
//   if (user) {
//     const parsed = JSON.parse(user);
//     this.username =
//       parsed.username ||
//       parsed.name ||
//       parsed.email?.split('@')[0] ||
//       'User';
//   }
// }

// logout() {
//     localStorage.clear();
//     this.router.navigate(['/login']);
//   }

// }


import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from './services/auth.service';
import { BlogService } from './services/blog.service';
import { DemoService } from './services/demo.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent implements OnInit {

  username: string = '';
  pendingCount: number = 0;
  private pollingInterval: any;

  constructor(
    protected demo: DemoService,
    private router: Router,
    private authService: AuthService,
    private blogService: BlogService
  ) { }

  ngOnInit() {
    this.authService.user$.subscribe(user => {
      this.username = user ? user.name : '';
      if (this.isAdmin()) {
        this.checkPendingCount();
        this.startPolling();
      } else {
        this.stopPolling();
      }
    });

    // Refresh count on any navigation if admin
    this.router.events.subscribe(() => {
      if (this.isAdmin()) this.checkPendingCount();
    });
  }

  isAdmin(): boolean {
    return sessionStorage.getItem('role') === 'admin';
  }

  isLoggedIn(): boolean {
    return !!sessionStorage.getItem('role');
  }

  checkPendingCount() {
    this.blogService.getAll(1, 1, 'pending').subscribe({
      next: (res: any) => {
        this.pendingCount = res.total || 0;
      },
      error: () => {
        this.pendingCount = 0;
      }
    });
  }

  private startPolling() {
    if (this.pollingInterval) return;
    this.pollingInterval = setInterval(() => {
      this.checkPendingCount();
    }, 30000); // Every 30 seconds
  }

  private stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    this.pendingCount = 0;
  }

  logout() {
    this.stopPolling();
    this.authService.clearUser();
    sessionStorage.clear();
    this.router.navigate(['/login']);
  }

  goToRandomBlog() {
    this.blogService.getRandom().subscribe({
      next: (blog: any) => {
        if (blog && blog.id) {
          this.router.navigate(['/view', blog.id]);
        }
      },
      error: (err) => {
        console.error('Error fetching random blog:', err);
        const msg = err.status === 404 ? 'No published blogs found in the database.' : 'Server error: ' + (err.message || 'Connection failed');
        alert(msg);
      }
    });
  }
}
