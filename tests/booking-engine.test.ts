import { describe, it, expect } from "vitest";
import { generateAvailableSlots, assertSlotIsBookable } from "../src/lib/booking-engine";

const hours = { openTime: "09:00", closeTime: "18:00" };

describe("generateAvailableSlots", () => {
  it("generates slots across the full business day with no existing appointments", () => {
    const date = new Date("2026-07-01T00:00:00");
    const slots = generateAvailableSlots({
      date,
      hours,
      durationMin: 20,
      existingAppointments: [],
      now: new Date("2026-06-01T00:00:00"), // before the target date, so nothing is "past"
    });
    // 9am-6pm in 20-minute increments = 27 slots
    expect(slots.length).toBe(27);
  });

  it("excludes slots that overlap an existing appointment", () => {
    const date = new Date("2026-07-01T00:00:00");
    const blockedStart = new Date("2026-07-01T10:00:00");
    const blockedEnd = new Date("2026-07-01T10:20:00");

    const slots = generateAvailableSlots({
      date,
      hours,
      durationMin: 20,
      existingAppointments: [{ startTime: blockedStart, endTime: blockedEnd, barberId: null }],
      now: new Date("2026-06-01T00:00:00"),
    });

    const hasBlockedSlot = slots.some((s) => s.getTime() === blockedStart.getTime());
    expect(hasBlockedSlot).toBe(false);
  });

  it("excludes past time slots", () => {
    const date = new Date("2026-07-01T00:00:00");
    const now = new Date("2026-07-01T12:00:00"); // noon on the target day

    const slots = generateAvailableSlots({ date, hours, durationMin: 20, existingAppointments: [], now });
    const allAfterNoon = slots.every((s) => s.getTime() >= now.getTime());
    expect(allAfterNoon).toBe(true);
  });

  it("only considers conflicts for the same barber when a barberId is specified", () => {
    const date = new Date("2026-07-01T00:00:00");
    const otherBarberAppt = {
      startTime: new Date("2026-07-01T10:00:00"),
      endTime: new Date("2026-07-01T10:20:00"),
      barberId: "barber-A",
    };

    const slots = generateAvailableSlots({
      date,
      hours,
      durationMin: 20,
      existingAppointments: [otherBarberAppt],
      barberId: "barber-B",
      now: new Date("2026-06-01T00:00:00"),
    });

    const tenAmStillAvailable = slots.some((s) => s.getTime() === new Date("2026-07-01T10:00:00").getTime());
    expect(tenAmStillAvailable).toBe(true);
  });
});

describe("assertSlotIsBookable", () => {
  it("throws when booking in the past", () => {
    expect(() =>
      assertSlotIsBookable({
        startTime: new Date("2020-01-01T10:00:00"),
        durationMin: 20,
        hours,
        existingAppointments: [],
        now: new Date("2026-01-01T00:00:00"),
      })
    ).toThrow(/past/i);
  });

  it("throws when booking outside business hours", () => {
    expect(() =>
      assertSlotIsBookable({
        startTime: new Date("2026-07-01T19:00:00"), // after 6pm close
        durationMin: 20,
        hours,
        existingAppointments: [],
        now: new Date("2026-06-01T00:00:00"),
      })
    ).toThrow(/business hours/i);
  });

  it("throws when the slot conflicts with an existing appointment", () => {
    const conflicting = {
      startTime: new Date("2026-07-01T10:00:00"),
      endTime: new Date("2026-07-01T10:20:00"),
      barberId: null,
    };
    expect(() =>
      assertSlotIsBookable({
        startTime: new Date("2026-07-01T10:00:00"),
        durationMin: 20,
        hours,
        existingAppointments: [conflicting],
        now: new Date("2026-06-01T00:00:00"),
      })
    ).toThrow(/just booked/i);
  });

  it("succeeds for a valid, open slot", () => {
    const result = assertSlotIsBookable({
      startTime: new Date("2026-07-01T10:00:00"),
      durationMin: 20,
      hours,
      existingAppointments: [],
      now: new Date("2026-06-01T00:00:00"),
    });
    expect(result.endTime.getTime()).toBe(new Date("2026-07-01T10:20:00").getTime());
  });
});
