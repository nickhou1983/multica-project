"use strict";

class Renderer {
  constructor(canvas) {
    this.ctx = canvas.getContext("2d");
  }

  draw(game) {
    const { ctx } = this;
    const { stage, camera, time } = game;
    this.sky(stage, camera, time);
    ctx.save();
    ctx.translate(-Math.round(camera), 0);
    for (const [left, right] of game.floor) {
      ctx.fillStyle = "#141b31";
      ctx.fillRect(left, GROUND, right - left, VIEW_HEIGHT - GROUND);
      ctx.fillStyle = stage.neon;
      ctx.fillRect(left, GROUND, right - left, 3);
      ctx.fillStyle = "#253248";
      ctx.fillRect(left, GROUND + 7, right - left, 9);
      for (let x = left + 10; x < right - 16; x += 38) {
        ctx.fillRect(x, GROUND + 24, 16, 3);
        ctx.fillRect(x + 11, GROUND + 29, 2, 20);
      }
    }
    this.gate(game.exit, game.guardian.hp > 0, time);
    for (const unit of game.units) if (unit.hp > 0) this.unit(unit, stage.neon);
    for (const shot of game.shots) {
      ctx.strokeStyle = shot.friendly ? "#adfff0" : "#ff9577";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(shot.x - shot.vx * 0.017, shot.y - shot.vy * 0.017);
      ctx.lineTo(shot.x, shot.y);
      ctx.stroke();
    }
    for (const spark of game.sparks) {
      ctx.globalAlpha = Math.min(1, spark.life * 5);
      ctx.fillStyle = spark.color;
      ctx.fillRect(spark.x, spark.y, 3, 3);
    }
    ctx.globalAlpha = 1;
    if (game.mode !== "down") this.runner(game.player, time);
    ctx.restore();
  }

