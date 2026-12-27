import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FixLight, type FixLightLook } from './fix-light';

/** A card of a step: what to do or to answer, and a line on how. */
export interface FixCard {
  readonly name: string;
  readonly how: string;
}

/** An answer to "What is its Bluetooth light doing?", with the light drawn doing it. */
export interface FixLightCard extends FixCard {
  readonly light: FixLightLook;
}

/**
 * A step's cards (design-system blocks fix-cards and fix-card): the answers about the light, things to do with a box to
 * tick, or things to do in order. A box is a native checkbox and its whole card the target; what is ticked is the
 * rider's own memory, so it is read by nothing and goes when the step does (L2-188 AC8).
 */
@Component({
  selector: 'wz-fix-cards',
  imports: [FixLight],
  templateUrl: './fix-cards.html',
  styleUrl: './fix-cards.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FixCards {
  readonly cards = input<readonly FixCard[]>([]);
  /** Whether the cards are done in order, and so are numbered instead of ticked. */
  readonly ordered = input(false);
  /** The answers about the light, in place of things to do. */
  readonly lights = input<readonly FixLightCard[] | null>(null);
  readonly answered = output<FixLightLook>();
}
