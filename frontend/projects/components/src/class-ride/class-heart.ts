import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { BandState } from '@telo/api';
import { formatMetric } from '../metric/format-metric';

/**
 * The Heart rate tile of the bike panel (design-system block class-heart, L2-196): the button that connects the band,
 * cancels or tries again, or the heart rate with the button that disconnects it.
 */
@Component({
  selector: 'wz-class-heart',
  templateUrl: './class-heart.html',
  styleUrl: './class-heart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassHeart {
  readonly state = input.required<BandState>();
  /** Beats a minute, or `null` when unknown, which reads "—". */
  readonly bpm = input.required<number | null>();
  // "connect" and "disconnect" say what the rider asked for; neither is a DOM event.
  readonly connect = output<void>();
  readonly disconnect = output<void>();

  protected readonly value = computed(() => formatMetric(this.bpm(), 0));
}
