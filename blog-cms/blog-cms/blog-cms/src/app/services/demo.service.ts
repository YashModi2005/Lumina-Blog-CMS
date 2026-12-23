import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export interface DemoLogin {
  role: string;
  email: string;
  password: string;
}

// The public demo site shows a notice and ready-made logins. A normal site shows neither.
@Injectable({ providedIn: 'root' })
export class DemoService {
  readonly logins = signal<DemoLogin[]>([]);

  constructor(http: HttpClient) {
    http.get<{ demo: boolean; logins?: DemoLogin[] }>(`${environment.apiUrl}/api/demo`).subscribe({
      next: res => this.logins.set(res.logins ?? []),
      error: () => {} // the pages themselves report when the server cannot be reached
    });
  }
}
