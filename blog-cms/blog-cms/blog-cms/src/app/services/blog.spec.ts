import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { BlogService } from './blog.service';

describe('BlogService', () => {
  it('should be created', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    expect(TestBed.inject(BlogService)).toBeTruthy();
  });
});
