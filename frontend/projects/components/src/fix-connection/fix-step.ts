import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A line of advice under a step: its first words stand out. */
export interface FixTip {
  readonly strong: string;
  readonly text: string;
}

/**
 * A step of Fix Connection (design-system block fix-step): its title, the page's `h1`, which the page focuses as the
 * step opens (L2-188 AC13); the line under it; the step's own content; and the tip that closes it.
 */
@Component({
  selector: 'wz-fix-step',
  templateUrl: './fix-step.html',
  styleUrl: './fix-step.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fix-step' },
})
export class FixStep {
  readonly title = input.required<string>();
  readonly lead = input.required<string>();
  readonly tip = input<FixTip | null>(null);
}
