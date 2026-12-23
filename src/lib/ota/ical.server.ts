// Two-Way iCal (RFC 5545) Calendar Synchronization Engine
// Generates standard .ics calendar feeds for Airbnb/VRBO and ingests external iCal feeds.

export interface ICalEvent {
  uid: string;
  summary: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  description?: string;
}

/**
 * Generates an RFC 5545 standard iCalendar (.ics) string from hotel room bookings.
 */
export function generateICalFeed(propertyName: string, roomName: string, events: ICalEvent[]): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AI Hotel OS//Distribution Engine//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${propertyName} - ${roomName}`,
    "X-WR-TIMEZONE:UTC",
  ];

  for (const ev of events) {
    const dtStart = ev.startDate.replace(/-/g, "");
    const dtEnd = ev.endDate.replace(/-/g, "");
    const dtStamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${ev.summary || "Reserved / Blocked"}`,
      ev.description ? `DESCRIPTION:${ev.description}` : "DESCRIPTION:AI Hotel OS Reservation Block",
      "STATUS:CONFIRMED",
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/**
 * Parses an external RFC 5545 iCalendar (.ics) text stream and extracts booked date ranges.
 */
export function parseICalFeed(icsContent: string): ICalEvent[] {
  const events: ICalEvent[] = [];
  const lines = icsContent.split(/\r?\n/);

  let inEvent = false;
  let currentEvent: Partial<ICalEvent> = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "BEGIN:VEVENT") {
      inEvent = true;
      currentEvent = {};
      continue;
    }

    if (trimmed === "END:VEVENT") {
      if (currentEvent.startDate && currentEvent.endDate) {
        events.push({
          uid: currentEvent.uid || `ical-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          summary: currentEvent.summary || "External Reservation",
          startDate: currentEvent.startDate,
          endDate: currentEvent.endDate,
          description: currentEvent.description,
        });
      }
      inEvent = false;
      continue;
    }

    if (!inEvent) continue;

    if (trimmed.startsWith("UID:")) {
      currentEvent.uid = trimmed.slice(4).trim();
    } else if (trimmed.startsWith("DTSTART")) {
      const parts = trimmed.split(":");
      if (parts[1]) {
        const raw = parts[1].trim().slice(0, 8);
        if (raw.length === 8) {
          currentEvent.startDate = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
        }
      }
    } else if (trimmed.startsWith("DTEND")) {
      const parts = trimmed.split(":");
      if (parts[1]) {
        const raw = parts[1].trim().slice(0, 8);
        if (raw.length === 8) {
          currentEvent.endDate = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
        }
      }
    } else if (trimmed.startsWith("SUMMARY:")) {
      currentEvent.summary = trimmed.slice(8).trim();
    } else if (trimmed.startsWith("DESCRIPTION:")) {
      currentEvent.description = trimmed.slice(12).trim();
    }
  }

  return events;
}
