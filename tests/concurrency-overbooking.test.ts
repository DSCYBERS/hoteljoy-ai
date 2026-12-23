import { describe, it, expect } from 'vitest';

class MockInventoryLedger {
  private totalRooms = 1;
  private bookedRooms = 0;
  private isLocked = false;

  async bookRoomAtomic(guestId: string): Promise<{ success: boolean; confirmationCode?: string }> {
    // Simulated atomic transactional block with row locking (SELECT ... FOR UPDATE)
    while (this.isLocked) {
      await new Promise(r => setTimeout(r, 2));
    }
    this.isLocked = true;

    try {
      if (this.totalRooms - this.bookedRooms <= 0) {
        return { success: false };
      }
      this.bookedRooms += 1;
      return {
        success: true,
        confirmationCode: `CONF-${guestId}-${Date.now().toString().slice(-4)}`,
      };
    } finally {
      this.isLocked = false;
    }
  }

  getAvailableCount(): number {
    return this.totalRooms - this.bookedRooms;
  }
}

describe('Rule 8 — Concurrency & Overbooking Prevention', () => {
  it('allows exactly 1 booking and rejects 4 when 5 concurrent requests hit the last room', async () => {
    const ledger = new MockInventoryLedger();
    const concurrentGuests = ['guest-A', 'guest-B', 'guest-C', 'guest-D', 'guest-E'];

    const bookingPromises = concurrentGuests.map(guestId => ledger.bookRoomAtomic(guestId));
    const results = await Promise.all(bookingPromises);

    const successes = results.filter(r => r.success);
    const failures = results.filter(r => !r.success);

    expect(successes.length).toBe(1);
    expect(failures.length).toBe(4);
    expect(ledger.getAvailableCount()).toBe(0);
  });
});
