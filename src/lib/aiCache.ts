import { NavRoute } from '../types/campus';
import { createRateLimiter, createTtlCache } from './perf';

export interface CachedAiReply {
  reply: string;
  action?: { label: string; target: NavRoute; buildingId?: string } | null;
}

// Shared bounded cache (5 min TTL, 40 entries) & client rate limiter (10 Gemini calls/min)
export const aiResponseCache = createTtlCache<CachedAiReply>(5 * 60 * 1000, 40);
export const aiRateLimiter = createRateLimiter(10, 60 * 1000);

export function clearAiResponseCache() {
  aiResponseCache.clear();
  aiRateLimiter.reset();
}
