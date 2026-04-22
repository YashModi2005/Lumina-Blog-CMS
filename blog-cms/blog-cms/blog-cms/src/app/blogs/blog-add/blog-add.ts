// import { Component } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import { Router } from '@angular/router';
// import { BlogService } from '../../services/blog.service';

// @Component({
//   selector: 'app-blog-add',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './blog-add.html',
//   styleUrl: './blog-add.css'
// })
// export class BlogAddComponent {

//   title = '';
//   author = '';
//   category = '';
//   content = '';

//   constructor(
//     private blogService: BlogService,
//     private router: Router
//   ) {}

//   addBlog() {
//     this.blogService.add({
//       id: Date.now(),
//       title: this.title,
//       author: this.author,
//       category: this.category,
//       content: this.content,
//       createdAt: new Date()
//     });
//     this.router.navigate(['/']);
//   }
// }


import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BlogService } from '../../services/blog.service';
import { Blog } from '../../blog';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-blog-add',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './blog-add.html',
  styleUrl: './blog-add.css'
})
export class BlogAddComponent {

  title = '';
  content: string = '';
  author = '';
  image: string = '';
  authorEmail: string = '';
  isSubmitting: boolean = false;
  minChars = 500;

  get isContentTooShort(): boolean {
    return this.content.length < this.minChars;
  }

  category = '';
  toastMessage = '';
  
  // AI State
  isSuggestingCategory = false;
  suggestedCategory = '';

  constructor(
    private blogService: BlogService,
    private router: Router
  ) {
    this.author = sessionStorage.getItem('username') || '';
    this.authorEmail = sessionStorage.getItem('email') || '';
  }

  //   addBlog(): void {
  //     const newBlog = {
  //   title: this.title,
  //   author: this.author,
  //   category: this.category,
  //   content: this.content,
  //   createdAt: new Date()
  // };


  //     // 🔴 MUST SUBSCRIBE
  //     this.blogService.add(newBlog).subscribe({
  //       next: () => {
  //         this.router.navigate(['/']);
  //       },
  //       error: (err) => {
  //         console.error('Error adding blog', err);
  //       }
  //     });
  //   }

  addBlog(isDraft: boolean = false): void {
    if (this.isSubmitting) return;

    const newBlog: Blog = {
      title: this.title,
      author: this.author,
      authorEmail: this.authorEmail || sessionStorage.getItem('email') || '',
      category: this.category,
      content: this.content,
      image: this.image,
      likes: [],
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    // Explicitly set status to 'draft' or 'pending'
    newBlog.status = isDraft ? 'draft' : 'pending';

    console.log('DEBUG: Adding blog...', { isDraft, status: newBlog.status });

    this.isSubmitting = true;
    this.blogService.add(newBlog).pipe(
      finalize(() => this.isSubmitting = false)
    ).subscribe({
      next: (res: any) => {
        console.log('DEBUG: Blog added response:', res);
        if (isDraft || res.status === 'draft') {
          this.showToast('Blog saved as draft! 💾');
        } else if (res.status === 'pending') {
          this.showToast('Blog submitted! Waiting for Admin approval. ⏳');
        } else {
          this.showToast('Blog published successfully! 🚀');
        }
        setTimeout(() => {
          this.router.navigate(['/profile']);
        }, 3000); // Increased delay for better readability
      },
      error: err => {
        console.error(err);
        this.showToast('Failed to add blog');
      }
    });
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  /* ================= AI LOGIC ================= */

  suggestCategory() {
    if (!this.title.trim()) return;
    this.isSuggestingCategory = true;
    
    // Simulate AI processing delay
    setTimeout(() => {
      const title = this.title.toLowerCase();
      
      if (title.includes('ai') || title.includes('neural') || title.includes('intelligence') || title.includes('machine')) {
        this.suggestedCategory = 'AI';
      } else if (title.includes('code') || title.includes('software') || title.includes('tech') || title.includes('app')) {
        this.suggestedCategory = 'Tech';
      } else if (title.includes('travel') || title.includes('trip') || title.includes('world') || title.includes('explore')) {
        this.suggestedCategory = 'Travel';
      } else if (title.includes('health') || title.includes('fitness') || title.includes('food') || title.includes('doctor')) {
        this.suggestedCategory = 'Health';
      } else if (title.includes('business') || title.includes('money') || title.includes('startup') || title.includes('market')) {
        this.suggestedCategory = 'Business';
      } else {
        this.suggestedCategory = 'Others';
      }
      
      this.category = this.suggestedCategory;
      this.isSuggestingCategory = false;
      this.showToast(`AI Suggestion: ${this.suggestedCategory} ✨`);
    }, 1200);
  }

  showToast(message: string) {
    this.toastMessage = message;
    console.log('TOAST:', message);
    setTimeout(() => {
      this.toastMessage = '';
    }, 4000); // Keep toast longer
  }
}
