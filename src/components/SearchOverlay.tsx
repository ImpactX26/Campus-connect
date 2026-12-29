import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { useCampus } from '../contexts/CampusContext';
import { searchCampus } from '../lib/search';

const CATEGORIES = ['All', 'Buildings', 'Rooms', 'Services', 'Library', 'Events', 'Announcements', 'Marketplace'] as const;

export function SearchOverlay() {
  const { state, searchOpen, setSearchOpen, setActiveRoute } = useCampus();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setCategory('All');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const results = useMemo(() => {
    const all = searchCampus(state, query, 24);
    if (category === 'All') return all.slice(0, 12);
    return all.filter((item) => item.category === category).slice(0, 12);
  }, [state, query, category]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, category]);

  const openResult = (idx: number) => {
    const item = results[idx];
    if (!item) return;
    setActiveRoute(item.route, item.buildingId ?? null);
    setSearchOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, results.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + Math.max(1, results.length)) % Math.max(1, results.length));
    } else if (e.key === 'Enter' && results.length > 0) {
      e.preventDefault();
      openResult(selectedIndex);
    }
  };

  return (
    <AnimatePresence>
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Universal campus search"
            initial={{ opacity: 0, y: -26, scale: 0.42 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.56 }}
            transition={{ type: 'spring', stiffness: 380, damping: 20, mass: 0.68 }}
            style={{ transformOrigin: '50% 0%' }}
            className="relative w-full max-w-2xl rounded-[32px] spatial-slab bubble-feature-shell overflow-hidden"
          >
            {/* Input Row */}
            <div className="flex items-center gap-3 px-4 h-14 border-b border-zinc-300 dark:border-white/[0.08]">
              <Search className="w-[18px] h-[18px] text-zinc-600 dark:text-zinc-300 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search buildings, rooms, services, papers, events…"
                className="flex-1 bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-600 dark:placeholder:text-zinc-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-slate-700 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category Filter Bar */}
            <div className="flex items-center gap-1 px-4 py-2.5 border-b border-zinc-300 dark:border-white/[0.06] overflow-x-auto">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium whitespace-nowrap transition-colors ${
                    category === cat
                      ? 'spatial-btn-primary'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Results List */}
            <div className="max-h-[380px] overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="py-12 text-center text-[13.5px] text-zinc-700 dark:text-zinc-300">
                  No campus records match &ldquo;{query}&rdquo;.
                </div>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => openResult(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-4 transition-colors ${
                      idx === selectedIndex
                        ? 'bg-zinc-200 dark:bg-white/[0.06]'
                        : 'hover:bg-zinc-100 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-zinc-950 dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[12px] text-zinc-700 dark:text-zinc-300 truncate mt-0.5">
                        {item.category} · {item.subtitle}
                      </div>
                    </div>
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 transition-opacity ${
                        idx === selectedIndex ? 'text-zinc-950 dark:text-white opacity-100' : 'opacity-0'
                      }`}
                    />
                  </button>
                ))
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2.5 border-t border-zinc-300 dark:border-white/[0.06] flex items-center justify-between text-[11.5px] text-zinc-700 dark:text-zinc-300">
              <span>Arrow keys to navigate · Enter to open</span>
              <span>Esc to close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
