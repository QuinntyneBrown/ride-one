import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FixLight, type FixLightLook } from './fix-light';

/** One thing to read, as large as the screen allows (design-system block fix-panel). */
@Component({
  selector: 'wz-fix-panel',
  imports: [FixLight],
  templateUrl: './fix-panel.html',
  styleUrl: './fix-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FixPanel {
  /** The light to wait for, drawn above the words. */
  readonly light = input<FixLightLook | null>(null);
  readonly title = input.required<string>();
  readonly body = input.required<string>();
}
