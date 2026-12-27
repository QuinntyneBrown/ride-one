import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Where a step stands: the one showing, one done, one not tried, or one still to come. */
export type FixStepMark = 'current' | 'done' | 'not-tried' | 'to-come';

export interface FixStepName {
  readonly name: string;
  readonly mark: FixStepMark;
}

/**
 * The four steps of Fix Connection (design-system block fix-steps, L2-188 AC7, AC11): four bars and "Step 2 of 4" on a
 * phone, a row across a portrait tablet, a column beside the step from lg. A step says where it stands by its mark
 * and its words, never by colour alone.
 */
@Component({
  selector: 'wz-fix-steps',
  templateUrl: './fix-steps.html',
  styleUrl: './fix-steps.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FixSteps {
  readonly steps = input.required<readonly FixStepName[]>();
  /** The number of the step showing, or 0 when none is: the bike is connected, or every step is behind. */
  protected readonly current = computed(
    () => this.steps().findIndex((step) => step.mark === 'current') + 1,
  );
}
