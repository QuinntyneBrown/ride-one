// Unit test
// Traces to L2-195 AC1. Exercise the gallery as if all planned releases were present.
import { TestBed } from '@angular/core/testing';
import { Courses } from './courses';

describe('Courses', () => {
  it('browses distant courses without mounting the entire list and searches beyond the viewport', () => {
    const fixture = TestBed.createComponent(Courses);
    const cards = Array.from({ length: 193 }, (_, i) => ({
      world: 'world-' + i,
      thumbnail: 'still.jpg',
      name: 'Course ' + i,
      place: 'Place ' + i,
      routeName: 'Road',
      distanceKm: i,
      climbingM: i,
      duration: 1200,
      rating: 'Easy',
      still: { url: 'still.jpg', alt: '' },
    }));
    fixture.componentRef.setInput('courses', cards);
    fixture.componentRef.setInput('recent', ['world-45']);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const buttons = () =>
      Array.from(host.querySelectorAll('.courses__card'), (b) => b.getAttribute('aria-label'));
    expect(buttons()[0]).toBe('Course 45');
    expect(buttons().length).toBeLessThan(193);
    const viewport = host.querySelector<HTMLElement>('.courses__viewport')!;
    viewport.scrollTop = 190 * 264;
    viewport.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(buttons()).toContain('Course 192');
    expect(buttons()).not.toContain('Course 45');
    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();
    expect(host.querySelector('main')).toBeNull();
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();
    expect(host.querySelector<HTMLElement>('.courses__viewport')!.scrollTop).toBe(190 * 264);
    expect(buttons()).toContain('Course 192');
    const field = host.querySelector('input')!;
    field.value = 'Place 87';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(buttons()).toEqual(['Course 87']);
    expect(host.querySelector<HTMLElement>('.courses__viewport')!.scrollTop).toBe(0);
    fixture.destroy();
  });
});
