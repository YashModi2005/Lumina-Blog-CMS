import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Comment } from '../models/comment.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CommentService {

  private API_URL = environment.apiUrl;

  constructor(private http: HttpClient) { }

  getComments(blogId: number) {
    return this.http.get<Comment[]>(`${this.API_URL}/comments/${blogId}`);
  }

  addComment(blogId: number, text: string) {
    return this.http.post<Comment>(
      `${this.API_URL}/comments`,
      { blogId, text }
    );
  }
}
