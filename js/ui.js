(function (global) {
  'use strict';

  class UI {
    constructor(callbacks) {
      this.cb = callbacks || {};
      this.toastTimer = null;

      this.screens = {
        menu: document.getElementById('menu-screen'),
        levels: document.getElementById('levels-screen'),
        instructions: document.getElementById('instructions-screen'),
        pause: document.getElementById('pause-screen'),
        victory: document.getElementById('victory-screen'),
        gameover: document.getElementById('gameover-screen'),
      };

      this.hud = document.getElementById('hud');
      this.levelNameEl = document.getElementById('hud-level-name');
      this.heartsEl = document.getElementById('health-hearts');
      this.objectivesCountEl = document.getElementById('objectives-count');
      this.waterHudEl = document.getElementById('hud-water');
      this.waterFillEl = document.getElementById('water-meter-fill');
      this.waterTimerEl = document.getElementById('water-timer');
      this.waterWarningEl = document.getElementById('water-warning');
      this.toastEl = document.getElementById('status-toast');
      this.level2Btn = document.getElementById('btn-level-2');
      this.level1Status = document.getElementById('level-1-status');
      this.level2Status = document.getElementById('level-2-status');
      this.muteBtn = document.getElementById('btn-mute');

      this.bindEvents();
    }

    bindEvents() {
      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };

      bind('btn-start', () => this.cb.onStart && this.cb.onStart());
      bind('btn-levels', () => this.cb.onOpenLevels && this.cb.onOpenLevels());
      bind('btn-instructions', () => this.showScreen('instructions'));
      bind('btn-levels-back', () => this.showScreen('menu'));
      bind('btn-instructions-back', () => this.showScreen('menu'));
      bind('btn-level-1', () => this.cb.onSelectLevel && this.cb.onSelectLevel(1));
      bind('btn-level-2', () => this.cb.onSelectLevel && this.cb.onSelectLevel(2));
      bind('btn-pause', () => this.cb.onTogglePause && this.cb.onTogglePause());
      bind('btn-resume', () => this.cb.onTogglePause && this.cb.onTogglePause());
      bind('btn-restart-hud', () => this.cb.onRestart && this.cb.onRestart());
      bind('btn-pause-restart', () => this.cb.onRestart && this.cb.onRestart());
      bind('btn-victory-restart', () => this.cb.onRestart && this.cb.onRestart());
      bind('btn-gameover-restart', () => this.cb.onRestart && this.cb.onRestart());
      bind('btn-pause-menu', () => this.cb.onMenu && this.cb.onMenu());
      bind('btn-victory-menu', () => this.cb.onMenu && this.cb.onMenu());
      bind('btn-gameover-menu', () => this.cb.onMenu && this.cb.onMenu());
      bind('btn-next-level', () => this.cb.onNextLevel && this.cb.onNextLevel());
      bind('btn-mute', () => {
        if (this.cb.onToggleMute) {
          const muted = this.cb.onToggleMute();
          this.muteBtn.textContent = muted ? '🔇' : '🔊';
        }
      });
    }

    showScreen(name) {
      Object.values(this.screens).forEach((el) => el && el.classList.add('hidden'));
      if (name && this.screens[name]) {
        this.screens[name].classList.remove('hidden');
      }
      if (this.hud) {
        this.hud.classList.toggle('hidden', name !== null);
      }
      if (name !== null && this.waterWarningEl) {
        this.waterWarningEl.classList.add('hidden');
      }
    }

    updateLevelSelect(progress) {
      if (!progress) return;
      if (this.level1Status) {
        this.level1Status.textContent = progress.completedLevels.includes(1) ? 'Completed' : 'Unlocked';
        this.level1Status.className = 'level-status ' + (progress.completedLevels.includes(1) ? 'completed' : 'unlocked');
      }
      const l2Unlocked = progress.unlockedLevel >= 2;
      if (this.level2Btn) {
        this.level2Btn.disabled = !l2Unlocked;
        this.level2Btn.classList.toggle('locked', !l2Unlocked);
      }
      if (this.level2Status) {
        if (progress.completedLevels.includes(2)) {
          this.level2Status.textContent = 'Completed';
          this.level2Status.className = 'level-status completed';
        } else if (l2Unlocked) {
          this.level2Status.textContent = 'Unlocked';
          this.level2Status.className = 'level-status unlocked';
        } else {
          this.level2Status.textContent = 'Locked';
          this.level2Status.className = 'level-status';
        }
      }
    }

    updateHUD(state) {
      if (!state || !state.level) return;
      this.levelNameEl.textContent = `L${state.level.id}: ${state.level.shortTitle}`;

      // Hearts
      const maxHp = state.player.maxHealth;
      const hp = state.player.health;
      let html = '';
      for (let i = 0; i < maxHp; i++) {
        html += `<span class="${i < hp ? 'heart-full' : 'heart-empty'}">♥</span>`;
      }
      this.heartsEl.innerHTML = html;

      // Objectives
      const done = state.seals.filter((s) => s.activated).length;
      const total = state.seals.length;
      this.objectivesCountEl.textContent = state.exitUnlocked
        ? `EXIT OPEN (${done}/${total})`
        : `${done} / ${total}`;

      // Water indicator
      if (state.level.hasWater) {
        this.waterHudEl.classList.remove('hidden');
        const minWater = state.level.waterMinY;
        const maxWater = state.level.waterStartY;
        const pct = Math.max(0, Math.min(100, ((maxWater - state.waterLevel) / (maxWater - minWater)) * 100));
        this.waterFillEl.style.width = `${pct.toFixed(1)}%`;
        const secs = Math.max(0, Math.ceil(state.waterTimer));
        this.waterTimerEl.textContent = `${Math.round(pct)}% • ${secs}s`;
        if (this.waterWarningEl) {
          this.waterWarningEl.classList.toggle('hidden', !state.waterWarning);
        }
      } else {
        this.waterHudEl.classList.add('hidden');
        if (this.waterWarningEl) this.waterWarningEl.classList.add('hidden');
      }
    }

    showVictory(levelId, hasNext) {
      const ornament = document.getElementById('victory-ornament');
      const title = document.getElementById('victory-title');
      const msg = document.getElementById('victory-message');
      const nextBtn = document.getElementById('btn-next-level');

      if (hasNext) {
        ornament.textContent = '✦ Unsealed ✦';
        title.textContent = 'Level 1 Complete!';
        msg.textContent = 'You unlocked Level 2: The Flooded Archive.';
        nextBtn.classList.remove('hidden');
      } else {
        ornament.textContent = '✦ Chronicle Saved ✦';
        title.textContent = 'Victory!';
        msg.textContent = 'Both ancient chambers have been unsealed before the ink and tide prevailed.';
        nextBtn.classList.add('hidden');
      }
      this.showScreen('victory');
    }

    showGameOver(reason) {
      const reasonEl = document.getElementById('gameover-reason');
      if (reasonEl && reason) reasonEl.textContent = reason;
      this.showScreen('gameover');
    }

    showToast(text, duration = 2200) {
      if (!this.toastEl) return;
      this.toastEl.textContent = text;
      this.toastEl.classList.remove('hidden');
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastEl.classList.add('hidden');
      }, duration);
    }
  }

  global.ChronicleUI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
