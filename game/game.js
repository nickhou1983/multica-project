"use strict";

const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 540;
const GROUND = 450;
const STEP = 1 / 120;
const RUN_SPEED = 310;
const MAX_SHIELD = 5;

const UNIT = {
  crawler: { hp: 2, w: 38, h: 35, interval: 2.2, speed: 66 },
  orb: { hp: 2, w: 36, h: 30, interval: 2, speed: 46 },
  turret: { hp: 3, w: 38, h: 40, interval: 1.65, speed: 0 },
  keeper: { hp: 7, w: 54, h: 62, interval: 1.4, speed: 0 },
  core: { hp: 19, w: 86, h: 106, interval: 1.05, speed: 0 },
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(n, max));
}

function overlaps(a, b) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 &&
    a.y > b.y - b.h && a.y - a.h < b.y;
}

function clearInput(input) {
  input.keys.clear();
  input.jump = false;
}

class Game {
  constructor() {
    this.load(0);
    this.mode = "title";
  }

  load(index) {
    this.index = index;
    this.stage = STAGES[index];
    this.exit = this.stage.width - 92;
    this.floor = [];
    let start = 0;
    for (const [left, right] of this.stage.gaps) {
      this.floor.push([start, left]);
      start = right;
    }
    this.floor.push([start, this.stage.width]);
    this.units = this.stage.units.map(([x, type], i) => this.spawnUnit(x, type, i));
    this.guardian = this.spawnUnit(this.exit - 148, index === STAGES.length - 1 ? "core" : "keeper", 0);
    this.units.push(this.guardian);
    this.shots = [];
    this.sparks = [];
    this.checkpoint = 76;
    this.player = { x: 76, y: GROUND, w: 25, h: 47, vy: 0, facing: 1,
      grounded: true, moving: false, shield: MAX_SHIELD, invincible: 0, fire: 0 };
    this.time = 0;
    this.camera = 0;
    this.mode = "play";
  }

  spawnUnit(x, type, i) {
    const spec = UNIT[type];
    const [left, right] = this.floor.find(([a, b]) => a <= x && x < b);
    return { ...spec, type, x, maxHp: spec.hp, y: type === "orb" ? 406 : GROUND,
      left: Math.max(left + 24, x - 65), right: Math.min(right - 24, x + 65),
      direction: i % 2 ? 1 : -1, phase: i * 1.7, fire: 0.75 + i % 3 * 0.3, flash: 0 };
  }

  tick(input) {
    if (this.mode !== "play") return;
    this.time += STEP;
    const p = this.player;
    const { keys } = input;
    const axis = Number(keys.has("ArrowRight") || keys.has("KeyD")) -
      Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    if (axis) p.facing = axis;
    p.moving = axis !== 0;
    const limit = this.guardian.hp > 0 ? this.exit - 23 : this.stage.width - 14;
    p.x = clamp(p.x + axis * RUN_SPEED * STEP, 14, limit);
    if (input.jump && p.grounded) {
      p.vy = -735;
      p.grounded = false;
      this.burst(p.x, p.y, "#75f8e5", 5);
    }
    input.jump = false;
    const previousY = p.y;
    p.vy += 1900 * STEP;
    p.y += p.vy * STEP;
    const ground = this.floor.find(([left, right]) => p.x > left && p.x < right);
    p.grounded = Boolean(ground && previousY <= GROUND && p.y >= GROUND && p.vy >= 0);
    if (p.grounded) {
      p.y = GROUND;
      p.vy = 0;
      if (p.x > ground[0] + 30 && p.x < ground[1] - 25) {
        this.checkpoint = Math.max(this.checkpoint, ground[0] + 30);
      }
    }
    p.invincible = Math.max(0, p.invincible - STEP);
    if (p.y > VIEW_HEIGHT + 48) {
      this.damage(true);
      if (this.mode !== "play") return;
      Object.assign(p, { x: this.checkpoint, y: GROUND, vy: 0, grounded: true });
      this.shots = this.shots.filter(shot => shot.friendly);
    }
    p.fire -= STEP;
    if ((keys.has("KeyJ") || keys.has("KeyX")) && p.fire <= 0) {
      p.fire = 0.16;
      this.shots.push({ x: p.x + p.facing * 22, y: p.y - 28, vx: p.facing * 850,
        vy: 0, friendly: true, life: 0.69, r: 4 });
    }
    this.updateUnits();
    this.updateShots();
    this.sparks = this.sparks.filter(spark => {
      spark.life -= STEP;
      spark.x += spark.vx * STEP;
      spark.y += spark.vy * STEP;
      return spark.life > 0;
    });
    this.camera = clamp(p.x - VIEW_WIDTH * 0.36, 0, this.stage.width - VIEW_WIDTH);
    if (this.mode === "play" && this.guardian.hp === 0 && p.grounded && p.x >= this.exit) {
      this.mode = this.index === STAGES.length - 1 ? "victory" : "clear";
    }
  }

