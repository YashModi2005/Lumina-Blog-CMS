import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';

@Injectable({
    providedIn: 'root'
})
export class UserService {

    private API_URL = 'http://localhost:3000/api/users';

    constructor(private http: HttpClient) { }

    getAll(): Observable<any[]> {
        return this.http.get<any[]>(this.API_URL, { headers: this.getHeaders() });
    }

    private getHeaders(): HttpHeaders {
        return new HttpHeaders({
            'x-role': sessionStorage.getItem('role') || '',
            'x-userid': sessionStorage.getItem('id') || '',
            'x-email': sessionStorage.getItem('email') || ''
        });
    }

    getUserById(id: number): Observable<User> {
        return new Observable(observer => {
            this.getAll().subscribe({
                next: (users) => {
                    const user = users.find(u => u.id == id);
                    if (user) {
                        observer.next(user);
                    } else {
                        observer.error('User not found');
                    }
                    observer.complete();
                },
                error: (err) => observer.error(err)
            });
        });
    }

    updateUser(id: number, data: any): Observable<any> {
        return this.http.put(`${this.API_URL}/${id}`, data, { headers: this.getHeaders() });
    }
}
