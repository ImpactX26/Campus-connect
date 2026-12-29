import { CampusState, NavRoute } from '../types/campus';

export interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'Buildings' | 'Rooms' | 'Services' | 'Library' | 'Events' | 'Announcements' | 'Marketplace';
  route: NavRoute;
  buildingId?: string;
  score: number;
}

/**
 * Pure universal search across all configured campus records.
 */
export function searchCampus(state: CampusState, rawQuery: string, limit = 16): SearchResultItem[] {
  const q = rawQuery.trim().toLowerCase();
  const items: SearchResultItem[] = [];

  const scoreText = (title: string, extra: string): number => {
    if (!q) return 1;
    const t = title.toLowerCase();
    const e = extra.toLowerCase();
    if (t === q) return 100;
    if (t.startsWith(q)) return 80;
    if (t.includes(q)) return 60;
    if (e.includes(q)) return 35;
    return 0;
  };

  for (const b of state.buildings) {
    const s = scoreText(b.name, `${b.code} ${b.description} ${b.departments.join(' ')} ${b.facilities.join(' ')}`);
    if (s > 0) {
      items.push({
        id: `b-${b.id}`,
        title: b.name,
        subtitle: `${b.code} · ${b.floors.length} floors · ${b.hours}`,
        category: 'Buildings',
        route: 'explorer',
        buildingId: b.id,
        score: s + 8,
      });
    }
  }

  for (const r of state.rooms) {
    const bName = state.buildings.find((b) => b.id === r.buildingId)?.shortName || '';
    const s = scoreText(`${r.code} ${r.name}`, `${r.type} ${bName} ${r.amenities.join(' ')}`);
    if (s > 0) {
      items.push({
        id: `r-${r.id}`,
        title: `${r.code} · ${r.name}`,
        subtitle: `${bName} · Floor ${r.floor} · ${r.type}`,
        category: 'Rooms',
        route: 'explorer',
        buildingId: r.buildingId,
        score: s + 4,
      });
    }
  }

  for (const srv of state.services) {
    const s = scoreText(srv.name, `${srv.roomCode} ${srv.officer} ${srv.requiredDocuments.join(' ')}`);
    if (s > 0) {
      items.push({
        id: `s-${srv.id}`,
        title: srv.name,
        subtitle: `${srv.roomCode} · ${srv.hours}`,
        category: 'Services',
        route: 'services',
        buildingId: srv.buildingId,
        score: s + 5,
      });
    }
  }

  for (const res of state.resources) {
    const s = scoreText(res.title, `${res.subject} ${res.department} ${res.type} ${res.author}`);
    if (s > 0) {
      items.push({
        id: `lib-${res.id}`,
        title: res.title,
        subtitle: `${res.department} · ${res.semester} · ${res.type}`,
        category: 'Library',
        route: 'library',
        score: s,
      });
    }
  }

  for (const ev of state.events) {
    const s = scoreText(ev.title, `${ev.venue} ${ev.organizer} ${ev.category}`);
    if (s > 0) {
      items.push({
        id: `ev-${ev.id}`,
        title: ev.title,
        subtitle: `${ev.date} · ${ev.venue}`,
        category: 'Events',
        route: 'events',
        score: s + 2,
      });
    }
  }

  for (const an of state.announcements) {
    const s = scoreText(an.title, `${an.body} ${an.category} ${an.author}`);
    if (s > 0) {
      items.push({
        id: `an-${an.id}`,
        title: an.title,
        subtitle: `${an.category} · ${an.date}`,
        category: 'Announcements',
        route: 'announcements',
        score: s - 2,
      });
    }
  }

  for (const m of state.marketplace) {
    if (m.sold) continue;
    const s = scoreText(m.title, `${m.department} ${m.category} ${m.description}`);
    if (s > 0) {
      items.push({
        id: `m-${m.id}`,
        title: m.title,
        subtitle: `$${m.price} · ${m.department} · ${m.condition}`,
        category: 'Marketplace',
        route: 'marketplace',
        score: s - 3,
      });
    }
  }

  return items.sort((a, b) => b.score - a.score).slice(0, limit);
}

/**
 * Validates imported building JSON rows before admin commits them.
 */
export interface ImportValidationResult {
  validCount: number;
  errors: string[];
  parsedBuildings: Array<{ name: string; code: string; category: string; hours: string }>;
}

export function validateBuildingImportJson(raw: string): ImportValidationResult {
  const errors: string[] = [];
  const parsedBuildings: Array<{ name: string; code: string; category: string; hours: string }> = [];

  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) {
      return { validCount: 0, errors: ['Root JSON must be an array of building objects.'], parsedBuildings: [] };
    }
    data.forEach((row, idx) => {
      if (!row || typeof row !== 'object') {
        errors.push(`Row ${idx + 1}: must be an object.`);
        return;
      }
      if (!row.name || typeof row.name !== 'string') {
        errors.push(`Row ${idx + 1}: missing required "name" string.`);
        return;
      }
      if (!row.code || typeof row.code !== 'string') {
        errors.push(`Row ${idx + 1}: missing required "code" string.`);
        return;
      }
      parsedBuildings.push({
        name: row.name.trim(),
        code: row.code.trim().toUpperCase(),
        category: typeof row.category === 'string' ? row.category : 'academic',
        hours: typeof row.hours === 'string' ? row.hours : '08:00 – 18:00',
      });
    });
  } catch (e) {
    errors.push(`Invalid JSON syntax: ${e instanceof Error ? e.message : 'parse error'}`);
  }

  return { validCount: parsedBuildings.length, errors, parsedBuildings };
}
