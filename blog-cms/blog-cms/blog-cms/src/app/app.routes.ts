// import { Routes } from '@angular/router';
// import { BlogListComponent } from './blogs/blog-list/blog-list';
// import { BlogAddComponent } from './blogs/blog-add/blog-add';
// import { BlogEditComponent } from './blogs/blog-edit/blog-edit';
// import { BlogViewComponent } from './blogs/blog-view/blog-view';

// export const routes: Routes = [
//   { path: '', component: BlogListComponent },
//   { path: 'add', component: BlogAddComponent },
//   { path: 'edit/:id', component: BlogEditComponent },
//   { path: 'view/:id', component: BlogViewComponent }
// ];

import { Routes } from '@angular/router';
import { BlogListComponent } from './blogs/blog-list/blog-list';
import { BlogAddComponent } from './blogs/blog-add/blog-add';
import { BlogEditComponent } from './blogs/blog-edit/blog-edit';
import { BlogViewComponent } from './blogs/blog-view/blog-view';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { UserDetailComponent } from './admin/user-detail/user-detail.component';
import { AdminDashboardComponent } from './admin/admin-dashboard/admin-dashboard';
import { ProfileComponent } from './profile/profile.component';
import { PublicProfileComponent } from './profile/public-profile'; // ✅ Add
import { authGuard } from './services/guards/auth.guard';
import { adminGuard } from './services/guards/admin.guard';

export const routes: Routes = [
  // { path: 'admin/users', component: UserListComponent },
  { path: 'admin/users/:id', component: UserDetailComponent, canActivate: [adminGuard] },
  { path: 'admin/dashboard', component: AdminDashboardComponent, canActivate: [adminGuard] },
  { path: 'author/:name', component: PublicProfileComponent }, // ✅ Public Portfolio
  { path: 'profile/:id', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },


  { path: 'register', component: RegisterComponent },
  { path: 'login', component: LoginComponent },   // ✅ LOGIN PAGE
  { path: '', component: BlogListComponent },
  { path: 'add', component: BlogAddComponent, canActivate: [authGuard] }, // ✅ Protect
  { path: 'edit/:id', component: BlogEditComponent },
  { path: 'view/:id', component: BlogViewComponent },
  { path: '**', redirectTo: '' }
];
