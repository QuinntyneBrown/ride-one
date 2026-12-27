import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Button } from '../button/button';

/** Something to try outside the app. */
export interface FixAdvice {
  readonly title: string;
  readonly body: string;
}

/** A step the rider has not tried, by its number and name. */
export interface FixOpenStep {
  readonly step: number;
  readonly name: string;
}

/**
 * Where to look next when no bike was found (design-system block fix-end, L2-192 AC2 to AC4): the steps still open
 * first, each a button, then what to try outside the app, beside the report, which is its content.
 */
@Component({
  selector: 'wz-fix-end',
  imports: [Button],
  templateUrl: './fix-end.html',
  styleUrl: './fix-end.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FixEnd {
  readonly open = input<readonly FixOpenStep[]>([]);
  readonly advice = input.required<readonly FixAdvice[]>();
  /** The rider opens a step that was not tried. */
  readonly reopened = output<number>();
}
