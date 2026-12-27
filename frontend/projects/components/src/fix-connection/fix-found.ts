import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FixStep } from './fix-step';

/** "Your bike is connected" (design-system block fix-found, L2-192 AC1): the bike, and what to close next time. */
@Component({
  selector: 'wz-fix-found',
  imports: [FixStep],
  templateUrl: './fix-found.html',
  styleUrl: './fix-found.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fix-found', role: 'status' },
})
export class FixFound {
  /** The bike's name, and its identifier when it has one. */
  readonly bike = input.required<string>();
  protected readonly tip = {
    strong: 'Next time,',
    text: 'close the Echelon app, and any other Telo Ride 1 tab, before you ride.',
  };
}
