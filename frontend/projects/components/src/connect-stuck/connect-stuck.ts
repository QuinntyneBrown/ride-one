import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The status that stands in for the device card on Connect Bike when the bike was not picked or did not answer
 * (design-system block connect-stuck, docs/mocks/pages/connect-bike/not-picked and no-answer; L2-187): what happened,
 * and the ways on, which are its content.
 */
@Component({
  selector: 'wz-connect-stuck',
  templateUrl: './connect-stuck.html',
  styleUrl: './connect-stuck.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnectStuck {
  readonly title = input.required<string>();
  readonly body = input.required<string>();
}
