import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();

  constructor() {
    this.loadUserFromSession();
  }

  private loadUserFromSession() {
    const name = sessionStorage.getItem('name');
    const email = sessionStorage.getItem('email');
    const role = sessionStorage.getItem('role') as 'admin' | 'user' | 'guest';
    const id = sessionStorage.getItem('id');
    const createdAt = sessionStorage.getItem('createdAt');

    if (!sessionStorage.getItem('token')) {
      sessionStorage.clear(); // logged in before tokens existed: log in again
      return;
    }

    if (name && email && role) {
      this.userSubject.next({ 
        name, 
        email, 
        role, 
        id: id ? Number(id) : undefined,
        createdAt: createdAt || undefined 
      });
    }
  }

  setUser(user: User) {
    sessionStorage.setItem('name', user.name);
    sessionStorage.setItem('email', user.email);
    sessionStorage.setItem('role', user.role);
    sessionStorage.setItem('username', user.name); // Legacy support
    if (user.token) sessionStorage.setItem('token', user.token);
    if (user.id) sessionStorage.setItem('id', user.id.toString());
    if (user.createdAt) sessionStorage.setItem('createdAt', user.createdAt);

    this.userSubject.next(user);
  }

  clearUser() {
    sessionStorage.clear();
    this.userSubject.next(null);
  }

  getToken(): string | null {
    return sessionStorage.getItem('token');
  }

  isAdmin(): boolean {
    const user = this.userSubject.getValue();
    return user?.role === 'admin';
  }

  isLoggedIn(): boolean {
    return !!this.userSubject.getValue();
  }

  getCurrentUser(): User | null {
    return this.userSubject.getValue();
  }
}
