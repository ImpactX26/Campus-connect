import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { formatHourRange } from '../lib/booking';

export function BookingsPage() {
  const { state, session, addBooking, updateBookingStatus } = useCampus();
  const bookableRooms = state.rooms.filter((r) => r.bookable);

  const [roomId, setRoomId] = useState(bookableRooms[0]?.id || '');
  const [date, setDate] = useState('2026-12-29');
  const [startHour, setStartHour] = useState(14);
  const [endHour, setEndHour] = useState(16);
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const selectedRoom = bookableRooms.find((r) => r.id === roomId);
  const selectedBuilding = selectedRoom ? state.buildings.find((b) => b.id === selectedRoom.buildingId) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!selectedRoom || !selectedBuilding) return;
    if (!purpose.trim()) {
      setError('Please enter a short purpose for this reservation.');
      return;
    }

    const res = addBooking({
      roomId: selectedRoom.id,
      roomName: selectedRoom.name,
      buildingName: selectedBuilding.shortName,
      date,
      startHour: Number(startHour),
      endHour: Number(endHour),
      purpose: purpose.trim(),
    });

    if (!res.ok) {
      setError(res.error || 'Could not create booking.');
      return;
    }
    setSuccessMsg(`Reserved ${selectedRoom.name} for ${date} (${formatHourRange(Number(startHour), Number(endHour))}).`);
    setPurpose('');
  };

  const hours = Array.from({ length: 12 }, (_, i) => i + 8); // 8..19
  const dayBookings = state.bookings.filter((b) => b.roomId === roomId && b.date === date && b.status !== 'Cancelled' && b.status !== 'Rejected');

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display font-semibold text-2xl tracking-tight text-zinc-950 dark:text-white">
          Room & Space Bookings
        </h2>
        <p className="text-[13.5px] text-zinc-700 dark:text-zinc-300 mt-1">
          Real-time overlap validation prevents double-booking confirmed or pending slots.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Booking Request Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl spatial-slab p-6 space-y-4 h-fit"
        >
          <h3 className="font-display font-semibold text-[15.5px] text-zinc-950 dark:text-white">
            Reserve a space
          </h3>

          <div>
            <label htmlFor="bk-room" className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">
              Room or studio
            </label>
            <select
              id="bk-room"
              value={roomId}
              onChange={(e) => {
                setRoomId(e.target.value);
                setError(null);
              }}
              className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-900 dark:border-white"
            >
              {bookableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} · {r.name} (cap {r.capacity})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bk-date" className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">
              Date
            </label>
            <input
              id="bk-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-900 dark:border-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="bk-start" className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">
                Start hour
              </label>
              <select
                id="bk-start"
                value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] text-zinc-950 dark:text-white"
              >
                {hours.map((h) => (
                  <option key={h} value={h}>{h}:00</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bk-end" className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">
                End hour
              </label>
              <select
                id="bk-end"
                value={endHour}
                onChange={(e) => setEndHour(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] text-zinc-950 dark:text-white"
              >
                {hours.map((h) => (
                  <option key={h + 1} value={h + 1}>{h + 1}:00</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="bk-purpose" className="block text-[12px] text-zinc-700 dark:text-zinc-300 mb-1">
              Purpose
            </label>
            <input
              id="bk-purpose"
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Capstone team review"
              className="w-full h-10 px-3 rounded-lg border border-zinc-300 dark:border-white/[0.1] bg-zinc-100 dark:bg-zinc-900 text-[13px] text-zinc-950 dark:text-white placeholder:text-zinc-600 dark:text-zinc-300 focus:outline-none focus:border-zinc-900 dark:border-white"
            />
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 p-3 rounded-lg bg-zinc-100 border-2 border-zinc-900 text-[12.5px] text-zinc-950 dark:bg-zinc-900 dark:border-white dark:text-white">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-2 p-3 rounded-lg bg-zinc-100 border border-zinc-900/35 text-[12.5px] text-zinc-950 dark:bg-zinc-900 dark:border-white/35 dark:text-white"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </motion.div>
          )}

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            className="w-full h-10 rounded-lg spatial-btn-primary text-[13.5px] font-medium transition-colors"
          >
            {session.role === 'faculty' || session.role === 'admin' ? 'Confirm Booking' : 'Submit Booking Request'}
          </motion.button>
        </form>

        {/* Right: Hourly Slot Grid + Booking History */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl spatial-slab p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-semibold text-[15px] text-zinc-950 dark:text-white">
                  {selectedRoom?.name} · Availability on {date}
                </h3>
                <p className="text-[12px] text-zinc-700 dark:text-zinc-300">
                  {selectedBuilding?.name} · {selectedRoom?.amenities.join(' · ')}
                </p>
              </div>
              <Clock className="w-4 h-4 text-zinc-600 dark:text-zinc-300 shrink-0" />
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {hours.map((h) => {
                const blocked = dayBookings.some((b) => h >= b.startHour && h < b.endHour);
                const selected = h >= startHour && h < endHour;
                return (
                  <button
                    key={h}
                    type="button"
                    disabled={blocked}
                    onClick={() => {
                      setStartHour(h);
                      setEndHour(h + 1);
                      setError(null);
                    }}
                    className={`py-2.5 px-2 rounded-lg text-[12px] font-mono tabular-nums border transition-colors ${
                      blocked
                        ? 'border-zinc-400 bg-zinc-200 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 cursor-not-allowed'
                        : selected
                          ? 'border-zinc-900 dark:border-white spatial-btn-primary'
                          : 'border-zinc-300 dark:border-white/[0.08] text-zinc-900 dark:text-zinc-100 hover:border-zinc-900 dark:border-white'
                    }`}
                  >
                    <div>{h}:00</div>
                    <div className="text-[10px] font-sans opacity-80">{blocked ? 'Booked' : 'Open'}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl spatial-slab overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-300 dark:border-white/[0.07]">
              <h3 className="font-display font-semibold text-[15px] text-zinc-950 dark:text-white">
                Reservation Ledger
              </h3>
            </div>
            <div className="divide-y divide-zinc-300 dark:divide-white/[0.06]">
              {state.bookings.map((bk) => (
                <div key={bk.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[14px] font-medium text-zinc-950 dark:text-white">
                      {bk.roomName} · {bk.purpose}
                    </div>
                    <div className="text-[12px] text-zinc-700 dark:text-zinc-300 mt-0.5 tabular-nums">
                      {bk.buildingName} · {bk.date} · {formatHourRange(bk.startHour, bk.endHour)} · {bk.requestedBy}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[12px] font-medium text-zinc-800 dark:text-zinc-200">{bk.status}</span>
                    {bk.status === 'Pending' && (session.role === 'faculty' || session.role === 'admin') && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(bk.id, 'Confirmed')}
                        className="px-2.5 py-1 rounded-md spatial-btn-primary text-[11.5px] font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200"
                      >
                        Approve
                      </button>
                    )}
                    {(bk.status === 'Pending' || bk.status === 'Confirmed') && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(bk.id, 'Cancelled')}
                        className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-white/[0.1] text-[11.5px] font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/[0.06]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
