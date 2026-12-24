(function () {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;

  const storage = new window.ChronicleStorage();
  const audio = window.ChronicleAudio ? new window.ChronicleAudio() : null;
  const renderer = new window.ChronicleRenderer(canvas);

  let ui;
  let currentLevelId = 1;

  const engine = new window.ChronicleEngine({
    width: canvas.width,
    height: canvas.height,
    audio,
    onStateChange: (state) => {
      if (ui) ui.updateHUD(state);
    },
    onVictory: (levelId) => {
      const progress = storage.markCompleted(levelId);
      ui.updateLevelSelect(progress);
      ui.showVictory(levelId, levelId < 2);
    },
    onGameOver: (reason) => {
      ui.showGameOver(reason);
    },
    onToast: (text, duration) => {
      if (ui) ui.showToast(text, duration);
    },
  });

  ui = new window.ChronicleUI({
    onStart: () => {
      if (audio) audio.unlock();
      startLevel(1);
    },
    onOpenLevels: () => {
      ui.updateLevelSelect(storage.load());
      ui.showScreen('levels');
    },
    onSelectLevel: (id) => {
      if (!storage.isLevelUnlocked(id)) return;
      if (audio) audio.unlock();
      startLevel(id);
    },
    onTogglePause: () => {
      const st = engine.togglePause();
      ui.showScreen(st === 'paused' ? 'pause' : null);
    },
    onRestart: () => {
      if (audio) audio.unlock();
      engine.restartLevel();
      ui.showScreen(null);
      ui.showToast('Chamber restarted', 1200);
    },
    onMenu: () => {
      engine.status = 'menu';
      ui.showScreen('menu');
    },
    onNextLevel: () => {
      if (currentLevelId < 2) startLevel(currentLevelId + 1);
    },
    onToggleMute: () => (audio ? audio.toggleMute() : true),
  });

  function startLevel(id) {
    currentLevelId = id;
    engine.loadLevel(id);
    ui.showScreen(null);
    ui.showToast(
      id === 1
        ? 'Level 1: Reveal heat sources & energize all seals'
        : 'Level 2: Pull the lever before the tide rises!',
      2600
    );
  }

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'KeyA' || code === 'ArrowLeft') engine.input.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') engine.input.right = true;
    if ((code === 'KeyW' || code === 'ArrowUp') && !e.repeat) engine.input.jump = true;
    if (code === 'Space') engine.input.fire = true;

    if (code === 'KeyR' && !e.repeat && (engine.status === 'playing' || engine.status === 'paused' || engine.status === 'gameover')) {
      engine.restartLevel();
      ui.showScreen(null);
      ui.showToast('Chamber restarted', 1200);
    }

    if (code === 'Escape' && !e.repeat && (engine.status === 'playing' || engine.status === 'paused')) {
      const st = engine.togglePause();
      ui.showScreen(st === 'paused' ? 'pause' : null);
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'KeyA' || code === 'ArrowLeft') engine.input.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') engine.input.right = false;
    if (code === 'Space') engine.input.fire = false;
  });

  // Mouse aiming & beam activation
  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    engine.pointer.x = (e.clientX - rect.left) * scaleX;
    engine.pointer.y = (e.clientY - rect.top) * scaleY;
    engine.pointer.inside = true;
  }

  canvas.addEventListener('mousemove', updatePointer);
  canvas.addEventListener('mouseleave', () => {
    engine.pointer.inside = false;
    engine.input.fire = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      if (audio) audio.unlock();
      updatePointer(e);
      engine.input.fire = true;
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) engine.input.fire = false;
  });

  // Initialize UI
  ui.updateLevelSelect(storage.load());
  ui.showScreen('menu');

  // Main animation loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;
    engine.update(dt);
    renderer.render(engine.getState(), engine.time);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
