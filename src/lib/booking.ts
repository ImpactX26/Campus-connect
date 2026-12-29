import { RoomBooking } from '../types/campus';

export interface BookingConflictCheck {
  hasConflict: boolean;
  conflictingBooking?: RoomBooking;
}

/**
 * Checks whether a candidate booking overlaps any active (Confirmed or Pending)
 * booking for the same room on the same date.
 */
export function checkBookingConflict(
  existingBookings: RoomBooking[],
  candidate: {
    roomId: string;
    date: string;
    startHour: number;
    endHour: number;
    excludeId?: string;
  }
): BookingConflictCheck {
  if (candidate.endHour <= candidate.startHour) {
    return { hasConflict: true };
  }

  const conflict = existingBookings.find((b) => {
    if (candidate.excludeId && b.id === candidate.excludeId) return false;
    if (b.status === 'Cancelled' || b.status === 'Rejected') return false;
    if (b.roomId !== candidate.roomId || b.date !== candidate.date) return false;
    // Standard half-open interval overlap [start, end)
    return candidate.startHour < b.endHour && candidate.endHour > b.startHour;
  });

  return {
    hasConflict: Boolean(conflict),
    conflictingBooking: conflict,
  };
}

export function formatHourRange(startHour: number, endHour: number): string {
  const fmt = (h: number) => {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const display = h % 12 === 0 ? 12 : h % 12;
    return `${display}:00 ${suffix}`;
  };
  return `${fmt(startHour)} – ${fmt(endHour)}`;
}
