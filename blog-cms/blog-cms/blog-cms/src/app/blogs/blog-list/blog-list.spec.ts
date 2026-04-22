// import { ComponentFixture, TestBed } from '@angular/core/testing';

// // import { BlogList } from './blog-list';
// import { BlogListComponent } from './blog-list';

// describe('BlogList', () => {
//   let component: BlogList;
//   let fixture: ComponentFixture<BlogList>;

//   beforeEach(async () => {
//     await TestBed.configureTestingModule({
//       imports: [BlogList]
//     })
//     .compileComponents();

//     fixture = TestBed.createComponent(BlogList);
//     component = fixture.componentInstance;
//     await fixture.whenStable();
//   });

//   it('should create', () => {
//     expect(component).toBeTruthy();
//   });
// });
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BlogListComponent } from './blog-list';

describe('BlogListComponent', () => {
  let component: BlogListComponent;
  let fixture: ComponentFixture<BlogListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BlogListComponent] // standalone component
    }).compileComponents();

    fixture = TestBed.createComponent(BlogListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
