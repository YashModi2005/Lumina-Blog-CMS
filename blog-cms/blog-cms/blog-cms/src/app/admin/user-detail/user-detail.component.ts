import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-user-detail',
  standalone: true,                 // ✅ REQUIRED          // ✅ FIXES *ngIf WARNING
  templateUrl: './user-detail.html'
  
})
export class UserDetailComponent implements OnInit {

  user: any;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient
  ) {}

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    this.http.get<any[]>('http://localhost:3000/api/users')
      .subscribe(users => {
        this.user = users.find(u => u.id == id);
      });
  }
}
