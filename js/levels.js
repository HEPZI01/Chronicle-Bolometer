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

    2: {
      id: 2,
      shortTitle: 'Flooded Archive',
      title: 'Level 2 – The Flooded Archive',
      theme: 'archive',
      hasWater: true,
      waterStartY: 505,
      waterMinY: 315,
      waterRiseInterval: 10,
      waterRiseStep: 36,
      spawn: { x: 56, y: 420 },
      exit: { x: 872, y: 112, w: 54, h: 72 },
      platforms: [
        // Lower archive floor (will flood first)
        { x: 0, y: 492, w: 960, h: 48 },
        // Mid-low ledges
        { x: 110, y: 416, w: 160, h: 18 },
        { x: 340, y: 388, w: 190, h: 18 },
        { x: 600, y: 412, w: 170, h: 18 },
        // Upper dry archive balconies
        { x: 150, y: 300, w: 160, h: 18 },
        { x: 420, y: 256, w: 180, h: 18 },
        { x: 690, y: 220, w: 140, h: 18 },
        { x: 810, y: 184, w: 134, h: 18 },
      ],
      heatSources: [
        { id: 'h2_1', x: 220, y: 256, r: 15, revealed: false },
        { id: 'h2_2', x: 510, y: 214, r: 15, revealed: false },
        { id: 'h2_3', x: 750, y: 366, r: 15, revealed: false },
      ],
      seals: [
        { id: 's2_1', x: 250, y: 218, r: 17, activated: false, charge: 0 },
        { id: 's2_2', x: 510, y: 172, r: 17, activated: false, charge: 0, requiresLever: 'lv1' },
        { id: 's2_3', x: 740, y: 148, r: 17, activated: false, charge: 0 },
      ],
      levers: [
        // Lower lever (submerges as water rises!)
        { id: 'lv1', x: 430, y: 388, active: false, submerged: false },
      ],
      hazards: [
        // Moving fading marginalia ink hazards on predictable patrol paths
        { x: 350, y: 374, w: 54, h: 14, vx: 65, minX: 344, maxX: 526 },
        { x: 620, y: 398, w: 54, h: 14, vx: -60, minX: 604, maxX: 766 },
        { x: 435, y: 242, w: 48, h: 14, vx: 55, minX: 424, maxX: 596 },
      ],
      hints: [
        { x: 430, y: 340, text: 'Pull Lever before Tide Submerges!', hideWhen: (s) => s.levers[0] && s.levers[0].active },
        { x: 874, y: 86, text: 'Exit Unlocked! Escape the Tide', hideWhen: (s) => !s.exitUnlocked },
      ],
    },
  };

  function getLevel(id) {
    const def = LEVELS[id];
    return def ? cloneLevel(def) : null;
  }

  global.ChronicleLevels = { LEVELS, getLevel };
})(typeof window !== 'undefined' ? window : globalThis);
