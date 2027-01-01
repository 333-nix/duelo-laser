/**
 * Estimates the offset between the host's clock and ours from ping/pong pairs
 * (NTP-style). The sample with the shortest round trip wins; the best round trip
 * ages slowly so drift gets corrected.
 */
export class ClockSync {
  offset = 0;
  bestRtt = Infinity;
  private samples = 0;
  /** enough good samples: from here on an occasional one is enough to follow drift */
  get settled(): boolean { return this.samples >= 8; }
  get synced(): boolean { return Number.isFinite(this.bestRtt); }

  /** sent: our time when the ping left; hostAt: host time when it answered; received: our time now. */
  sample(sent: number, hostAt: number, received: number): void {
    const rtt = received - sent;
    if (!(rtt > 0 && rtt < 3000)) return;
    this.samples++;
    this.bestRtt *= 1.01;
    if (rtt <= this.bestRtt) { this.bestRtt = rtt; this.offset = hostAt + rtt / 2 - received; }
  }
  /** Host time → our time. */
  toLocal(hostT: number): number { return hostT - this.offset; }
}
