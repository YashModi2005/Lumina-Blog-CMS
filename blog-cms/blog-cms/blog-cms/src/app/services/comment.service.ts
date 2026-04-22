import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Comment } from '../models/comment.model';

@Injectable({
  providedIn: 'root'
})
export class CommentService {

  private API_URL = 'http://localhost:3000';

  constructor(private http: HttpClient) { }

  getComments(blogId: number) {
    return this.http.get<Comment[]>(`${this.API_URL}/comments/${blogId}`);
  }

  addComment(blogId: number, text: string) {
    const headers = new HttpHeaders({
      'x-role': sessionStorage.getItem('role') || '',
      'x-username': sessionStorage.getItem('name') || 'Anonymous'
    });

    return this.http.post<Comment>(
      `${this.API_URL}/comments`,
      { blogId, text },
      { headers }
    );
  }
}
