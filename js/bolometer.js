(function (global) {
  'use strict';

  const Bolometer = {
    computeAimAngle(originX, originY, targetX, targetY) {
      return Math.atan2(targetY - originY, targetX - originX);
    },

    pointToSegmentDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - x1, py - y1);
      let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      const projX = x1 + t * dx;
      const projY = y1 + t * dy;
      return Math.hypot(px - projX, py - projY);
    },

    rayRectIntersect(x1, y1, x2, y2, rect) {
      // Slab method for segment [0, 1]
      const dx = x2 - x1;
      const dy = y2 - y1;
      let tmin = 0;
      let tmax = 1;

      if (Math.abs(dx) < 1e-8) {
        if (x1 < rect.x || x1 > rect.x + rect.w) return null;
      } else {
        const inv = 1 / dx;
        let t1 = (rect.x - x1) * inv;
        let t2 = (rect.x + rect.w - x1) * inv;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }

      if (Math.abs(dy) < 1e-8) {
        if (y1 < rect.y || y1 > rect.y + rect.h) return null;
      } else {
        const inv = 1 / dy;
        let t1 = (rect.y - y1) * inv;
        let t2 = (rect.y + rect.h - y1) * inv;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }

      return tmin;
    },
    castBeam(originX, originY, angle, maxLen, platforms) {
      const startX = originX + Math.cos(angle) * 20;
      const startY = originY + Math.sin(angle) * 20;
      const endX = startX + Math.cos(angle) * maxLen;
      const endY = startY + Math.sin(angle) * maxLen;
      let closestT = 1;

      if (platforms && platforms.length) {
        for (const p of platforms) {
          const t = Bolometer.rayRectIntersect(startX, startY, endX, endY, p);
          if (t !== null && t < closestT) {
            closestT = t;
          }
        }
      }

      return {
        active: true,
        x1: startX,
        y1: startY,
        x2: startX + (endX - startX) * closestT,
        y2: startY + (endY - startY) * closestT,
        angle,
      };
    },
    checkHeatSources(beam, heatSources) {
      const revealedNow = [];
      if (!beam || !beam.active || !heatSources) return revealedNow;
      for (const hs of heatSources) {
        if (hs.revealed) continue;
        const d = Bolometer.pointToSegmentDist(hs.x, hs.y, beam.x1, beam.y1, beam.x2, beam.y2);
        if (d <= hs.r + 10) {
          hs.revealed = true;
          revealedNow.push(hs);
        }
      }
      return revealedNow;
    },

    updateSeals(beam, seals, dt, levers) {
      const activatedNow = [];
      if (!seals) return activatedNow;
      for (const seal of seals) {
        if (seal.activated) continue;
        // If a seal requires a specific lever to be active, verify it
        let leverReady = true;
        if (seal.requiresLever && levers) {
          const lv = levers.find((l) => l.id === seal.requiresLever);
          leverReady = Boolean(lv && lv.active);
        }

        let hitting = false;
        if (beam && beam.active && leverReady) {
          const d = Bolometer.pointToSegmentDist(seal.x, seal.y, beam.x1, beam.y1, beam.x2, beam.y2);
          hitting = d <= seal.r + 10;
        }

        if (hitting) {
          seal.charge = Math.min(1, seal.charge + dt * 1.45);
          if (seal.charge >= 1) {
            seal.activated = true;
            activatedNow.push(seal);
          }
        } else {
          seal.charge = Math.max(0, seal.charge - dt * 0.45);
        }
      }
      return activatedNow;
    },
  };

  global.ChronicleBolometer = Bolometer;
})(typeof window !== 'undefined' ? window : globalThis);
