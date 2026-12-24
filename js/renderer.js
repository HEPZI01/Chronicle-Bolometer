(function (global) {
  'use strict';

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = canvas.width;
      this.height = canvas.height;
    }

    render(state, time) {
      const ctx = this.ctx;
      const level = state.level;
      ctx.clearRect(0, 0, this.width, this.height);

      if (!level) {
        this.drawMenuBackdrop(ctx, time);
        return;
      }

      this.drawBackground(ctx, level, time);
      this.drawTutorialHints(ctx, level, state, time);
      this.drawExitDoor(ctx, level.exit, state.exitUnlocked, time);
      this.drawPlatforms(ctx, level.platforms, level.theme);
      this.drawLevers(ctx, state.levers, state.waterLevel, time);
      this.drawHeatSources(ctx, state.heatSources, time);
      this.drawSeals(ctx, state.seals, time);
      this.drawHazards(ctx, state.hazards, time);

      if (state.beam && state.beam.active) {
        this.drawBeam(ctx, state.beam, time);
      }

      if (state.player) {
        this.drawPlayer(ctx, state.player, state.aimAngle, state.beam && state.beam.active, time);
      }

      this.drawWater(ctx, level, state.waterLevel, time);
      this.drawParticles(ctx, state.particles);
      this.drawReticle(ctx, state.pointer, state.beam && state.beam.active);
    }

    drawMenuBackdrop(ctx, time) {
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, '#2a1f16');
      grad.addColorStop(0.5, '#1d150f');
      grad.addColorStop(1, '#120d09');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Faint manuscript grid lines
      ctx.strokeStyle = 'rgba(232, 207, 160, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 40; x < this.width; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
        ctx.stroke();
      }
      for (let y = 40; y < this.height; y += 60) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }

      // Floating golden motes
      for (let i = 0; i < 18; i++) {
        const x = ((i * 137 + time * 12) % this.width);
        const y = (i * 89 + Math.sin(time + i) * 24) % this.height;
        const r = 1.5 + (i % 3);
        ctx.fillStyle = 'rgba(245, 198, 76, 0.25)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawBackground(ctx, level, time) {
      const isArchive = level.theme === 'archive';
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      if (isArchive) {
        grad.addColorStop(0, '#141114');
        grad.addColorStop(0.55, '#201a16');
        grad.addColorStop(1, '#111820');
      } else {
        grad.addColorStop(0, '#f3e3c1');
        grad.addColorStop(0.6, '#e7cf9e');
        grad.addColorStop(1, '#cfb07a');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Decorative manuscript arches
      ctx.save();
      ctx.strokeStyle = isArchive ? 'rgba(205, 175, 118, 0.14)' : 'rgba(112, 77, 36, 0.22)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const cx = 160 + i * 320;
        ctx.beginPath();
        ctx.arc(cx, 260, 118, Math.PI, 0);
        ctx.lineTo(cx + 118, this.height - 20);
        ctx.moveTo(cx - 118, 260);
        ctx.lineTo(cx - 118, this.height - 20);
        ctx.stroke();
      }

      // Faint calligraphy lines
      ctx.strokeStyle = isArchive ? 'rgba(220, 200, 165, 0.05)' : 'rgba(90, 62, 32, 0.1)';
      ctx.lineWidth = 1.5;
      for (let y = 78; y < this.height - 60; y += 34) {
        ctx.beginPath();
        ctx.moveTo(56, y);
        ctx.lineTo(this.width - 56, y);
        ctx.stroke();
      }

      // Illuminated border frame
      ctx.strokeStyle = isArchive ? 'rgba(201, 162, 85, 0.35)' : 'rgba(122, 81, 34, 0.5)';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, this.width - 20, this.height - 20);
      ctx.lineWidth = 1;
      ctx.strokeRect(18, 18, this.width - 36, this.height - 36);

      // Ambient sunbeam / lamp glow
      const glow = ctx.createRadialGradient(
        this.width * 0.5, 90, 10,
        this.width * 0.5, 180, 380 + Math.sin(time * 0.8) * 14
      );
      if (isArchive) {
        glow.addColorStop(0, 'rgba(240, 190, 82, 0.12)');
        glow.addColorStop(1, 'rgba(240, 190, 82, 0)');
      } else {
        glow.addColorStop(0, 'rgba(255, 244, 204, 0.45)');
        glow.addColorStop(1, 'rgba(255, 244, 204, 0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    drawTutorialHints(ctx, level, state, time) {
      if (!level.hints || !level.hints.length) return;
      ctx.save();
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      for (const hint of level.hints) {
        if (hint.hideWhen && hint.hideWhen(state)) continue;
        const bob = Math.sin(time * 2.5) * 3;
        const textW = ctx.measureText(hint.text).width;
        const bw = textW + 20;
        const bh = 26;
        const bx = hint.x - bw / 2;
        const by = hint.y - bh / 2 + bob;
        roundRectPath(ctx, bx, by, bw, bh, 8);
        ctx.fillStyle = 'rgba(34, 22, 12, 0.78)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(240, 190, 72, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#fff2ce';
        ctx.fillText(hint.text, hint.x, hint.y + 4 + bob);
      }
      ctx.restore();
    }

    drawPlatforms(ctx, platforms, theme) {
      const isArchive = theme === 'archive';
      for (const p of platforms) {
        ctx.save();
        roundRectPath(ctx, p.x, p.y, p.w, p.h, 5);
        const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
        if (isArchive) {
          grad.addColorStop(0, '#6e5842');
          grad.addColorStop(1, '#3b2e22');
        } else {
          grad.addColorStop(0, '#c89e64');
          grad.addColorStop(1, '#8c6236');
        }
        ctx.fillStyle = grad;
        ctx.fill();

        // Top parchment trim
        ctx.fillStyle = isArchive ? '#a98a5f' : '#e8cb92';
        ctx.fillRect(p.x + 3, p.y + 2, p.w - 6, 4);

        ctx.strokeStyle = isArchive ? '#231911' : '#573a1b';
        ctx.lineWidth = 2;
        roundRectPath(ctx, p.x, p.y, p.w, p.h, 5);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawExitDoor(ctx, exit, unlocked, time) {
      ctx.save();
      const x = exit.x;
      const y = exit.y;
      const w = exit.w;
      const h = exit.h;

      // Archway frame
      ctx.fillStyle = unlocked ? '#3b2a12' : '#2a221d';
      roundRectPath(ctx, x - 4, y - 4, w + 8, h + 4, 24);
      ctx.fill();

      // Inner portal
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      if (unlocked) {
        const pulse = 0.85 + Math.sin(time * 4) * 0.15;
        grad.addColorStop(0, `rgba(255, 224, 118, ${pulse})`);
        grad.addColorStop(0.6, `rgba(232, 160, 40, ${pulse})`);
        grad.addColorStop(1, '#7a4c0e');
      } else {
        grad.addColorStop(0, '#4d3b2e');
        grad.addColorStop(1, '#261d17');
      }
      roundRectPath(ctx, x, y, w, h, 20);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = unlocked ? '#ffd970' : '#856542';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Lock / Open sigil
      ctx.fillStyle = unlocked ? '#fff8df' : '#b7976d';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(unlocked ? 'OPEN' : 'SEALED', x + w / 2, y + h / 2 + 5);
      ctx.restore();
    }

    drawLevers(ctx, levers, waterLevel, time) {
      if (!levers) return;
      for (const lever of levers) {
        const submerged = lever.y >= waterLevel;
        ctx.save();
        // Base pedestal
        ctx.fillStyle = submerged ? '#2b4759' : '#5e4326';
        roundRectPath(ctx, lever.x - 14, lever.y - 6, 28, 12, 3);
        ctx.fill();

        // Lever arm
        const angle = lever.active ? 0.55 : -0.55;
        ctx.translate(lever.x, lever.y - 4);
        ctx.rotate(angle);
        ctx.strokeStyle = submerged ? '#6ea7c9' : (lever.active ? '#ffd966' : '#d2b483');
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -24);
        ctx.stroke();

        // Knob
        ctx.fillStyle = submerged ? '#5691b5' : (lever.active ? '#f5b82e' : '#a82e2b');
        ctx.beginPath();
        ctx.arc(0, -26, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Subtle label
        ctx.save();
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = submerged ? '#93d4f5' : (lever.active ? '#ffe28a' : '#f2d9b1');
        const label = submerged ? 'SUBMERGED' : (lever.active ? 'ON' : 'LEVER');
        ctx.fillText(label, lever.x, lever.y - 36 + (submerged ? Math.sin(time * 3) * 1.5 : 0));
        ctx.restore();
      }
    }

    drawHeatSources(ctx, heatSources, time) {
      for (const hs of heatSources) {
        ctx.save();
        const pulse = Math.sin(time * 4 + hs.x) * 3;
        if (hs.revealed) {
          const glow = ctx.createRadialGradient(hs.x, hs.y, 4, hs.x, hs.y, hs.r + 22 + pulse);
          glow.addColorStop(0, 'rgba(255, 198, 70, 0.95)');
          glow.addColorStop(0.5, 'rgba(235, 108, 28, 0.55)');
          glow.addColorStop(1, 'rgba(235, 108, 28, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(hs.x, hs.y, hs.r + 22 + pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ff9c2a';
          ctx.strokeStyle = '#fff0b3';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hs.x, hs.y, hs.r * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          // Subtle hidden glyph shimmer
          ctx.strokeStyle = `rgba(240, 190, 88, ${0.18 + 0.1 * Math.sin(time * 2.5 + hs.x)})`;
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(hs.x, hs.y, hs.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(240, 190, 88, 0.32)';
          ctx.font = 'bold 12px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText('✦', hs.x, hs.y + 4);
        }
        ctx.restore();
      }
    }

    drawSeals(ctx, seals, time) {
      for (const seal of seals) {
        ctx.save();
        ctx.translate(seal.x, seal.y);

        // Glow ring
        if (seal.activated) {
          const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, seal.r + 18);
          glow.addColorStop(0, 'rgba(255, 224, 102, 0.75)');
          glow.addColorStop(1, 'rgba(255, 195, 50, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, seal.r + 18, 0, Math.PI * 2);
          ctx.fill();
        }

        // Wax / parchment medallion
        ctx.fillStyle = seal.activated ? '#e8a825' : '#9c2d28';
        ctx.strokeStyle = seal.activated ? '#fff3bd' : '#d9b47a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, seal.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Charge progress arc
        if (!seal.activated && seal.charge > 0) {
          ctx.strokeStyle = '#ffd966';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, seal.r + 6, -Math.PI / 2, -Math.PI / 2 + seal.charge * Math.PI * 2);
          ctx.stroke();
        }

        // Rotating inner rune
        ctx.rotate(seal.activated ? time * 1.4 : 0);
        ctx.strokeStyle = seal.activated ? '#fff9db' : '#f2d3aa';
        ctx.lineWidth = 1.6;
        const s = seal.r * 0.45;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      }
    }

    drawHazards(ctx, hazards, time) {
      for (const h of hazards) {
        ctx.save();
        const wobble = Math.sin(time * 5 + h.x * 0.05) * 3;
        ctx.fillStyle = '#120e12';
        ctx.strokeStyle = 'rgba(130, 88, 168, 0.55)';
        ctx.lineWidth = 2;

        roundRectPath(ctx, h.x, h.y + wobble * 0.3, h.w, h.h, 8);
        ctx.fill();
        ctx.stroke();

        // Inky droplets
        ctx.fillStyle = '#241a29';
        for (let i = 0; i < 3; i++) {
          const dx = h.x + 8 + (i * (h.w - 16)) / 2;
          const dy = h.y + Math.sin(time * 6 + i * 2) * 3;
          ctx.beginPath();
          ctx.arc(dx, dy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawBeam(ctx, beam, time) {
      ctx.save();
      const pulse = 0.8 + Math.sin(time * 24) * 0.2;
      // Outer golden halo
      ctx.strokeStyle = `rgba(255, 200, 70, ${0.38 * pulse})`;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      // Inner bright core
      ctx.strokeStyle = `rgba(255, 246, 198, ${0.95 * pulse})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      // Hit flare
      ctx.fillStyle = '#fff5c0';
      ctx.beginPath();
      ctx.arc(beam.x2, beam.y2, 7 + Math.sin(time * 28) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawPlayer(ctx, player, aimAngle, beamActive, time) {
      ctx.save();
      const cx = player.x + player.w / 2;
      const cy = player.y + player.h / 2;

      if (player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Cloak body
      ctx.fillStyle = '#2d4a5c';
      ctx.strokeStyle = '#e7c36a';
      ctx.lineWidth = 2;
      roundRectPath(ctx, player.x + 2, player.y + 10, player.w - 4, player.h - 10, 8);
      ctx.fill();
      ctx.stroke();

      // Hood / Head
      ctx.fillStyle = '#f2dfc0';
      ctx.beginPath();
      ctx.arc(cx, player.y + 10, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4a3520';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Eyes facing aim
      const lookX = Math.cos(aimAngle) >= 0 ? 3 : -3;
      ctx.fillStyle = '#241911';
      ctx.beginPath();
      ctx.arc(cx + lookX, player.y + 9, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Radiant sensor arm
      ctx.translate(cx, cy - 2);
      ctx.rotate(aimAngle);
      ctx.fillStyle = '#8b6229';
      roundRectPath(ctx, 4, -4, 16, 8, 3);
      ctx.fill();
      ctx.fillStyle = beamActive ? '#fff7cc' : '#f0b93c';
      ctx.beginPath();
      ctx.arc(20, 0, beamActive ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawWater(ctx, level, waterLevel, time) {
      if (!level.hasWater || waterLevel >= this.height) return;
      ctx.save();
      const topY = Math.max(0, waterLevel);
      const grad = ctx.createLinearGradient(0, topY, 0, this.height);
      grad.addColorStop(0, 'rgba(62, 166, 214, 0.52)');
      grad.addColorStop(1, 'rgba(20, 68, 102, 0.86)');
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(0, this.height);
      for (let x = 0; x <= this.width; x += 24) {
        const wave = Math.sin(x * 0.03 + time * 3.2) * 4;
        ctx.lineTo(x, topY + wave);
      }
      ctx.lineTo(this.width, this.height);
      ctx.closePath();
      ctx.fill();

      // Foam crest
      ctx.strokeStyle = 'rgba(182, 232, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x <= this.width; x += 24) {
        const wave = Math.sin(x * 0.03 + time * 3.2) * 4;
        if (x === 0) ctx.moveTo(x, topY + wave);
        else ctx.lineTo(x, topY + wave);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawParticles(ctx, particles) {
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawReticle(ctx, pointer, active) {
      if (!pointer || !pointer.inside) return;
      ctx.save();
      ctx.strokeStyle = active ? '#fff099' : 'rgba(240, 185, 60, 0.8)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, active ? 10 : 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  global.ChronicleRenderer = Renderer;
})(typeof window !== 'undefined' ? window : globalThis);
