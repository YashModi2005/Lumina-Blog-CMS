
// import { Injectable } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { Observable } from 'rxjs';
// import { Blog } from '../blog';

// @Injectable({
//   providedIn: 'root'
// })
// export class BlogService {

//   private API_URL = 'http://localhost:3000/blogs';

//   constructor(private http: HttpClient) {}

//   getAll(): Observable<Blog[]> {
//     return this.http.get<Blog[]>(this.API_URL);
//   }

//   getById(id: number): Observable<Blog> {
//     return this.http.get<Blog>(`${this.API_URL}/${id}`);
//   }

//   add(blog: Blog): Observable<Blog> {
//     return this.http.post<Blog>(this.API_URL, blog);
//   }

//   update(id: number, blog: Blog): Observable<any> {
//     return this.http.put(`${this.API_URL}/${id}`, blog);
//   }

//   delete(id: number): Observable<any> {
//     return this.http.delete(`${this.API_URL}/${id}`);
//   }
// }


import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class BlogService {

  private API_URL = 'http://localhost:3000';

  constructor(private http: HttpClient) { }

  /* ================= PUBLIC ================= */

  // get all blogs
  // getAll() {
  //   return this.http.get<any[]>(`${this.API_URL}/blogs`);
  // }

  getAll(page: number = 1, limit: number = 5, status: string = 'published', author?: string, authorEmail?: string, search?: string, category?: string, sortBy?: string) {
    let url = `${this.API_URL}/blogs?page=${page}&limit=${limit}&status=${status}`;
    if (author) url += `&author=${encodeURIComponent(author)}`;
    if (authorEmail) url += `&authorEmail=${encodeURIComponent(authorEmail)}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (category && category !== 'All') url += `&category=${encodeURIComponent(category)}`;
    if (sortBy) url += `&sortBy=${encodeURIComponent(sortBy)}`;
    // Prevent caching
    url += `&_t=${new Date().getTime()}`;
    return this.http.get<{
      total: number;
      page: number;
      limit: number;
      data: any[];
    }>(url);
  }

  // get blog by id
  getById(id: number) {
    return this.http.get<any>(`${this.API_URL}/blogs/${id}`);
  }

  // get a random blog
  getRandom() {
    return this.http.get<any>(`${this.API_URL}/api/blogs/random`);
  }

  /* ================= ADMIN ================= */

  // add blog (User/Admin)
  add(blog: any) {
    return this.http.post(
      `${this.API_URL}/blogs`,
      blog,
      { headers: this.getRoleHeader() }
    );
  }

  // approve blog (ADMIN)
  approve(id: number) {
    return this.http.put(
      `${this.API_URL}/blogs/${id}`,
      { status: 'published' },
      { headers: this.getRoleHeader() }
    );
  }

  // reject blog (ADMIN)
  reject(id: number, comment: string) {
    return this.http.put(
      `${this.API_URL}/blogs/${id}`,
      { status: 'rejected', adminComment: comment },
      { headers: this.getRoleHeader() }
    );
  }

  // update blog (ADMIN)
  update(id: number, blog: any) {
    return this.http.put(
      `${this.API_URL}/blogs/${id}`,
      blog,
      { headers: this.getRoleHeader() }
    );
  }

  // delete blog (ADMIN)
  delete(id: number) {
    return this.http.delete(
      `${this.API_URL}/blogs/${id}`,
      { headers: this.getRoleHeader() }
    );
  }

  // like blog (USER/ADMIN)
  like(id: number) {
    return this.http.post(
      `${this.API_URL}/blogs/${id}/like`,
      {},
      { headers: this.getRoleHeader() }
    );
  }

  /* ================= ANALYTICS ================= */

  getAnalytics() {
    return this.http.get<any>(
      `${this.API_URL}/api/analytics/stats`,
      { headers: this.getRoleHeader() }
    );
  }

  /* ================= SPECIALIZED ADMIN STATUS ENDPOINTS ================= */

  getStatusBlogs(status: 'pending' | 'published' | 'draft', page: number = 1, limit: number = 100) {
    return this.http.get<{
      total: number;
      page: number;
      limit: number;
      data: any[];
    }>(`${this.API_URL}/api/admin/blogs/${status}?page=${page}&limit=${limit}`, { headers: this.getRoleHeader() });
  }

  getPendingBlogs(page: number = 1, limit: number = 100) {
    return this.getStatusBlogs('pending', page, limit);
  }

  getPublishedBlogs(page: number = 1, limit: number = 100) {
    return this.getStatusBlogs('published', page, limit);
  }

  getDraftBlogs(page: number = 1, limit: number = 100) {
    return this.getStatusBlogs('draft', page, limit);
  }

  // get blogs by author email
  getByAuthor(email: string) {
    return this.http.get<any[]>(
      `${this.API_URL}/api/blogs/author/${encodeURIComponent(email)}`,
      { headers: this.getRoleHeader() }
    );
  }

  /* ================= HELPER ================= */

  private getRoleHeader(): HttpHeaders {
    return new HttpHeaders({
      'x-role': sessionStorage.getItem('role') || '',
      'x-email': sessionStorage.getItem('email') || ''
    });
  }
}
