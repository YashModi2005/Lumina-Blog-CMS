// import { Component } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { Router } from '@angular/router';
// import { FormsModule } from '@angular/forms';

// @Component({
//   selector: 'app-login',
//   standalone: true,              // ✅ THIS WAS MISSING
//   imports: [FormsModule],        // ✅ THIS FIXES ngModel
//   templateUrl: './login.html',
//   styleUrls: ['./login.css']
// })
// export class LoginComponent {

//   email = '';
//   password = '';

//   constructor(
//     private http: HttpClient,
//     private router: Router
//   ) {}

//   login() {
//     this.http.post<{ role: string }>('http://localhost:3000/api/login', {
//       email: this.email,
//       password: this.password
//     }).subscribe({
//       next: (res) => {
//         if (res.role === 'admin') {
//           this.router.navigate(['/admin-users']);
//         } else {
//           this.router.navigate(['/blogs']);
//         }
//       },
//       error: () => {
//         alert('Invalid credentials');
//       }
//     });
//   }
// }
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { DemoLogin, DemoService } from '../services/demo.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {

  email = '';
  password = '';

  constructor(
    protected demo: DemoService,
    private http: HttpClient,
    private router: Router,
    private authService: AuthService

  ) { }

  //   login() {
  // this.http.post<{ role: string; name: string }>('http://localhost:3000/api/login', {
  //       email: this.email,
  //       password: this.password
  //     }).subscribe({
  //       next: (res) => {

  //         localStorage.setItem('loggedIn', 'true');
  //         localStorage.setItem('role', res.role);
  //         localStorage.setItem('name', res.name);

  //         if (res.role === 'admin') {
  //           this.router.navigate(['/admin/users']);
  //         } else {
  //           this.router.navigate(['/blogs']);
  //         }
  //       },
  //       error: () => {
  //         alert('Invalid credentials');
  //       }
  //     });
  //   }

  useDemo(login: DemoLogin) {
    this.email = login.email;
    this.password = login.password;
    this.login();
  }

  login() {
    this.http.post<{ token: string; role: string; name: string; email: string; id?: number; createdAt?: string }>(
      `${environment.apiUrl}/api/login`,
      {
        email: this.email,
        password: this.password
      }
    ).subscribe({
      next: (res) => {

        sessionStorage.setItem('loggedIn', 'true');
        // Let AuthService handle the rest of session storage
        this.authService.setUser({
          token: res.token,
          name: res.name,
          email: res.email,
          role: res.role as 'admin' | 'user' | 'guest',
          id: res.id ? Number(res.id) : undefined,
          createdAt: res.createdAt ? String(res.createdAt) : undefined
        });

        if (res.role === 'admin') {
          this.router.navigate(['/admin/users']);
        } else {
          this.router.navigate(['/blogs']);
        }
      },
      error: (err) => {
        alert(err.error?.message || 'Could not reach the server. Please try again.');
      }
    });
  }

}
