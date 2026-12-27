import { TestBed } from '@angular/core/testing';
import { ANNOUNCER, MONOTONIC_TIME } from '@telo/api';
import { BikeRest } from './bike-rest';

// Traces to: L2-190 AC2 to AC4
// The minute without power, timed from the clock and not from the timer's wake-ups.
describe('BikeRest', () => {
  let announce: ReturnType<typeof vi.fn>;
  let rest: BikeRest;
  let over: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    vi.useFakeTimers();
    announce = vi.fn();
    over = vi.fn<() => void>();
    TestBed.configureTestingModule({
      providers: [
        BikeRest,
        { provide: MONOTONIC_TIME, useValue: { now: () => Date.now() } },
        { provide: ANNOUNCER, useValue: { announce } },
      ],
    });
    rest = TestBed.inject(BikeRest);
  });
  afterEach(() => vi.useRealTimers());

  it('counts whole seconds down and ends once', () => {
    rest.start(over);
    expect(rest.left()).toBe(60);
    vi.advanceTimersByTime(1000);
    expect(rest.left()).toBe(59);
    vi.advanceTimersByTime(58_999);
    expect(rest.left()).toBe(1);
    expect(over).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(rest.left()).toBeNull();
    expect(over).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('is told at 30 and at 10 seconds, and at no other', () => {
    rest.start(over);
    vi.advanceTimersByTime(60_000);
    expect(announce.mock.calls).toEqual([['30 seconds left'], ['10 seconds left']]);
  });

  it('a hidden tab whose timer was held reads the right seconds when it shows, and tells once', () => {
    rest.start(over);
    vi.setSystemTime(Date.now() + 52_500);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rest.left()).toBe(8);
    expect(announce.mock.calls).toEqual([['8 seconds left']]);
  });

  it('stopped, it holds no timer and never ends', () => {
    rest.start(over);
    rest.stop();
    expect(rest.left()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(60_000);
    expect(over).not.toHaveBeenCalled();
  });
});
