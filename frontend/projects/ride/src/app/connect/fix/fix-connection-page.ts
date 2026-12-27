import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  DOCUMENT,
  afterRenderEffect,
  computed,
  inject,
} from '@angular/core';
import {
  Button,
  FixActions,
  FixCards,
  FixEnd,
  FixFound,
  FixKnown,
  FixPanel,
  FixReport,
  FixStep,
  FixSteps,
  FixWait,
  Lockup,
} from '@telo/components';
import { FullscreenButton } from '../../fullscreen/fullscreen-button';
import { BikeRest, REST_SECONDS } from './bike-rest';
import { FixConnectionStore } from './fix-connection-store';
import { known, report, reportText } from './fix-report';
import { notTried } from './fix-walk';
import {
  DEVICE,
  HOLDERS,
  LIGHTS,
  POWER,
  RESTART,
  STEP_NAMES,
  advice,
  foot,
  stepNames,
  stepWords,
} from './fix-words';
import { ReportCopy } from './report-copy';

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
    FixEnd,
    FixFound,
    FixKnown,
    FixPanel,
    FixReport,
    FixStep,
    FixSteps,
    FixWait,
    FullscreenButton,
    Lockup,
  ],
  templateUrl: './fix-connection-page.html',
  styleUrl: './fix-connection-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FixConnectionStore, BikeRest, ReportCopy],
})
export default class FixConnectionPage {
  protected readonly store = inject(FixConnectionStore);
  protected readonly lights = LIGHTS;
  protected readonly power = POWER;
  protected readonly holders = HOLDERS;
  protected readonly restart = RESTART;
  protected readonly device = DEVICE;
  protected readonly copy = inject(ReportCopy);
  private readonly userAgent = inject(DOCUMENT).defaultView?.navigator.userAgent ?? '';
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

  /** What the app knows of this device, beside what it asks the rider to check. */
  protected readonly known = computed(() => known(this.store.facts(), Date.now()));
  /** The steps still open, which an end offers first; not when the bike has no power (L2-192 AC3, AC4). */
  protected readonly open = computed(() =>
    this.view() === 'still-missing'
      ? notTried(this.store.walk()).map((step) => ({ step, name: STEP_NAMES[step - 1] }))
      : [],
  );
  protected readonly advice = computed(() => advice(this.view()));
  protected readonly report = computed(() =>
    report(this.store.walk(), this.store.facts(), this.userAgent),
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Each view opens on its title (L2-188 AC13).
    afterRenderEffect(() => {
      this.view();
      host.querySelector('h1')?.focus();
    });
  }

  protected copyReport(): void {
    void this.copy.copy(reportText(this.report()));
  }
}
