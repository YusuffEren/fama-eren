import { BOOK_PALETTE } from '../data/booksCatalog.js';

const STORAGE_KEY = 'kutuphanem_3d_state_v1';

const DEFAULT_STATE = {
  initialized: false,
  year: 2026,
  ownerName: 'Benim Kütüphanem',
  goalCount: 24,
  mood: 'candlelight', // 'candlelight' | 'morning' | 'rain'
  soundEnabled: false,
  // Sparse map keyed by slotIndex (0 .. goalCount - 1)
  goalSlots: {}
};

class LibraryStore {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        goalSlots: parsed.goalSlots || {}
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage quota issues
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify(eventType = 'update', payload = null) {
    this.save();
    for (const fn of this.listeners) {
      fn(this.state, eventType, payload);
    }
  }

  setGoalSetup({ goalCount, ownerName }) {
    const clamped = Math.max(1, Math.min(120, parseInt(goalCount, 10) || 24));
    this.state.goalCount = clamped;
    if (ownerName && ownerName.trim()) {
      this.state.ownerName = ownerName.trim().slice(0, 40);
    }
    this.state.initialized = true;
    this.notify('goalChanged', { goalCount: clamped });
  }

  updateGoalCount(goalCount) {
    const clamped = Math.max(1, Math.min(120, parseInt(goalCount, 10) || 24));
    this.state.goalCount = clamped;
    this.notify('goalChanged', { goalCount: clamped });
  }

  setMood(mood) {
    this.state.mood = mood;
    this.notify('moodChanged', { mood });
  }

  setSoundEnabled(enabled) {
    this.state.soundEnabled = Boolean(enabled);
    this.notify('soundChanged', { enabled: this.state.soundEnabled });
  }

  getNextEmptySlot() {
    for (let i = 0; i < this.state.goalCount; i++) {
      if (!this.state.goalSlots[i]) return i;
    }
    return -1;
  }

  placeBookInSlot(slotIndex, bookData) {
    if (slotIndex < 0 || slotIndex >= this.state.goalCount) return null;
    const palette = BOOK_PALETTE[slotIndex % BOOK_PALETTE.length];
    const pages = Math.max(30, Math.min(2000, parseInt(bookData.pages, 10) || 280));
    const entry = {
      id: `goal-slot-${slotIndex}-${Date.now()}`,
      slotIndex,
      title: (bookData.title || 'İsimsiz Kitap').trim(),
      author: (bookData.author || 'Bilinmeyen Yazar').trim(),
      year: bookData.year || this.state.year,
      pages,
      genreLabel: bookData.genreLabel || 'Hedef Kitabı',
      color: bookData.color || palette.color,
      accent: bookData.accent || palette.accent,
      style: bookData.style || palette.style,
      status: bookData.status || 'reading', // 'read' | 'reading' | 'planned'
      rating: bookData.rating || 0,
      note: (bookData.note || '').trim(),
      summary: bookData.summary || '',
      quote: bookData.quote || '',
      height: 0.275 + ((slotIndex * 37) % 10) * 0.006,
      thickness: Math.min(0.062, Math.max(0.032, 0.028 + (pages / 1400) * 0.032)),
      depth: 0.195 + ((slotIndex * 19) % 5) * 0.006,
      addedAt: new Date().toISOString(),
      isGoalBook: true
    };
    this.state.goalSlots[slotIndex] = entry;
    this.notify('slotUpdated', { slotIndex, book: entry });
    return entry;
  }

  updateGoalBook(slotIndex, patch) {
    const existing = this.state.goalSlots[slotIndex];
    if (!existing) return null;
    this.state.goalSlots[slotIndex] = { ...existing, ...patch };
    this.notify('slotUpdated', { slotIndex, book: this.state.goalSlots[slotIndex] });
    return this.state.goalSlots[slotIndex];
  }

  removeBookFromSlot(slotIndex) {
    if (!this.state.goalSlots[slotIndex]) return;
    delete this.state.goalSlots[slotIndex];
    this.notify('slotUpdated', { slotIndex, book: null });
  }

  getStats() {
    let filled = 0;
    let read = 0;
    let reading = 0;
    for (let i = 0; i < this.state.goalCount; i++) {
      const b = this.state.goalSlots[i];
      if (b) {
        filled++;
        if (b.status === 'read') read++;
        else if (b.status === 'reading') reading++;
      }
    }
    return {
      goalCount: this.state.goalCount,
      filled,
      read,
      reading,
      empty: Math.max(0, this.state.goalCount - filled)
    };
  }
}

export const libraryStore = new LibraryStore();
