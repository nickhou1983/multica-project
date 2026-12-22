import './style.css';
import { createGame, loadLevel } from './game.js';

const byId = (id) => document.getElementById(id);
const viewport = byId('viewport');
const overlay = byId('overlay');
const heading = byId('heading');
const message = byId('message');
const progress = byId('progress');
const primary = byId('primary');
const secondary = byId('secondary');
const hud = byId('hud');
const targets = byId('targets');
const health = byId('health');
const healthBar = byId('health-bar');
const ammo = byId('ammo');
const reticle = byId('reticle');
const impact = byId('impact');
const directions = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
const screens = {
  title: ['霓虹中继', '沿中继巷前进，清除 3 台失控巡逻机。', '开始游戏'],
  loading: ['正在加载', '', null],
  ready: ['接入中继巷', 'WASD 移动，鼠标瞄准，左键发射，R 充能，Esc 或 P 暂停。点击下方按钮捕获鼠标。', '进入关卡', '返回标题'],
  paused: ['已暂停', '生命值、位置和任务进度已保留。', '继续游戏', '返回标题'],
  error: ['加载失败', '', '重试加载', '返回标题'],
  win: ['任务完成', '3 台巡逻机全部离线，中继巷已解封。', '重玩关卡', '返回标题'],
  dead: ['任务失败', '生命值已归零。重试将从出生点重新开始。', '重新开始关卡', '返回标题'],
};

let screen = 'title';
let game;
let lockPending = false;
let lastFrame;

function show(next, detail) {
  screen = next;
  overlay.hidden = next === 'playing';
  hud.hidden = next !== 'playing';
  if (next === 'playing') {
    updateHud();
    return;
  }
  const [title, copy, action, back] = screens[next];
  overlay.dataset.state = next;
  heading.textContent = title;
  message.textContent = detail ?? copy;
  primary.hidden = !action;
  primary.disabled = false;
  primary.textContent = action ?? '';
  secondary.hidden = !back;
  secondary.textContent = back ?? '';
  progress.hidden = next !== 'loading';
  heading.focus();
}

function updateHud() {
  const s = game.state;
  targets.value = `${s.down} / ${s.total}`;
  health.value = s.health;
  healthBar.max = s.maxHealth;
  healthBar.value = s.health;
  ammo.value = s.reload ? '充能中…' : `${s.ammo} / ${s.magazine}`;
  reticle.classList.toggle('hit', s.hit > 0);
  impact.style.opacity = s.hurt / 0.32;
}

function releaseInput() {
  lockPending = false;
  game?.clearInput();
  if (game && document.pointerLockElement === game.canvas) document.exitPointerLock();
}

function discardGame() {
  releaseInput();
  game?.dispose();
  game = undefined;
}

function showError(error) {
  console.error(error);
  discardGame();
  show('error', error instanceof SyntaxError ? '关卡配置格式无效。' :
    (error instanceof Error ? error.message : '无法加载关卡，请重试。'));
}

const paint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

async function load() {
  discardGame();
  show('loading', '1 / 3 · 正在读取关卡配置…');
  progress.value = 1;
  try {
    const level = await loadLevel();
    message.textContent = '2 / 3 · 正在生成街区和巡逻机…';
    progress.value = 2;
    await paint();
    game = createGame(viewport, level, () => {
      showError(new Error('WebGL 2 渲染已中断。请重试加载关卡。'));
    });
    progress.value = 3;
    message.textContent = '3 / 3 · 关卡已就绪';
    await paint();
    if (screen === 'loading') show('ready');
  } catch (error) {
    showError(error);
  }
}

function pause() {
  if (screen !== 'playing') return;
  show('paused');
  releaseInput();
}

function lockFailed(error) {
  if (!lockPending) return;
  if (error) console.warn('Pointer lock failed', error);
  lockPending = false;
  primary.disabled = false;
  message.textContent = '无法捕获鼠标。请确认浏览器页面处于前台，然后再试一次。';
}

primary.addEventListener('click', () => {
  if (screen === 'ready' || screen === 'paused') {
    lockPending = true;
    primary.disabled = true;
    try {
      game.canvas.requestPointerLock()?.catch(lockFailed);
    } catch (error) {
      lockFailed(error);
    }
  } else if (['title', 'dead', 'win', 'error'].includes(screen)) {
    load();
  }
});

secondary.addEventListener('click', () => {
  discardGame();
  show('title');
});

document.addEventListener('pointerlockchange', () => {
  if (game && document.pointerLockElement === game.canvas) {
    if (lockPending && (screen === 'ready' || screen === 'paused')) {
      lockPending = false;
      lastFrame = undefined;
      show('playing');
    } else {
      document.exitPointerLock();
    }
  } else {
    pause();
  }
});
document.addEventListener('pointerlockerror', () => lockFailed());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('blur', pause);
window.addEventListener('resize', () => {
  if (!game) return;
  game.resize();
  game.render();
});

document.addEventListener('keydown', (event) => {
  if (screen !== 'playing') return;
  if (directions.has(event.code)) {
    event.preventDefault();
    game.controls.add(event.code);
  } else if (event.code === 'KeyR') game.reload();
  else if (event.code === 'KeyP' || event.code === 'Escape') pause();
});
document.addEventListener('keyup', (event) => game?.controls.delete(event.code));
document.addEventListener('mousemove', (event) => {
  if (screen === 'playing') game.look(event.movementX, event.movementY);
});
document.addEventListener('mousedown', (event) => {
  if (screen === 'playing' && event.button === 0) game.setTrigger(true);
});
document.addEventListener('mouseup', (event) => {
  if (screen === 'playing' && event.button === 0) game.setTrigger(false);
});

function frame(now) {
  if (screen === 'playing') {
    let remaining = lastFrame === undefined ? 0 : Math.min((now - lastFrame) / 1000, 1);
    lastFrame = now;
    while (remaining > 0 && !game.state.result) {
      const step = Math.min(remaining, 1 / 60);
      game.update(step);
      remaining -= step;
    }
    game.render();
    updateHud();
    if (game.state.result) {
      show(game.state.result);
      releaseInput();
    }
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
