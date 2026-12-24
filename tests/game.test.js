'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Load browser-style IIFE modules into the current global context
function loadModule(relPath) {
  const fullPath = path.join(__dirname, '..', relPath);
  const code = fs.readFileSync(fullPath, 'utf8');
  vm.runInThisContext(code, { filename: fullPath });
}

loadModule('js/storage.js');
loadModule('js/player.js');
loadModule('js/bolometer.js');
loadModule('js/levels.js');
loadModule('js/engine.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

// 1. Game initialization
test('1. Game initialization creates valid default engine state', () => {
  const engine = new globalThis.ChronicleEngine();
  assert.strictEqual(engine.status, 'menu');
  assert.strictEqual(engine.bounds.width, 960);
  assert.strictEqual(engine.bounds.height, 540);
});

// 2. Main menu navigation / level loading
test('2. Loading Level 1 transitions state from menu to playing', () => {
  const engine = new globalThis.ChronicleEngine();
  assert.strictEqual(engine.loadLevel(1), true);
  assert.strictEqual(engine.status, 'playing');
  assert.strictEqual(engine.level.id, 1);
});

// 3. Player movement
test('3. Player moves right and left with keyboard input', () => {
  const engine = new globalThis.ChronicleEngine();
  engine.loadLevel(1);
  const startX = engine.player.x;
  engine.input.right = true;
  for (let i = 0; i < 10; i++) engine.update(0.02);
  assert.ok(engine.player.x > startX, 'Player should move right');
  const midX = engine.player.x;
  engine.input.right = false;
  engine.input.left = true;
  for (let i = 0; i < 15; i++) engine.update(0.02);
  assert.ok(engine.player.x < midX, 'Player should move left');
});

// 4. Jumping and gravity
test('4. Player jumps upward and gravity brings them back to the floor', () => {
  const engine = new globalThis.ChronicleEngine();
  engine.loadLevel(1);
  // Settle on floor
  for (let i = 0; i < 40; i++) engine.update(0.02);
  assert.strictEqual(engine.player.grounded, true);
  const floorY = engine.player.y;
  engine.input.jump = true;
  engine.update(0.02);
  assert.ok(engine.player.y < floorY, 'Player should rise after jumping');
  for (let i = 0; i < 80; i++) engine.update(0.02);
  assert.ok(Math.abs(engine.player.y - floorY) < 1, 'Player should land back on floor');
});

// 5. Sensor aiming
test('5. Radiant sensor aims accurately toward mouse pointer', () => {
  const angle = globalThis.ChronicleBolometer.computeAimAngle(100, 100, 200, 100);
  assert.strictEqual(angle, 0);
  const upAngle = globalThis.ChronicleBolometer.computeAimAngle(100, 100, 100, 0);
  assert.ok(Math.abs(upAngle + Math.PI / 2) < 1e-6);
});

// 6. Radiant beam collision with platforms
test('6. Radiant beam stops when occluded by a platform', () => {
  const platforms = [{ x: 200, y: 80, w: 40, h: 40 }];
  const beam = globalThis.ChronicleBolometer.castBeam(100, 100, 0, 500, platforms);
  assert.strictEqual(beam.active, true);
  assert.ok(beam.x2 <= 201, `Expected beam to stop at platform x=200, got ${beam.x2}`);
});

// 7. Heat source discovery
test('7. Radiant beam reveals hidden heat sources', () => {
  const heatSources = [{ id: 'h1', x: 200, y: 100, r: 16, revealed: false }];
  const beam = { active: true, x1: 100, y1: 100, x2: 300, y2: 100 };
  const revealed = globalThis.ChronicleBolometer.checkHeatSources(beam, heatSources);
  assert.strictEqual(revealed.length, 1);
  assert.strictEqual(heatSources[0].revealed, true);
});

// 8. Parchment seal activation
test('8. Holding radiant beam on parchment seal energizes and activates it', () => {
  const seals = [{ id: 's1', x: 200, y: 100, r: 18, activated: false, charge: 0 }];
  const beam = { active: true, x1: 100, y1: 100, x2: 300, y2: 100 };
  for (let i = 0; i < 20; i++) {
    globalThis.ChronicleBolometer.updateSeals(beam, seals, 0.05, []);
  }
  assert.strictEqual(seals[0].activated, true);
});

// 9. Health and damage + invulnerability
test('9. Player takes damage and gains temporary invulnerability', () => {
  const p = new globalThis.ChroniclePlayer(0, 0);
  assert.strictEqual(p.health, 3);
  assert.strictEqual(p.takeDamage(1), true);
  assert.strictEqual(p.health, 2);
  assert.strictEqual(p.takeDamage(1), false, 'Should ignore damage during invulnerability');
  p.updateTimers(1.2);
  assert.strictEqual(p.takeDamage(1), true);
  assert.strictEqual(p.health, 1);
});

// 10. Ink hazard collision
test('10. Moving ink hazard damages player on contact and patrols within bounds', () => {
  const engine = new globalThis.ChronicleEngine();
  engine.loadLevel(2);
  const hz = engine.hazards[0];
  const initialX = hz.x;
  engine.update(0.05);
  assert.notStrictEqual(hz.x, initialX, 'Level 2 hazard should move');
  // Move player onto hazard
  engine.player.x = hz.x;
  engine.player.y = hz.y - 10;
  engine.update(0.02);
  assert.strictEqual(engine.player.health, 2);
});

// 11. Rising water mechanics
test('11. Level 2 water rises after 10 seconds', () => {
  const engine = new globalThis.ChronicleEngine();
  engine.loadLevel(2);
  const startWater = engine.waterLevel;
  // Simulate 10.1 seconds
  for (let i = 0; i < 202; i++) engine.update(0.05);
  assert.ok(engine.waterLevel < startWater, 'Water level Y should decrease (rise higher)');
});

// 12. Lever submersion
test('12. Submerged lever cannot be activated', () => {
  const engine = new globalThis.ChronicleEngine();
  engine.loadLevel(2);
  const lever = engine.levers[0];
  // Force water above lever
  engine.waterLevel = lever.y - 10;
  engine.player.x = lever.x - 10;
  engine.player.y = lever.y - 20;
  engine.updateLevers();
  assert.strictEqual(lever.submerged, true);
  assert.strictEqual(lever.active, false);
});

// 13. Level completion
test('13. Unlocking exit and entering it completes Level 1', () => {
  let wonId = null;
  const engine = new globalThis.ChronicleEngine({
    onVictory: (id) => { wonId = id; },
  });
  engine.loadLevel(1);
  engine.seals.forEach((s) => { s.activated = true; s.charge = 1; });
  engine.update(0.02);
  assert.strictEqual(engine.exitUnlocked, true);
  engine.player.x = engine.level.exit.x + 10;
  engine.player.y = engine.level.exit.y + 10;
  engine.update(0.02);
  assert.strictEqual(engine.status, 'victory');
  assert.strictEqual(wonId, 1);
});

// 14. Level unlocking with storage
test('14. Completing Level 1 unlocks Level 2 in storage', () => {
  const mem = {};
  const mockStore = {
    getItem: (k) => mem[k] || null,
    setItem: (k, v) => { mem[k] = v; },
  };
  const storage = new globalThis.ChronicleStorage(mockStore);
  assert.strictEqual(storage.isLevelUnlocked(1), true);
  assert.strictEqual(storage.isLevelUnlocked(2), false);
  storage.markCompleted(1);
  assert.strictEqual(storage.isLevelUnlocked(2), true);
});

// 15. Restart functionality
test('15. Restart restores player health, seals, and water level', () => {
  const engine = new globalThis.ChronicleEngine();
  engine.loadLevel(2);
  engine.player.health = 1;
  engine.seals[0].activated = true;
  engine.waterLevel = 350;
  engine.restartLevel();
  assert.strictEqual(engine.player.health, 3);
  assert.strictEqual(engine.seals[0].activated, false);
  assert.strictEqual(engine.waterLevel, engine.level.waterStartY);
});

console.log(`\nAll ${passed} automated tests passed!`);
