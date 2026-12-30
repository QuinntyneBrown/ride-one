import type { Page } from '@playwright/test';
export class CoursesPage {
  constructor(private readonly page: Page) {}
  open() {
    return this.page.goto('/');
  }
  get search() {
    return this.page.getByRole('searchbox', { name: 'Search courses' });
  }
  get duration() {
    return this.page.getByRole('combobox', { name: 'Duration' });
  }
  get clear() {
    return this.page.getByRole('button', { name: 'Clear filters' });
  }
  get back() {
    return this.page.getByRole('button', { name: 'Courses', exact: true });
  }
  course(name: string) {
    return this.page.getByRole('button', { name, exact: true });
  }
}
