import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The seconds the bike has still to go without power, as large as the screen allows (design-system block fix-wait,
 * L2-190 AC2). A timer, which assistive technology reads when asked and not at every second.
 */
@Component({
  selector: 'wz-fix-wait',
  templateUrl: './fix-wait.html',
  styleUrl: './fix-wait.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // How far the bar is filled.
  host: { '[style.--value]': '(100 * (of() - left())) / of() + "%"' },
})
export class FixWait {
  readonly left = input.required<number>();
  /** How many seconds the wait is in all, for the bar. */
  readonly of = input.required<number>();
}
