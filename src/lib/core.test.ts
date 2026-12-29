import test from 'node:test';
import assert from 'node:assert/strict';
import { computeIndoorRoute } from './routing';
import { checkBookingConflict } from './booking';
import { validateBuildingImportJson } from './search';
import { NavigationEdge, NavigationNode, RoomBooking } from '../types/campus';

const sampleNodes: NavigationNode[] = [
  { id: 'f1-ent', buildingId: 'lib', floor: 1, label: 'Main Entrance', kind: 'entrance', x: 10, y: 80 },
  { id: 'f1-stairs', buildingId: 'lib', floor: 1, label: 'East Stairs', kind: 'stairs', x: 80, y: 80 },
  { id: 'f1-elev', buildingId: 'lib', floor: 1, label: 'West Elevator', kind: 'elevator', x: 20, y: 40 },
  { id: 'f2-stairs', buildingId: 'lib', floor: 2, label: 'East Stairs F2', kind: 'stairs', x: 80, y: 80 },
  { id: 'f2-elev', buildingId: 'lib', floor: 2, label: 'West Elevator F2', kind: 'elevator', x: 20, y: 40 },
  { id: 'f2-study', buildingId: 'lib', floor: 2, label: 'Quiet Study Room', kind: 'room', x: 50, y: 20 },
];

const sampleEdges: NavigationEdge[] = [
  { from: 'f1-ent', to: 'f1-stairs', distanceMeters: 20, type: 'corridor', accessible: true },
  { from: 'f1-stairs', to: 'f2-stairs', distanceMeters: 8, type: 'stairs', accessible: false },
  { from: 'f2-stairs', to: 'f2-study', distanceMeters: 12, type: 'corridor', accessible: true },
  { from: 'f1-ent', to: 'f1-elev', distanceMeters: 30, type: 'corridor', accessible: true },
  { from: 'f1-elev', to: 'f2-elev', distanceMeters: 10, type: 'elevator', accessible: true },
  { from: 'f2-elev', to: 'f2-study', distanceMeters: 15, type: 'corridor', accessible: true },
];

test('Dijkstra returns shortest route via stairs when unrestricted', () => {
  const result = computeIndoorRoute(sampleNodes, sampleEdges, 'f1-ent', 'f2-study');
  assert.ok(result);
  assert.equal(result.totalDistanceMeters, 40);
  assert.equal(result.usedElevator, false);
  assert.deepEqual(result.nodeIds, ['f1-ent', 'f1-stairs', 'f2-stairs', 'f2-study']);
});

test('Dijkstra avoids stairs and chooses elevator when accessibleOnly is true', () => {
  const result = computeIndoorRoute(sampleNodes, sampleEdges, 'f1-ent', 'f2-study', { accessibleOnly: true });
  assert.ok(result);
  assert.equal(result.totalDistanceMeters, 55);
  assert.equal(result.usedElevator, true);
  assert.deepEqual(result.nodeIds, ['f1-ent', 'f1-elev', 'f2-elev', 'f2-study']);
});

test('Booking conflict detection blocks overlapping confirmed slots and ignores cancelled slots', () => {
  const bookings: RoomBooking[] = [
    {
      id: 'bk1',
      roomId: 'r-101',
      roomName: 'Study Room 101',
      buildingName: 'Library',
      date: '2026-12-29',
      startHour: 10,
      endHour: 12,
      purpose: 'Exam Prep',
      requestedBy: 'Maya',
      role: 'student',
      status: 'Confirmed',
      createdAt: '2026-12-28',
    },
    {
      id: 'bk2',
      roomId: 'r-101',
      roomName: 'Study Room 101',
      buildingName: 'Library',
      date: '2026-12-29',
      startHour: 14,
      endHour: 16,
      purpose: 'Cancelled Slot',
      requestedBy: 'Liam',
      role: 'student',
      status: 'Cancelled',
      createdAt: '2026-12-28',
    },
  ];

  // Overlaps 10-12
  assert.equal(checkBookingConflict(bookings, { roomId: 'r-101', date: '2026-12-29', startHour: 11, endHour: 13 }).hasConflict, true);
  // Adjacent edge [12, 14) is allowed
  assert.equal(checkBookingConflict(bookings, { roomId: 'r-101', date: '2026-12-29', startHour: 12, endHour: 14 }).hasConflict, false);
  // Cancelled slot [14, 16) is allowed
  assert.equal(checkBookingConflict(bookings, { roomId: 'r-101', date: '2026-12-29', startHour: 14, endHour: 16 }).hasConflict, false);
  // Invalid reversed range
  assert.equal(checkBookingConflict(bookings, { roomId: 'r-101', date: '2026-12-29', startHour: 15, endHour: 14 }).hasConflict, true);
});

test('Bulk building import validator reports invalid rows and accepts valid ones', () => {
  const res = validateBuildingImportJson(
    JSON.stringify([
      { name: 'Robotics Annex', code: 'rbx', category: 'lab' },
      { name: 'Missing Code' },
    ])
  );
  assert.equal(res.validCount, 1);
  assert.equal(res.parsedBuildings[0].code, 'RBX');
  assert.equal(res.errors.length, 1);
});
