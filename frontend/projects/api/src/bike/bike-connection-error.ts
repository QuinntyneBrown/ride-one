/** Why the bike could not be chosen or reached; a screen branches on `code`, the rider reads plain words. */
export type BikeConnectionErrorCode =
  'blocked' | 'failed' | 'read-only' | 'no-answer' | 'not-a-bike';

/** A refusal from `BikeConnection` (L2-012 AC4): `blocked` when a policy keeps the chooser shut, `read-only`
 * when the bike does not give control of its resistance (L2-014 AC3), `no-answer` when a chosen bike stayed silent
 * for 15 seconds (L2-187 AC3), `not-a-bike` when a chosen device offers neither service (L2-191 AC4). */
export class BikeConnectionError extends Error {
  constructor(
    readonly code: BikeConnectionErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'BikeConnectionError';
  }
}
