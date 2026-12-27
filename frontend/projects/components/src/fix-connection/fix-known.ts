import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** What the app knows of this device, set apart from what it asks (design-system block fix-known, L2-191 AC2). */
@Component({
  selector: 'wz-fix-known',
  templateUrl: './fix-known.html',
  styleUrl: './fix-known.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FixKnown {
  readonly facts = input.required<readonly string[]>();
}
