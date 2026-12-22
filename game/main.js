"use strict";

{
  const game = new Game();
  const input = { keys: new Set(), jump: false };
  const byId = id => document.getElementById(id);
  const screen = byId("screen");
  const renderer = new Renderer(screen);
  const hud = byId("hud");
  const health = byId("health");
  const objective = byId("objective");
  const overlay = byId("overlay");
  const primary = byId("primary");
  const secondary = byId("secondary");
  const pause = byId("pause");
  const controls = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "KeyA", "KeyD", "KeyW",
    "Space", "KeyJ", "KeyX"]);
  const jumpKeys = new Set(["ArrowUp", "KeyW", "Space"]);
  let shownMode;

  function show() {
    if (game.mode !== shownMode) {
      shownMode = game.mode;
      clearInput(input);
      hud.hidden = game.mode !== "play" && game.mode !== "pause";
      overlay.hidden = game.mode === "play";
      pause.disabled = hud.hidden;
      pause.textContent = game.mode === "pause" ? "继续" : "暂停";
      secondary.hidden = game.mode === "title" || game.mode === "victory";
      const stageName = game.stage.name;
      const panels = {
        title: ["公元 2500 年", "余光协议",
          "城市被离线防卫网封锁。维修信使弧灯要穿过七个街区，将晨光信标送回城市中枢。", "开始行动"],
        pause: [stageName, "行动暂停", "继续后从原地接着行动。", "继续行动"],
        down: [stageName, "信号中断", "护盾耗尽。重新整备后可从本关开头再试。", "重试本关"],
        clear: [stageName, "街区已解锁", "信标还在发光，前往下一个街区。", "进入下一关"],
        victory: ["07 / 07", "晨光已送达", "七个街区全部解锁。弧灯重新点亮了城市。", "再次行动"],
      };
      if (game.mode === "play") {
        byId("stage").textContent = `${String(game.index + 1).padStart(2, "0")} / 07 · ${stageName}`;
        screen.focus({ preventScroll: true });
      } else {
        const [kicker, title, message, label] = panels[game.mode];
        byId("kicker").textContent = kicker;
        byId("title").textContent = title;
        byId("message").textContent = message;
        primary.textContent = label;
        primary.focus({ preventScroll: true });
      }
    }
    if (!hud.hidden) {
      const shield = game.player.shield;
      const marks = "◆".repeat(shield) + "◇".repeat(MAX_SHIELD - shield);
      if (health.textContent !== marks) {
        health.textContent = marks;
        health.setAttribute("aria-label", `护盾 ${shield} / ${MAX_SHIELD}`);
      }
      const goal = game.guardian.hp > 0 ? "击败守门机，解锁出口" : "出口已解锁 →";
      if (objective.textContent !== goal) objective.textContent = goal;
    }
  }

  function togglePause() {
    if (game.mode === "play") game.mode = "pause";
    else if (game.mode === "pause") game.mode = "play";
    show();
  }

  primary.addEventListener("click", () => {
    switch (game.mode) {
      case "title":
      case "victory": game.load(0); break;
      case "clear": game.load(game.index + 1); break;
      case "down": game.load(game.index); break;
      case "pause": togglePause(); return;
    }
    show();
  });
  secondary.addEventListener("click", () => {
    game.load(0);
    game.mode = "title";
    show();
  });
  pause.addEventListener("click", togglePause);
  window.addEventListener("keydown", event => {
    if (event.code === "Escape" && (game.mode === "play" || game.mode === "pause")) {
      event.preventDefault();
      if (!event.repeat) togglePause();
    } else if (game.mode === "play" && controls.has(event.code) && event.target.tagName !== "BUTTON") {
      event.preventDefault();
      if (!event.repeat && jumpKeys.has(event.code)) input.jump = true;
      input.keys.add(event.code);
    }
  });
  window.addEventListener("keyup", event => input.keys.delete(event.code));
  window.addEventListener("blur", () => {
    if (game.mode === "play") togglePause();
  });

  let previous;
  let accumulated = 0;
  function frame(timestamp) {
    if (game.mode === "play") {
      accumulated += Math.min((timestamp - (previous ?? timestamp)) / 1000, 0.05);
      while (accumulated >= STEP) {
        game.tick(input);
        accumulated -= STEP;
      }
    } else {
      accumulated = 0;
    }
    previous = timestamp;
    renderer.draw(game);
    show();
    requestAnimationFrame(frame);
  }

  screen.tabIndex = -1;
  show();
  requestAnimationFrame(frame);
}
