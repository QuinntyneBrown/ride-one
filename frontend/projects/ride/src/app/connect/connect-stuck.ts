import type { ConnectView } from './connect-bike-store';

/**
 * What Connect Bike says when a picked bike did not connect (L2-187 AC3): 15 seconds only when they passed. `null` in
 * every other view.
 */
export function connectStuck(view: ConnectView): { title: string; body: string } | null {
  if (view.kind !== 'no-answer') return null;
  const heard = view.silent
    ? `We reached your ${view.bike.name}, but heard nothing from it for 15 seconds.`
    : `We could not connect to your ${view.bike.name}.`;
  return {
    title: "The bike didn't answer",
    body: `${heard} We have let go of it, so you can try again.`,
  };
}
