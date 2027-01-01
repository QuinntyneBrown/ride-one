import { FitProProtocol } from './fitpro-protocol';

/** The longest frame believed; a longer length is noise, and nothing more than this is ever held. */
const LONGEST = 512;

/** Joins a band's notifications into whole frames by their length field. Bytes that cannot be a frame are dropped. */
export class FitProAssembler {
  private held: number[] = [];

  push(data: Uint8Array): Uint8Array[] {
    const frames: Uint8Array[] = [];
    // A whole frame that arrives inside an unfinished one means the rest of the first was lost.
    if (this.held.length > 0 && data[0] === FitProProtocol.header && total(data) === data.length)
      this.held = [];
    this.held.push(...data);
    while (this.held.length > 0) {
      const length = total(this.held);
      if (this.held[0] !== FitProProtocol.header || (length !== null && length > LONGEST)) {
        this.held = [];
        break;
      }
      if (length === null || this.held.length < length) break;
      frames.push(Uint8Array.from(this.held.splice(0, length)));
    }
    return frames;
  }
}

/** The whole length of the frame that begins `bytes`, or `null` before its length field has come. */
function total(bytes: ArrayLike<number>): number | null {
  return bytes.length < 3 ? null : ((bytes[1] << 8) | bytes[2]) + 3;
}
