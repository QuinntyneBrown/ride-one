import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Button } from '../button/button';

/**
 * The buttons pinned to the foot of Fix Connection (design-system block fix-actions, L2-188 AC12), with what the last
 * search came to beside them. The status's element is there before its words, so a screen reader hears them come.
 */
@Component({
  selector: 'wz-fix-actions',
  imports: [Button],
  templateUrl: './fix-actions.html',
  styleUrl: './fix-actions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FixActions {
  /** What the last search came to, or `null`. */
  readonly status = input<string | null>(null);
  readonly mainLabel = input.required<string>();
  /** The other way on, or `null` when there is none. */
  readonly quietLabel = input<string | null>(null);
  /** A picked bike is connecting: the main button is busy and off, and the other is gone (L2-188 AC6). */
  readonly busy = input(false);
  readonly main = output<void>();
  readonly quiet = output<void>();
}
