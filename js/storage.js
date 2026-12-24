(function (global) {
  'use strict';

  const STORAGE_KEY = 'chronicle_bolometer_progress_v1';

  class StorageManager {
    constructor(backingStore) {
      if (backingStore) {
        this.store = backingStore;
      } else if (typeof localStorage !== 'undefined') {
        this.store = localStorage;
      } else {
        this.store = null;
      }
      this.memoryFallback = null;
    }

    getDefault() {
      return {
        unlockedLevel: 1,
        completedLevels: [],
      };
    }

    load() {
      try {
        const raw = this.store ? this.store.getItem(STORAGE_KEY) : this.memoryFallback;
        if (!raw) return this.getDefault();
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Number.isInteger(parsed.unlockedLevel) && parsed.unlockedLevel >= 1 ? parsed.unlockedLevel : 1,
          completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        };
      } catch (_err) {
        return this.getDefault();
      }
    }

    save(progress) {
      const data = JSON.stringify(progress);
      try {
        if (this.store) this.store.setItem(STORAGE_KEY, data);
        else this.memoryFallback = data;
      } catch (_err) {
        this.memoryFallback = data;
      }
      return progress;
    }

    markCompleted(levelId) {
      const progress = this.load();
      if (!progress.completedLevels.includes(levelId)) {
        progress.completedLevels.push(levelId);
      }
      if (levelId >= progress.unlockedLevel && levelId < 2) {
        progress.unlockedLevel = levelId + 1;
      }
      return this.save(progress);
    }

    isLevelUnlocked(levelId) {
      const progress = this.load();
      return levelId <= progress.unlockedLevel;
    }
  }

  global.ChronicleStorage = StorageManager;
})(typeof window !== 'undefined' ? window : globalThis);
