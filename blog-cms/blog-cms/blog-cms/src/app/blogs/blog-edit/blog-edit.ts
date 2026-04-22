//   import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { ActivatedRoute, Router } from '@angular/router';
// import { FormsModule } from '@angular/forms';
// import { BlogService } from '../../services/blog.service';
// import { Blog } from '../../blog';

// @Component({
//   selector: 'app-blog-edit',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './blog-edit.html',
//   styleUrl: './blog-edit.css'
// })
// export class BlogEditComponent implements OnInit {

//   id!: number;
//   title: string = '';
//   author: string = '';
//   category: string = '';
//   content: string = '';
// createdAt!: string;

//   constructor(
//     private route: ActivatedRoute,
//     private router: Router,
//     private blogService: BlogService
//   ) {}

//   ngOnInit(): void {
//     this.id = Number(this.route.snapshot.paramMap.get('id'));

//     this.blogService.getById(this.id).subscribe({
//       next: (blog: Blog) => {
//         this.title = blog.title;
//         this.author = blog.author;
//         this.category = blog.category;
//         this.content = blog.content;
//         this.createdAt = blog.createdAt;
//       },
//       error: (err) => {
//         console.error('Error loading blog', err);
//       }
//     });
//   }

//   updateBlog(): void {
//     const updatedBlog: Blog = {
//       id: this.id,
//       title: this.title,
//       author: this.author,
//       category: this.category,
//       content: this.content,
//       createdAt: this.createdAt // ✅ MUST BE INCLUDED
//     };

//     this.blogService.update(updatedBlog).subscribe(() => {
//       this.router.navigate(['/']);
//     }); 
//   }
//   goHome(): void {
//   this.router.navigate(['/']);
// }
// }


import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BlogService } from '../../services/blog.service';
import { finalize } from 'rxjs';
import { Blog } from '../../blog';

@Component({
  selector: 'app-blog-edit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './blog-edit.html',
  styleUrl: './blog-edit.css'
})
export class BlogEditComponent implements OnInit {

  id: number | null = null;
  isSubmitting = false;
  title = '';
  author = '';
  category = '';
  content = '';
  createdAt = '';
  image = '';
  status = '';
  originalBlog: Blog | any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private blogService: BlogService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    this.id = Number(rawId);
    console.log('BlogEdit ngOnInit - raw id:', rawId, '| parsed id:', this.id);

    this.blogService.getById(this.id).subscribe({
      next: (blog: any) => {
        console.log('BlogEdit: blog loaded:', blog);
        this.title = blog.title || '';
        this.author = blog.author || '';
        this.category = blog.category || '';
        this.content = blog.content || '';
        this.createdAt = blog.createdAt || '';
        this.image = blog.image || '';
        this.status = blog.status || '';
        this.originalBlog = blog;
        console.log('BlogEdit: fields set - title:', this.title, '| author:', this.author);
        this.cdr.detectChanges(); // force view update
      },
      error: err => {
        console.error('BlogEdit: failed to load blog:', err);
      }
    });
  }

  updateBlog(isDraft: boolean = false): void {
    if (this.isSubmitting) return;

    const updatedBlog: any = {
      id: this.id,
      title: this.title,
      author: this.author,
      category: this.category,
      content: this.content,
      createdAt: this.createdAt,
      image: this.image,
      // If user clicks "Save as Draft", it is 'draft'.
      // If status is 'draft' or 'rejected' and user clicks "Update", it becomes 'pending'.
      status: isDraft ? 'draft' : (['draft', 'rejected'].includes(this.status) ? 'pending' : (this.status || 'pending'))
    };

    console.log('DEBUG: Updating blog...', { isDraft, status: updatedBlog.status });

    this.isSubmitting = true;
    this.blogService.update(updatedBlog.id!, updatedBlog).pipe(
      finalize(() => this.isSubmitting = false)
    ).subscribe({
      next: (res) => {
        console.log('DEBUG: Update success:', res);
        this.router.navigate(['/profile']);
      },
      error: err => console.error('DEBUG: Update failed:', err)
    });
  }

  goHome(): void {
    this.router.navigate(['/']);
  }
}
