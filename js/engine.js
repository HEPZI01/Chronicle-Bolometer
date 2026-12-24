(function (global) {
  'use strict';

  class GameEngine {
    constructor(options = {}) {
      this.bounds = { width: options.width || 960, height: options.height || 540 };
      this.onStateChange = options.onStateChange || (() => {});
      this.onVictory = options.onVictory || (() => {});
      this.onGameOver = options.onGameOver || (() => {});
      this.onToast = options.onToast || (() => {});
      this.audio = options.audio || null;

      this.status = 'menu'; // menu | playing | paused | victory | gameover
      this.level = null;
      this.player = new global.ChroniclePlayer(64, 420);
      this.seals = [];
      this.heatSources = [];
      this.hazards = [];
      this.levers = [];
      this.particles = [];
      this.beam = { active: false, x1: 0, y1: 0, x2: 0, y2: 0, angle: 0 };
      this.aimAngle = 0;
      this.exitUnlocked = false;

      // Rising water state
      this.waterLevel = this.bounds.height + 20;
      this.waterTimer = 10;
      this.waterWarning = false;

      // Input state
      this.input = { left: false, right: false, jump: false, fire: false };
      this.pointer = { x: 480, y: 270, inside: false };
      this.time = 0;
    }

    loadLevel(levelId) {
      const level = global.ChronicleLevels.getLevel(levelId);
      if (!level) return false;
      this.level = level;
      this.player.reset(level.spawn.x, level.spawn.y);
      this.seals = level.seals;
      this.heatSources = level.heatSources;
      this.hazards = level.hazards;
      this.levers = level.levers || [];
      this.particles = [];
      this.exitUnlocked = false;
      this.beam = { active: false, x1: 0, y1: 0, x2: 0, y2: 0, angle: 0 };

      this.waterLevel = level.hasWater ? level.waterStartY : this.bounds.height + 20;
      this.waterTimer = level.waterRiseInterval || 10;
      this.waterWarning = false;

      this.status = 'playing';
      this.onStateChange(this.getState());
      return true;
    }

    restartLevel() {
      if (this.level) {
        this.loadLevel(this.level.id);
      }
    }

    togglePause() {
      if (this.status === 'playing') this.status = 'paused';
      else if (this.status === 'paused') this.status = 'playing';
      this.onStateChange(this.getState());
      return this.status;
    }

    spawnBurst(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 45 + Math.random() * 95;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.2 + Math.random() * 2.8,
          color,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
        });
      }
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    update(dt) {
      this.time += dt;
      if (this.status !== 'playing' || !this.level) return;

      const clampedDt = Math.min(dt, 0.05);
      this.player.updateTimers(clampedDt);
      this.player.applyHorizontalInput(this.input, clampedDt);

      if (this.input.jump) {
        if (this.player.tryJump() && this.audio) {
          this.audio.playJump();
        }
        this.input.jump = false;
      }

      this.player.applyGravity(clampedDt);
      this.player.moveAndCollide(this.level.platforms, clampedDt, this.bounds);

      // Aim radiant sensor
      const center = this.player.getCenter();
      this.aimAngle = global.ChronicleBolometer.computeAimAngle(
        center.x, center.y,
        this.pointer.x, this.pointer.y
      );

      // Cast radiant beam
      if (this.input.fire) {
        this.beam = global.ChronicleBolometer.castBeam(
          center.x, center.y,
          this.aimAngle,
          560,
          this.level.platforms
        );
      } else {
        this.beam.active = false;
      }

      // Check levers (only activatable if not submerged)
      this.updateLevers();

      // Detect hidden heat sources
      const revealed = global.ChronicleBolometer.checkHeatSources(this.beam, this.heatSources);
      for (const hs of revealed) {
        this.spawnBurst(hs.x, hs.y, '#ff9c2a', 14);
        this.onToast('Heat source revealed!');
        if (this.audio) this.audio.playReveal();
      }

      // Update parchment seals
      const activated = global.ChronicleBolometer.updateSeals(
        this.beam, this.seals, clampedDt, this.levers
      );
      for (const seal of activated) {
        this.spawnBurst(seal.x, seal.y, '#ffd966', 18);
        this.onToast('Parchment seal energized!');
        if (this.audio) this.audio.playSeal();
      }

      // Check exit unlock
      if (!this.exitUnlocked && this.seals.length > 0 && this.seals.every((s) => s.activated)) {
        this.exitUnlocked = true;
        this.spawnBurst(this.level.exit.x + this.level.exit.w / 2, this.level.exit.y + 30, '#ffe37a', 22);
        this.onToast('Exit door unlocked!');
        if (this.audio) this.audio.playUnlock();
      }

      // Moving ink hazards & player collision
      this.updateHazards(clampedDt);

      // Rising water
      this.updateWater(clampedDt);

      // Exit door completion check
      if (this.exitUnlocked && global.ChroniclePlayer.rectsOverlap(this.player, this.level.exit)) {
        this.status = 'victory';
        if (this.audio) this.audio.playVictory();
        this.onVictory(this.level.id);
      }

      this.updateParticles(clampedDt);
      this.onStateChange(this.getState());
    }

    updateLevers() {
      for (const lever of this.levers) {
        const hitBox = { x: lever.x - 18, y: lever.y - 32, w: 36, h: 36 };
        if (lever.y >= this.waterLevel) {
          if (!lever.submerged) {
            lever.submerged = true;
            if (!lever.active) {
              this.onToast('A lever has been submerged!');
            }
          }
          continue;
        }
        lever.submerged = false;
        if (!lever.active && global.ChroniclePlayer.rectsOverlap(this.player, hitBox)) {
          lever.active = true;
          this.spawnBurst(lever.x, lever.y - 20, '#ffd966', 12);
          this.onToast('Archive lever engaged!');
          if (this.audio) this.audio.playSeal();
        }
      }
    }

    updateHazards(dt) {
      for (const h of this.hazards) {
        if (h.vx) {
          h.x += h.vx * dt;
          if (h.x <= h.minX) {
            h.x = h.minX;
            h.vx = Math.abs(h.vx);
          } else if (h.x + h.w >= h.maxX) {
            h.x = h.maxX - h.w;
            h.vx = -Math.abs(h.vx);
          }
        }
        if (global.ChroniclePlayer.rectsOverlap(this.player, h)) {
          this.damagePlayer('Fading marginalia ink overwhelmed your sensor.');
        }
      }
    }

    getWaterProgress() {
      if (!this.level || !this.level.hasWater) return 0;
      const span = this.level.waterStartY - this.level.waterMinY;
      if (span <= 0) return 0;
      return Math.max(0, Math.min(1, (this.level.waterStartY - this.waterLevel) / span));
    }

    updateWater(dt) {
      if (!this.level.hasWater) return;
      this.waterTimer -= dt;
      this.waterWarning = this.waterTimer <= 3.0;
      if (this.waterTimer <= 0) {
        this.waterTimer = this.level.waterRiseInterval;
        this.waterLevel = Math.max(this.level.waterMinY, this.waterLevel - this.level.waterRiseStep);
        this.waterWarning = false;
        this.onToast('The archive tide has risen!');
      }
      // Damage if player is deeply submerged
      const playerMidY = this.player.y + this.player.h * 0.65;
      if (playerMidY > this.waterLevel + 18) {
        this.damagePlayer('The rising archive waters flooded your sensor.');
      }
    }

    damagePlayer(reason) {
      if (this.player.takeDamage(1)) {
        const c = this.player.getCenter();
        this.spawnBurst(c.x, c.y, '#c9413e', 16);
        if (this.audio) this.audio.playHit();
        // Gentle upward knockback
        this.player.vy = -260;
        if (!this.player.alive) {
          this.status = 'gameover';
          this.onGameOver(reason);
        } else {
          this.onToast(`Health remaining: ${this.player.health}/${this.player.maxHealth}`, 1400);
        }
      }
    }

    getState() {
      return {
        status: this.status,
        level: this.level,
        player: this.player,
        seals: this.seals,
        heatSources: this.heatSources,
        hazards: this.hazards,
        levers: this.levers,
        particles: this.particles,
        beam: this.beam,
        aimAngle: this.aimAngle,
        pointer: this.pointer,
        exitUnlocked: this.exitUnlocked,
        waterLevel: this.waterLevel,
        waterTimer: this.waterTimer,
        waterWarning: this.waterWarning,
      };
    }
  }

  global.ChronicleEngine = GameEngine;
})(typeof window !== 'undefined' ? window : globalThis);
