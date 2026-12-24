(function (global) {
  'use strict';

  class Player {
    constructor(x = 60, y = 400) {
      this.x = x;
      this.y = y;
      this.w = 28;
      this.h = 44;
      this.vx = 0;
      this.vy = 0;
      this.speed = 240;
      this.jumpForce = 490;
      this.gravity = 1280;
      this.maxFallSpeed = 760;
      this.grounded = false;
      this.facing = 1;
      this.maxHealth = 3;
      this.health = 3;
      this.invulnTimer = 0;
      this.alive = true;
    }

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.grounded = false;
      this.health = this.maxHealth;
      this.invulnTimer = 0;
      this.alive = true;
    }

    getCenter() {
      return {
        x: this.x + this.w / 2,
        y: this.y + this.h / 2,
      };
    }

    takeDamage(amount = 1) {
      if (this.invulnTimer > 0 || !this.alive) return false;
      this.health = Math.max(0, this.health - amount);
      this.invulnTimer = 1.15;
      if (this.health <= 0) {
        this.alive = false;
      }
      return true;
    }

    applyHorizontalInput(input, dt) {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (dir !== 0) {
        this.vx = dir * this.speed;
        this.facing = dir;
      } else {
        // Crisp deceleration
        this.vx *= Math.max(0, 1 - dt * 16);
        if (Math.abs(this.vx) < 4) this.vx = 0;
      }
    }

    tryJump() {
      if (this.grounded) {
        this.vy = -this.jumpForce;
        this.grounded = false;
        return true;
      }
      return false;
    }

    applyGravity(dt) {
      this.vy = Math.min(this.maxFallSpeed, this.vy + this.gravity * dt);
    }

    updateTimers(dt) {
      if (this.invulnTimer > 0) {
        this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      }
    }
  }

  global.ChroniclePlayer = Player;
})(typeof window !== 'undefined' ? window : globalThis);
