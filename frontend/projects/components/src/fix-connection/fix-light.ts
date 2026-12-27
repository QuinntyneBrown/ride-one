import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** What the bike's Bluetooth light is doing. */
export type FixLightLook = 'blinking' | 'steady' | 'off' | 'cant-tell';

/**
 * The bike's Bluetooth light, drawn doing what the words beside it say (design-system block fix-light). It is hidden
 * from assistive technology, which has the words. A dashed ring marks blinking when the light cannot move.
 */
@Component({
  selector: 'wz-fix-light',
  templateUrl: './fix-light.html',
  styleUrl: './fix-light.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'fix-light',
    'aria-hidden': 'true',
    '[class.fix-light--blinking]': 'look() === "blinking"',
    '[class.fix-light--off]': 'look() === "off"',
    '[class.fix-light--large]': 'large()',
  },
})
export class FixLight {
  readonly look = input.required<FixLightLook>();
  readonly large = input(false);
}