  updateUnits() {
    const p = this.player;
    for (const unit of this.units) {
      if (unit.hp <= 0) continue;
      unit.flash = Math.max(0, unit.flash - STEP);
      unit.x += unit.direction * unit.speed * STEP;
      if (unit.speed && (unit.x <= unit.left || unit.x >= unit.right)) {
        unit.x = clamp(unit.x, unit.left, unit.right);
        unit.direction *= -1;
      }
      if (unit.type === "orb") unit.y = 413 + Math.sin(this.time * 2.8 + unit.phase) * 18;
      if (overlaps(p, unit)) this.damage();
      const dx = p.x - unit.x;
      const dy = p.y - p.h / 2 - (unit.y - unit.h / 2);
      if (Math.abs(dx) > 500 || Math.abs(dy) > 240) continue;
      unit.fire -= STEP;
      if (unit.fire > 0) continue;
      unit.fire = unit.interval;
      const angle = Math.atan2(dy, dx);
      const spread = unit.type === "core" ? [-0.26, 0, 0.26] : [0];
      for (const offset of spread) {
        const vx = Math.cos(angle + offset);
        const vy = Math.sin(angle + offset);
        this.shots.push({ x: unit.x + vx * (unit.w / 2 + 5), y: unit.y - unit.h / 2 + vy * 12,
          vx: vx * 350, vy: vy * 350, friendly: false, life: 1.8, r: 5 });
      }
    }
  }

  updateShots() {
    const p = this.player;
    this.shots = this.shots.filter(shot => {
      shot.life -= STEP;
      shot.x += shot.vx * STEP;
      shot.y += shot.vy * STEP;
      if (shot.life <= 0 || shot.x < 0 || shot.x > this.stage.width || shot.y > VIEW_HEIGHT) return false;
      const body = { x: shot.x, y: shot.y + shot.r, w: shot.r * 2, h: shot.r * 2 };
      if (shot.friendly) {
        const hit = this.units.find(unit => unit.hp > 0 && overlaps(unit, body));
        if (hit) {
          hit.hp -= 1;
          hit.flash = 0.1;
          this.burst(shot.x, shot.y, this.stage.neon, hit.hp ? 4 : 16);
          return false;
        }
      } else if (overlaps(p, body)) {
        this.damage();
        return false;
      }
      return true;
    });
  }

  damage(fall = false) {
    const p = this.player;
    if (this.mode !== "play" || (p.invincible && !fall)) return;
    p.shield -= 1;
    p.invincible = 1.35;
    this.burst(p.x, p.y - 22, "#fc807f", 10);
    if (p.shield <= 0) this.mode = "down";
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = i * 2.4;
      const speed = 42 + (i % 5) * 45;
      this.sparks.push({ x, y, color, life: 0.18 + (i % 4) * 0.065,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
    }
  }
}
