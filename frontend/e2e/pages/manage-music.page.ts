import type { Page, Locator } from '@playwright/test';

export class ManageMusicPage {
  readonly dialog: Locator;
  constructor(page: Page) {
    this.dialog = page.getByRole('dialog', { name: 'Manage music' });
  }
  field(name: string) {
    return this.dialog.getByRole('textbox', { name, exact: true });
  }
  button(name: string) {
    return this.dialog.getByRole('button', { name, exact: true });
  }
  get warning() {
    return this.dialog.getByRole('alert');
  }
}
