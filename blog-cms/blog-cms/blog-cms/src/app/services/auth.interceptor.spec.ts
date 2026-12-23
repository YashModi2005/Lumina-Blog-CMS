import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'login', children: [] }]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.setUser({ name: 'Asha', email: 'asha@example.com', role: 'user', id: 5, token: 'abc' });
  });

  it('sends the token to our backend only', () => {
    http.get('http://localhost:3000/blogs').subscribe();
    http.get('https://example.com/').subscribe();
    expect(backend.expectOne('http://localhost:3000/blogs').request.headers.get('Authorization')).toBe('Bearer abc');
    expect(backend.expectOne('https://example.com/').request.headers.has('Authorization')).toBe(false);
  });

  it('logs out when the login has expired', () => {
    http.get('http://localhost:3000/api/users').subscribe({ error: () => {} });
    backend.expectOne('http://localhost:3000/api/users').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(false);
    expect(sessionStorage.getItem('token')).toBeNull();
  });
});
