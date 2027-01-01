import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ViewContainerRef,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HEART_RATE_BAND } from '@telo/api';
import {
  Button,
  ClassBike,
  ClassCountdown,
  ClassRollout,
  ClassCourse,
  ClassHeader,
  ClassHeart,
  ClassInset,
  FinishBanner,
  ClassIntensity,
  ClassLost,
  ClassResist,
  ClassSegment,
  ClassSound,
  ClassStat,
  ClassVideo,
  InlineMessage,
} from '@telo/components';
import { FullscreenButton } from '../fullscreen/fullscreen-button';
import { ClassRideStore } from './class-ride-store';
import { CourseSceneHost } from './course-scene-host';

/**
 * Class Ride at `/ride` (docs/mocks/pages/class-ride/), ridden as the rider chose on The Class (L2-173 AC5). It opens
 * on a countdown over the box, and the ride starts on "Go!" (L2-180): the header with the class and its clock, the box, and the bike panel with the segment
 * card, Power, Cadence and the resistance stepper. With "Class video" the box is the class video. With "Ibiza Sunset
 * Strip" it is the course (L2-087 AC6): its still under "Loading Ibiza Sunset Strip" while the 3D renderer and the
 * course's files are fetched, then the course drawn there, and no video player (L2-174 AC1, L2-175 AC1). There is no
 * loading screen. Every part of the ride is provided here, so leaving the page stops the clock, the ticker and the
 * course's frame loop and releases them.
 */
@Component({
  selector: 'wz-class-ride-page',
  imports: [
    FullscreenButton,
    Button,
    ClassBike,
    ClassCountdown,
    ClassCourse,
    FinishBanner,
    ClassRollout,
    ClassHeader,
    ClassHeart,
    ClassInset,
    ClassIntensity,
    ClassLost,
    ClassResist,
    ClassSegment,
    ClassSound,
    ClassStat,
    ClassVideo,
    CourseSceneHost,
    InlineMessage,
    RouterLink,
  ],
  templateUrl: './class-ride-page.html',
  styleUrl: './class-ride-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:beforeunload)': 'confirmLeaving($event)' },
})
export default class ClassRidePage {
  protected readonly store = inject(ClassRideStore);
  /** The rider's smart band, apart from the ride: nothing in it waits for a heart rate (L2-196 AC10). */
  protected readonly band = inject(HEART_RATE_BAND);
  /** The selected course and loading still. */
  protected readonly course = this.store.course;

  private readonly container = inject(ViewContainerRef);
  private readonly destroyRef = inject(DestroyRef);
  protected async manageMusic(): Promise<void> {
    const { ManageMusic } = await import('./manage-music/manage-music');
    if (this.destroyRef.destroyed || this.container.length) return;
    const editor = this.container.createComponent(ManageMusic);
    editor.instance.closed.subscribe(() => editor.destroy());
  }
  constructor() {
    // Class Ride has the screen: the countdown begins, "3" with the bike already set (L2-180 AC1).
    this.store.beginCountdown();
  }

  /** Closing or reloading the tab mid-ride asks the rider to confirm (L2-133 AC4); the listener goes with the page. */
  protected confirmLeaving(event: BeforeUnloadEvent): void {
    if (this.store.ride()) event.preventDefault();
  }
}
