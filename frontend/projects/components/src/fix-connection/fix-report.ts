import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Button } from '../button/button';

/**
 * "What we checked" (design-system block fix-report, L2-192 AC5): the facts someone helping the rider asks for first,
 * and a button that copies them.
 */
@Component({
  selector: 'wz-fix-report',
  imports: [Button],
  templateUrl: './fix-report.html',
  styleUrl: './fix-report.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fix-report', role: 'region', 'aria-labelledby': 'fix-report-title' },
})
export class FixReport {
  readonly lines = input.required<readonly { readonly name: string; readonly value: string }[]>();
  /** What came of the last copy, while the button says so. */
  readonly copy = input<'copied' | 'refused' | null>(null);
  readonly copied = output<void>();
  protected readonly label = computed(() => {
    const copy = this.copy();
    if (copy === null) return 'Copy report';
    return copy === 'copied' ? 'Copied' : 'Could not copy';
  });
}
