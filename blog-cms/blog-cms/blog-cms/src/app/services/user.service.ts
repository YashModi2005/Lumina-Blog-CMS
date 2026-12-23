import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class UserService {

    private API_URL = `${environment.apiUrl}/api/users`;

    constructor(private http: HttpClient) { }

    getAll(): Observable<any[]> {
        return this.http.get<any[]>(this.API_URL);
    }

    // Your own profile, or anyone's if you are an admin
    getUserById(id: number): Observable<User> {
        return this.http.get<User>(`${this.API_URL}/${id}`);
    }

    updateUser(id: number, data: any): Observable<any> {
        return this.http.put(`${this.API_URL}/${id}`, data);
    }
}
