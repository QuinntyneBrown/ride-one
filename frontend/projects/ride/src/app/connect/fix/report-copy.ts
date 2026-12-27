import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { CLIPBOARD } from '@telo/api';

/** How long the button says what came of a copy. */
export const TOLD_FOR_MS = 2000;

/**
 * Copy report (L2-192 AC5), provided on its page: copies the report and says so for two seconds, or says that it could
 * not. Its timer goes when the rider leaves the screen.
 */
@Injectable()
export class ReportCopy {
  private readonly clipboard = inject(CLIPBOARD);
  private readonly told = signal<'copied' | 'refused' | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** What came of the copy made in the last two seconds, or `null`. */
  readonly result = this.told.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  async copy(text: string): Promise<void> {
    const result = await this.clipboard.copy(text).then(
      () => 'copied' as const,
      () => 'refused' as const,
    );
    clearTimeout(this.timer);
    this.told.set(result);
    this.timer = setTimeout(() => this.told.set(null), TOLD_FOR_MS);
  }
}
