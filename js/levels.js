(function (global) {
  'use strict';

  function cloneLevel(def) {
    return {
      ...def,
      platforms: def.platforms.map((p) => ({ ...p })),
      heatSources: def.heatSources.map((h) => ({ ...h })),
      seals: def.seals.map((s) => ({ ...s })),
      hazards: def.hazards.map((z) => ({ ...z })),
      levers: (def.levers || []).map((l) => ({ ...l })),
      exit: { ...def.exit },
      spawn: { ...def.spawn },
      hints: def.hints ? def.hints.map((h) => ({ ...h })) : [],
    };
  }

  const LEVELS = {
    1: {
      id: 1,
      shortTitle: 'Forgotten Manuscript',
      title: 'Level 1 – The Forgotten Manuscript',
      theme: 'parchment',
      hasWater: false,
      waterStartY: 560,
      waterMinY: 560,
      waterRiseInterval: 10,
      waterRiseStep: 0,
      spawn: { x: 64, y: 420 },
      exit: { x: 868, y: 158, w: 54, h: 72 },
      platforms: [
        // Floor
        { x: 0, y: 492, w: 960, h: 48 },
        // Stepping parchment ledges
        { x: 180, y: 410, w: 150, h: 20 },
        { x: 390, y: 340, w: 170, h: 20 },
        { x: 610, y: 278, w: 150, h: 20 },
        { x: 800, y: 230, w: 144, h: 20 },
        // Small upper side ledge
        { x: 70, y: 250, w: 130, h: 20 },
      ],
      heatSources: [
        { id: 'h1', x: 255, y: 365, r: 16, revealed: false },
        { id: 'h2', x: 475, y: 295, r: 16, revealed: false },
      ],
      seals: [
        { id: 's1', x: 340, y: 260, r: 18, activated: false, charge: 0 },
        { id: 's2', x: 685, y: 200, r: 18, activated: false, charge: 0 },
      ],
      levers: [],
      hazards: [
        // Small stationary fading marginalia ink blot (easy to jump over)
        { x: 460, y: 478, w: 68, h: 14, vx: 0, minX: 460, maxX: 460 },
      ],
      hints: [
        { x: 140, y: 380, text: 'A/D or ←/→ Move • W/↑ Jump', hideWhen: (s) => s.player.x > 160 },
        { x: 340, y: 215, text: 'Aim Mouse + Click/Space on Seal', hideWhen: (s) => s.seals[0].activated },
        { x: 870, y: 130, text: 'Exit Unlocked! Enter Door', hideWhen: (s) => !s.exitUnlocked },
      ],
    },
  };

  function getLevel(id) {
    const def = LEVELS[id];
    return def ? cloneLevel(def) : null;
  }

  global.ChronicleLevels = { LEVELS, getLevel };
})(typeof window !== 'undefined' ? window : globalThis);