  sky(stage, camera, time) {
    const { ctx } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    sky.addColorStop(0, stage.sky);
    sky.addColorStop(0.74, stage.haze);
    sky.addColorStop(1, "#080d19");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.fillStyle = stage.neon;
    ctx.globalAlpha = 0.26;
    for (let i = 0; i < 44; i += 1) {
      const x = (i * 193 - camera * 0.08 + 2000) % 1000;
      ctx.fillRect(x, 68 + (i * 59) % 240, i % 4 === 0 ? 3 : 1, 2);
    }
    ctx.beginPath();
    ctx.arc(728 - camera * 0.09, 171, stage.motif === "core" ? 97 : 63, 0, 2 * Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;

    for (let layer = 0; layer < 2; layer += 1) {
      const offset = camera * (layer ? 0.52 : 0.25);
      const span = layer ? 93 : 117;
      const first = Math.floor(offset / span);
      for (let i = first; i * span - offset < VIEW_WIDTH; i += 1) {
        const x = i * span - offset;
        const top = 395 - ((i * 73 + layer * 31) % (layer ? 119 : 167));
        ctx.fillStyle = layer ? "#101a2d" : stage.sky;
        ctx.fillRect(x, top, span - 11, 450 - top);
        ctx.fillRect(x + 13, top - 8, span - 38, 9);
        ctx.fillRect(x + span - 23, top - 29, 2, 29);
        ctx.fillStyle = stage.neon;
        ctx.globalAlpha = layer ? 0.36 : 0.22;
        for (let y = top + 14; y < 425; y += 14) {
          for (let col = 0; col < 4; col += 1) {
            if ((col + y + i) % 4) ctx.fillRect(x + 10 + col * 16, y, 4, 2);
          }
        }
        ctx.globalAlpha = 1;
      }
    }
    this.landmarks(stage, camera, time);
    ctx.fillStyle = stage.neon;
    ctx.globalAlpha = 0.65;
    ctx.font = "700 13px monospace";
    ctx.fillText(stage.district, 28, 404);
    ctx.globalAlpha = 1;
  }

  landmarks(stage, camera, time) {
    const { ctx } = this;
    const offset = camera * 0.67;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = stage.neon;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.27;
    const period = 290;
    for (let x = 70 - offset % period; x < VIEW_WIDTH; x += period) {
      ctx.beginPath();
      switch (stage.motif) {
        case "rain":
          ctx.strokeRect(x, 250, 22, 107);
          for (let i = 0; i < 5; i += 1) ctx.fillRect(x + 6, 262 + i * 18, 10, 4);
          break;
        case "rail":
          ctx.fillRect(x, 223, period, 4);
          ctx.fillRect(x, 237, period, 2);
          ctx.moveTo(x, 223); ctx.lineTo(x + 55, 350); ctx.lineTo(x + 109, 223);
          break;
        case "dock":
          ctx.moveTo(x + 36, 393); ctx.lineTo(x + 36, 222); ctx.lineTo(x + 154, 250);
          ctx.lineTo(x + 154, 321); ctx.lineTo(x + 145, 331);
          ctx.strokeRect(x + 109, 332, 80, 31);
          break;
        case "furnace":
          ctx.strokeRect(x, 248, 64, 148);
          ctx.strokeRect(x + 18, 216, 28, 32);
          ctx.fillRect(x + 10, 318, 44, 49);
          break;
        case "garden":
          ctx.ellipse(x + 78, 368, 86, 109, 0, Math.PI, 0);
          ctx.moveTo(x + 78, 259); ctx.lineTo(x + 78, 399);
          ctx.strokeRect(x + 57, 310, 42, 42);
          break;
        case "storm":
          ctx.moveTo(x, 395); ctx.lineTo(x + 44, 218); ctx.lineTo(x + 88, 395);
          ctx.moveTo(x + 16, 332); ctx.lineTo(x + 72, 332);
          ctx.moveTo(x + 22, 304); ctx.lineTo(x + 64, 304);
          break;
        case "core":
          ctx.translate(x + 90, 295);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-42, -42, 84, 84);
          ctx.strokeRect(-28, -28, 56, 56);
          ctx.rotate(-Math.PI / 4);
          ctx.translate(-(x + 90), -295);
          break;
      }
      ctx.stroke();
    }
    if (stage.motif === "rain" || stage.motif === "storm") {
      ctx.beginPath();
      for (let i = 0; i < 55; i += 1) {
        const x = (i * 112 + time * 120) % (VIEW_WIDTH + 30);
        const y = (i * 67 + time * 470) % VIEW_HEIGHT;
        ctx.moveTo(x, y); ctx.lineTo(x + 5, y + 22);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  gate(x, locked, time) {
    const { ctx } = this;
    const light = locked ? "#ff8e9b" : "#79ffcb";
    ctx.fillStyle = "#14243a";
    ctx.fillRect(x - 21, GROUND - 95, 42, 95);
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 22, GROUND - 95, 44, 94);
    ctx.globalAlpha = locked ? 0.35 : 0.65;
    ctx.fillStyle = light;
    for (let i = 0; i < 5; i += 1) {
      ctx.fillRect(x - 16, GROUND - 89 + (i * 17 + time * 38) % 85, 32, locked ? 3 : 6);
    }
    ctx.globalAlpha = 1;
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(locked ? "LOCK" : "EXIT", x, GROUND - 105);
    ctx.textAlign = "start";
  }

  runner(p, time) {
    const { ctx } = this;
    if (p.invincible && Math.floor(time * 20) % 2) return;
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.scale(p.facing, 1);
    const stride = !p.grounded ? 5 : p.moving ? Math.sin(time * 27) * 8 : 2;
    ctx.fillStyle = "#122a3a";
    ctx.fillRect(-10 - stride, -15, 8, 15);
    ctx.fillRect(2 + stride, -15, 8, 15);
    ctx.fillStyle = "#e8ffea";
    ctx.fillRect(-10 - stride, -4, 10, 4);
    ctx.fillRect(2 + stride, -4, 10, 4);
    ctx.fillStyle = "#68e9d8";
    ctx.fillRect(-11, -34, 20, 21);
    ctx.fillStyle = "#f3ca7b";
    ctx.beginPath();
    ctx.moveTo(-8, -38); ctx.lineTo(-14, -30); ctx.lineTo(-26 - stride, -24); ctx.lineTo(-4, -26);
    ctx.fill();
    ctx.fillStyle = "#d8f6ed";
    ctx.fillRect(-9, -47, 19, 13);
    ctx.fillStyle = "#193850";
    ctx.fillRect(1, -43, 10, 5);
    ctx.fillRect(4, -31, 16, 7);
    ctx.fillStyle = p.fire > 0.12 ? "#faffcf" : "#83ffdf";
    ctx.fillRect(15, -30, p.fire > 0.12 ? 13 : 7, 4);
    ctx.restore();
  }

  unit(unit, accent) {
    const { ctx } = this;
    const { x, y, w, h } = unit;
    const top = y - h;
    ctx.fillStyle = unit.flash > 0 ? "#fff6f1" : "#182036";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + h * 0.56);
    ctx.lineTo(x - w * 0.32, top + 4);
    ctx.lineTo(x + w * 0.32, top + 4);
    ctx.lineTo(x + w / 2, top + h * 0.56);
    ctx.lineTo(x + w * 0.29, y - 2);
    ctx.lineTo(x - w * 0.29, y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = unit.type === "orb" ? accent : "#ff8e9b";
    ctx.fillRect(x - w * 0.28, top + h * 0.45, w * 0.56, 5);
    if (unit.type === "core" || unit.type === "keeper") {
      ctx.strokeRect(x - 8, y - 24, 16, 12);
      ctx.fillStyle = "#09101c";
      ctx.fillRect(x - w / 2, top - 11, w, 4);
      ctx.fillStyle = accent;
      ctx.fillRect(x - w / 2, top - 11, w * unit.hp / unit.maxHp, 4);
    }
  }
}
