import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
} from '@angular/core';
import {
  Button,
  FixActions,
  FixCards,
  FixFound,
  FixPanel,
  FixStep,
  FixSteps,
  FixWait,
  Lockup,
} from '@telo/components';
import { FullscreenButton } from '../../fullscreen/fullscreen-button';
import { BikeRest, REST_SECONDS } from './bike-rest';
import { FixConnectionStore } from './fix-connection-store';
import {
  type FixWay,
  HOLDERS,
  LIGHTS,
  POWER,
  RESTART,
  foot,
  stepNames,
  stepWords,
} from './fix-words';

/**
 * Fix Connection at `/connect/fix` (docs/mocks/pages/fix-connection/, ADR 0051): why the bike will not connect, found
 * one step at a time, for a tablet on the bike and a laptop beside it.
 */
@Component({
  selector: 'wz-fix-connection-page',
  imports: [
    Button,
    FixActions,
    FixCards,
    FixFound,
    FixPanel,
    FixStep,
    FixSteps,
    FixWait,
    FullscreenButton,
    Lockup,
  ],
  templateUrl: './fix-connection-page.html',
  styleUrl: './fix-connection-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FixConnectionStore, BikeRest],
})
export default class FixConnectionPage {
  protected readonly store = inject(FixConnectionStore);
  protected readonly lights = LIGHTS;
  protected readonly power = POWER;
  protected readonly holders = HOLDERS;
  protected readonly restart = RESTART;
  protected readonly restSeconds = REST_SECONDS;

  protected readonly view = computed(() => this.store.walk().view);
  protected readonly steps = computed(() => stepNames(this.store.walk()));
  protected readonly words = computed(() => stepWords(this.store.walk()));
  protected readonly foot = computed(() => foot(this.store.walk()));
  /** The connected bike's name, and its identifier when it has one. */
  protected readonly bike = computed(() => {
    const bike = this.store.bike();
    return bike === null ? '' : [bike.name, bike.identifier].filter(Boolean).join(' · ');
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Each view opens on its title (L2-188 AC13).
    afterRenderEffect(() => {
      this.view();
      host.querySelector('h1')?.focus();
    });
  }

  protected go(way: FixWay): void {
    if (way.does === 'look') void this.store.look();
    else this.store.next();
  }
}
