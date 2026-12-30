import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  untracked,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { CourseCard } from '@telo/api';
import { Button } from '../button/button';
import { formatClock } from '../metric/format-clock';

@Component({
  selector: 'wz-courses',
  host: {
    '[style.--courses-height.px]': 'total()',
    '[style.--courses-start.px]': 'first()*row',
    '[style.--courses-columns]': 'columns()',
  },
  imports: [Button],
  templateUrl: './courses.html',
  styleUrl: './courses.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Courses {
  readonly active = input(true);
  readonly courses = input.required<readonly CourseCard[]>();
  readonly recent = input.required<readonly string[]>();
  readonly selected = output<string>();
  protected readonly clock = formatClock;
  protected readonly search = signal('');
  protected readonly rating = signal('');
  protected readonly duration = signal('');
  protected readonly climb = signal('');
  protected readonly sort = signal('recent');
  protected readonly ratings = computed(() => [...new Set(this.courses().map((c) => c.rating))]);
  protected readonly matches = computed(() => {
    const term = this.search().trim().toLocaleLowerCase();
    const recent = this.recent();
    const rank = (id: string) => (recent.includes(id) ? recent.indexOf(id) : recent.length);
    const list = this.courses().filter(
      (c) =>
        [c.name, c.routeName, c.place].join(' ').toLocaleLowerCase().includes(term) &&
        (!this.rating() || c.rating === this.rating()) &&
        (!this.duration() ||
          this.duration() ===
            (c.duration <= 1200 ? 'short' : c.duration <= 1800 ? 'medium' : 'long')) &&
        (!this.climb() ||
          this.climb() === (c.climbingM < 200 ? 'low' : c.climbingM < 500 ? 'medium' : 'high')),
    );
    const order = this.sort();
    return list.sort((a, b) => {
      switch (order) {
        case 'duration':
          return a.duration - b.duration;
        case 'distance':
          return a.distanceKm - b.distanceKm;
        case 'climbing':
          return a.climbingM - b.climbingM;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return rank(a.world) - rank(b.world);
      }
    });
  });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroy = inject(DestroyRef);
  protected readonly columns = signal(1);
  private readonly height = signal(600);
  protected readonly top = signal(0);
  protected readonly row = 264;
  protected readonly first = computed(() => Math.max(0, Math.floor(this.top() / this.row) - 2));
  protected readonly total = computed(
    () => Math.ceil(this.matches().length / this.columns()) * this.row,
  );
  protected readonly visible = computed(() =>
    this.matches().slice(
      this.first() * this.columns(),
      (Math.ceil((this.top() + this.height()) / this.row) + 2) * this.columns(),
    ),
  );
  private frame = 0;

  constructor() {
    this.destroy.onDestroy(() => cancelAnimationFrame(this.frame));
    afterRenderEffect((cleanup) => {
      if (!this.active()) return;
      const viewport = this.viewport();
      viewport.scrollTop = untracked(this.top);
      const resize = new ResizeObserver(() => {
        if (!viewport.clientWidth) return;
        this.columns.set(Math.max(1, Math.floor((viewport.clientWidth + 8) / 286)));
        this.height.set(viewport.clientHeight);
        this.top.set(viewport.scrollTop);
      });
      resize.observe(viewport);
      cleanup(() => {
        resize.disconnect();
        cancelAnimationFrame(this.frame);
      });
    });
  }
  private viewport() {
    return this.host.nativeElement.querySelector<HTMLElement>('.courses__viewport')!;
  }
  protected reset() {
    this.viewport().scrollTop = 0;
    this.top.set(0);
  }
  protected clear() {
    this.search.set('');
    this.rating.set('');
    this.duration.set('');
    this.climb.set('');
    this.reset();
  }
  protected navigate(event: KeyboardEvent, index: number) {
    const delta: Record<string, number> = {
      ArrowUp: -this.columns(),
      ArrowDown: this.columns(),
      ArrowLeft: -1,
      ArrowRight: 1,
      Home: -index,
      End: this.matches().length - index - 1,
    };
    if (!Object.hasOwn(delta, event.key)) return;
    const next = Math.max(0, Math.min(this.matches().length - 1, index + delta[event.key]));
    event.preventDefault();
    const viewport = this.viewport();
    const y = Math.floor(next / this.columns()) * this.row;
    if (y < viewport.scrollTop || y + this.row > viewport.scrollTop + viewport.clientHeight)
      viewport.scrollTop = y;
    this.top.set(viewport.scrollTop);
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() =>
      viewport.querySelector<HTMLElement>('[data-index="' + next + '"]')?.focus(),
    );
  }
}
