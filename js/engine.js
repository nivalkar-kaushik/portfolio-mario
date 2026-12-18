/*
 * Shared platform-game engine. Each section on the page is one stage: two canvases,
 * a player, solid blocks and particles. Positions are in art pixels; one art pixel
 * is --px CSS pixels, read from the section's styles.
 */
(() => {
  "use strict";

  const sprites = window.PixelSprites;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const STEP = 1 / 60;
  const GRAVITY = 900;
  const JUMP_SPEED = 342; // peaks at about 62 art pixels, enough to land on the blocks
  const JUMP_CUT = 130;
  const RUN_SPEED = 115;
  const RUN_ACCEL = 620;
  const POWER_JUMP_SPEED = 400; // peaks at about 88 art pixels
  const POWER_RUN_SPEED = 165;
  const POWER_UP_TIME = .9; // the player stands still while changing
  const POWER_TIME = 15;    // seconds the power-up lasts
  const POWER_WARNING = 3;  // the look blinks for the last seconds
  const COYOTE_TIME = .08;
  const JUMP_BUFFER = .12;
  const WARP_TIME = .55;
  const WATER_SPEED = 72; // walking speed under water
  const SINK_SPEED = 58;  // fastest fall under water

  const held = { left: false, right: false, jump: false };
  const running = []; // stages on screen, oldest first
  let active = null;  // the newest of them, which gets the keyboard
  let powerLeft = 0;  // seconds left of the Claude Code power-up, shown in every level

  const isPowered = () => powerLeft > 0;

  const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  /* Move one axis at a time. Returns the wall and the ceiling block that were hit. */
  function move(body, solids, dt) {
    let wall = null;
    let ceiling = null;
    let ceilingOverlap = 0;

    body.x += body.vx * dt;
    for (const solid of solids) {
      if (!overlaps(body, solid)) continue;
      body.x = body.vx > 0 ? solid.x - body.w : solid.x + solid.w;
      wall = solid;
    }

    body.vy += GRAVITY * dt;
    body.y += body.vy * dt;
    body.grounded = false;
    const rising = body.vy < 0;
    for (const solid of solids) {
      if (!overlaps(body, solid)) continue;
      if (rising) {
        const shared = Math.min(body.x + body.w, solid.x + solid.w) - Math.max(body.x, solid.x);
        if (shared > ceilingOverlap) { ceiling = solid; ceilingOverlap = shared; }
      } else {
        body.y = solid.y - body.h;
        body.vy = 0;
        body.grounded = true;
      }
    }
    if (ceiling) {
      body.y = ceiling.y + ceiling.h;
      body.vy = 0;
    }
    return { wall, ceiling };
  }

  /*
   * Options:
   *   root, back, front   section and its two canvases
   *   threshold           share of the section that must be visible for the stage to run
   *   boost               the power-up also makes the player faster and jump higher here
   *   build(stage, size)  sets stage.solids, stage.pipe and the rest of the world; runs on resize
   *   hit(solid)          the player's head hit a solid
   *   enter()             the player has gone into stage.pipe
   *   start()             the stage came on screen
   *   tick(dt)            extra updates
   *   splash()            the player fell into the water
   *   paintBack(ctx), paintFront(ctx)   drawing behind and in front of the page text;
   *                       the player and particles are drawn after paintFront
   *
   * build() may set stage.water to the y of a water surface. Below it the player sinks slowly and
   * walks slower, and jumps as on land. stage.frozen holds the player still and ignores keys.
   */
  function createStage(options) {
    const { root, back, front } = options;
    const backCtx = back.getContext("2d");
    const frontCtx = front.getContext("2d");
    const player = {
      x: 12, y: 0, w: 10, h: 24, vx: 0, vy: 0,
      facing: 1, grounded: true, coyote: 0, buffer: 0, travel: 0, warp: null, pose: null, inWater: false,
      changing: 0,
    };
    const stage = {
      player, particles: [], solids: [], pipe: null, width: 0, height: 0, clock: 0,
      playable: true, water: null, frozen: false, onPipe, warpOut, press, sparkle, popCoin, powerUp, rebuild,
    };

    /* ---------- Size ---------- */

    function rebuild() {
      const style = getComputedStyle(root);
      const read = (name) => Number(style.getPropertyValue(name));
      const px = read("--px");
      const bounds = root.getBoundingClientRect();
      const previousWidth = stage.width;
      stage.width = Math.ceil(bounds.width / px);
      stage.height = Math.ceil(bounds.height / px);
      for (const layer of [back, front]) {
        layer.width = stage.width;
        layer.height = stage.height;
        layer.style.width = `${stage.width * px}px`;
        layer.style.height = `${stage.height * px}px`;
      }
      // The canvases are anchored to the bottom of the section, so y is measured from there
      const measure = (el) => {
        const box = el.getBoundingClientRect();
        return {
          x: Math.round((box.left - bounds.left) / px),
          y: Math.round(stage.height - (bounds.bottom - box.top) / px),
          w: Math.round(box.width / px),
          h: Math.round(box.height / px),
        };
      };
      stage.groundY = stage.height - read("--ground");
      stage.particles = [];
      const scale = previousWidth ? stage.width / previousWidth : 1;
      player.x = Math.min(player.x * scale, stage.width - player.w);
      player.y = stage.groundY - player.h;
      player.vx = player.vy = 0;
      player.warp = null;
      options.build(stage, { read, measure });
      // Resizing clears the canvases, and the loop may be paused
      draw();
    }

    /* ---------- Player ---------- */

    function updatePlayer(dt) {
      const direction = stage.playable && active === stage ? Number(held.right) - Number(held.left) : 0;
      const change = RUN_ACCEL * dt;
      const boosted = isPowered() && options.boost;
      const speed = player.inWater ? WATER_SPEED : boosted ? POWER_RUN_SPEED : RUN_SPEED;
      player.vx += Math.max(-change, Math.min(change, direction * speed - player.vx));
      if (direction) {
        player.facing = direction;
        player.pose = null;
      }

      player.coyote = player.grounded ? COYOTE_TIME : player.coyote - dt;
      player.buffer -= dt;
      if (player.buffer > 0 && player.coyote > 0) {
        player.vy = -(boosted ? POWER_JUMP_SPEED : JUMP_SPEED);
        player.buffer = player.coyote = 0;
        player.pose = null;
      }
      if (!held.jump && player.vy < -JUMP_CUT) player.vy = -JUMP_CUT;
      if (player.inWater) player.vy = Math.min(player.vy, SINK_SPEED);

      const { wall, ceiling } = move(player, stage.solids, dt);
      if (wall) player.vx = 0;
      if (ceiling) options.hit(ceiling);

      const maxX = stage.width - player.w;
      if (player.x < 0 || player.x > maxX) {
        player.x = Math.max(0, Math.min(maxX, player.x));
        player.vx = 0;
      }
      player.travel += Math.abs(player.vx) * dt;

      const inWater = stage.water !== null && player.y + player.h / 2 > stage.water;
      if (inWater && !player.inWater) options.splash?.();
      player.inWater = inWater;
    }

    /* ---------- Pipes. A pipe with `hanging` set comes down from the ceiling. ---------- */

    function onPipe() {
      const { pipe } = stage;
      if (!pipe || player.warp || !player.grounded || Math.abs(player.y + player.h - pipe.y) > 1) return false;
      const center = player.x + player.w / 2;
      return center > pipe.x && center < pipe.x + pipe.w;
    }

    function placeInPipe(pipe, phase, depth) {
      player.vx = player.vy = 0;
      player.pose = null;
      player.inWater = false;
      player.x = pipe.x + (pipe.w - player.w) / 2;
      player.warp = { pipe, phase, depth };
    }

    /* Hide the player in a pipe. They come out when the stage starts, or right away if it is running. */
    function warpOut(pipe) {
      placeInPipe(pipe, frame ? "out" : "inside", 1);
    }

    function updateWarp(dt) {
      const { warp } = player;
      const { pipe } = warp;
      if (warp.phase === "in") {
        warp.depth = Math.min(1, warp.depth + dt / WARP_TIME);
        if (warp.depth === 1) {
          warp.phase = "inside";
          options.enter?.();
        }
      } else if (warp.phase === "out") {
        warp.depth = Math.max(0, warp.depth - dt / WARP_TIME);
      }
      player.y = pipe.hanging ? pipe.y + pipe.h - player.h * warp.depth : pipe.y - player.h * (1 - warp.depth);
      if (warp.phase === "out" && warp.depth === 0) {
        player.warp = null;
        player.grounded = !pipe.hanging;
      }
    }

    function leavePipe() {
      if (player.warp?.phase === "inside") player.warp.phase = "out";
    }

    /* ---------- Power-up ---------- */

    function powerUp() {
      powerLeft = POWER_TIME;
      player.changing = reducedMotion.matches ? 0 : POWER_UP_TIME;
    }

    /* Golden sparks rising off the powered-up player */
    let sparkTimer = 0;
    function updatePower(dt) {
      if (player.changing) player.changing = Math.max(0, player.changing - dt);
      else if (active === stage) powerLeft = Math.max(0, powerLeft - dt); // two stages can run at once
      sparkTimer -= dt;
      if (!isPowered() || player.warp || reducedMotion.matches || sparkTimer > 0) return;
      sparkTimer = player.changing ? .03 : .14;
      stage.particles.push({
        color: Math.random() < .5 ? "#ffd43b" : "#fff3a6",
        x: player.x - 4 + Math.random() * (player.w + 8), y: player.y + 4 + Math.random() * 18,
        vx: 0, vy: -35, gravity: -60, life: .5,
      });
    }

    /* ---------- Particles ---------- */

    function sparkle(x, y, color) {
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        stage.particles.push({ color, x, y, vx: Math.cos(angle) * 60, vy: Math.sin(angle) * 60, gravity: 60, life: .45 });
      }
    }

    function popCoin(block) {
      stage.particles.push({
        art: sprites.coin, x: block.x + block.w / 2 - 5, y: block.y - 12, vx: 0, vy: -170, gravity: 520, life: .6,
      });
    }

    /* ---------- Update and draw ---------- */

    function update(dt) {
      stage.clock += dt;
      if (player.warp) updateWarp(dt);
      else if (!stage.frozen && !player.changing) updatePlayer(dt);
      updatePower(dt);
      options.tick?.(dt);
      for (const p of stage.particles) {
        p.life -= dt;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      stage.particles = stage.particles.filter((p) => p.life > 0);
    }

    function drawPlayer() {
      const { warp } = player;
      if (warp?.phase === "inside") return;
      let art = player.pose ?? sprites.idle;
      if (!player.grounded || warp?.pipe.hanging) art = sprites.jump;
      else if (Math.abs(player.vx) > 8) art = sprites.run[Math.floor(player.travel / 9) % 2];
      // Centred on the player's box with the soles on its lower edge; the hair may reach above the box
      const left = Math.round(player.x + (player.w - sprites.idle.width) / 2);
      const top = Math.round(player.y) + player.h + 1 - art.height;
      frontCtx.save();
      if (warp) {
        const mouth = warp.pipe.hanging ? warp.pipe.y + warp.pipe.h : warp.pipe.y + 1;
        frontCtx.beginPath();
        if (warp.pipe.hanging) frontCtx.rect(0, mouth, stage.width, stage.height);
        else frontCtx.rect(0, 0, stage.width, mouth);
        frontCtx.clip();
      }
      if (player.facing < 0) {
        frontCtx.translate(left * 2 + sprites.idle.width, 0);
        frontCtx.scale(-1, 1);
      }
      // The normal and the powered-up look take turns while changing and when the power is running out
      const runningOut = powerLeft < POWER_WARNING && !reducedMotion.matches;
      const blink = player.changing || (runningOut ? powerLeft : 0);
      const strong = isPowered() && Math.floor(blink * 6) % 2 === 0 ? sprites.powered.get(art) : null;
      if (strong) {
        const frame = reducedMotion.matches ? 0 : Math.floor(stage.clock * 3) % 2;
        frontCtx.drawImage(strong.frames[frame], left - strong.left, top - strong.above);
      } else {
        frontCtx.drawImage(art, left, top);
      }
      frontCtx.restore();
    }

    function draw() {
      backCtx.clearRect(0, 0, stage.width, stage.height);
      frontCtx.clearRect(0, 0, stage.width, stage.height);
      options.paintBack(backCtx);
      options.paintFront(frontCtx);
      drawPlayer();
      for (const p of stage.particles) {
        if (p.art) {
          frontCtx.drawImage(p.art, Math.round(p.x), Math.round(p.y));
        } else {
          frontCtx.fillStyle = p.color;
          frontCtx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        }
      }
    }

    /* ---------- Loop: runs, and takes over the keyboard, only while the section is on screen ---------- */

    let frame = 0;
    let lastTime = 0;
    let pending = 0;

    function loop(time) {
      pending += Math.max(0, Math.min(.1, (time - lastTime) / 1000));
      lastTime = time;
      while (pending >= STEP) {
        update(STEP);
        pending -= STEP;
      }
      draw();
      frame = requestAnimationFrame(loop);
    }

    function start() {
      if (frame) return;
      releaseAll();
      running.push(stage);
      active = stage;
      options.start?.();
      leavePipe();
      lastTime = performance.now();
      frame = requestAnimationFrame(loop);
    }

    function stop() {
      if (!frame) return;
      cancelAnimationFrame(frame);
      frame = 0;
      running.splice(running.indexOf(stage), 1);
      if (active !== stage) return;
      active = running.at(-1) ?? null;
      releaseAll();
    }

    function press(action) {
      leavePipe();
      if (action === "down") {
        if (onPipe()) placeInPipe(stage.pipe, "in", 0);
        return;
      }
      if (action === "jump" && !held.jump) player.buffer = JUMP_BUFFER;
      held[action] = true;
    }

    document.fonts.ready.then(() => {
      rebuild();
      const resizeObserver = new ResizeObserver(rebuild);
      for (const el of [root, ...(options.watch ?? [])]) resizeObserver.observe(el);
      new IntersectionObserver(
        (entries) => (entries.at(-1).isIntersecting ? start() : stop()),
        { threshold: options.threshold },
      ).observe(root);
    });

    return stage;
  }

  /* ---------- Input, sent to the stage on screen ---------- */

  const KEYS = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "jump", KeyW: "jump", Space: "jump",
    ArrowDown: "down", KeyS: "down",
  };

  function releaseAll() {
    held.left = held.right = held.jump = false;
  }

  addEventListener("keydown", (event) => {
    const action = KEYS[event.code];
    if (!action || !active?.playable || active.frozen || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest?.("input, textarea, select, button, [contenteditable]")) return;
    // Down scrolls the page as usual unless the character is on a pipe
    if (action === "down" && !active.onPipe()) return;
    event.preventDefault();
    active.press(action);
  });

  addEventListener("keyup", (event) => {
    const action = KEYS[event.code];
    if (action) held[action] = false;
  });

  addEventListener("blur", releaseAll);

  for (const button of document.querySelectorAll("[data-press]")) {
    const action = button.dataset.press;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      if (active?.playable && !active.frozen) active.press(action);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(type, () => { held[action] = false; });
    }
    button.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  /* ---------- Shared drawing ---------- */

  /* Pointer arrow whose tip is at the top, or at the bottom when `pointsDown` is set */
  function drawArrow(ctx, x, y, pointsDown) {
    const row = (i) => (pointsDown ? y + 9 - i : y + i);
    const paint = (color, grow) => {
      ctx.fillStyle = color;
      for (let i = 0; i < 10; i++) {
        const half = i < 5 ? i : 1;
        ctx.fillRect(x - half - grow, row(i) - grow, half * 2 + 1 + grow * 2, 1 + grow * 2);
      }
    };
    paint("#0b1f4d", 1);
    paint("#ffffff", 0);
  }

  /* Bump a page element the way a hit block moves */
  function bumpElement(el, distance) {
    if (reducedMotion.matches) return;
    el.animate(
      [{ transform: "none" }, { transform: `translateY(-${distance}px)` }, { transform: "none" }],
      { duration: 180, easing: "ease-out" },
    );
  }

  window.PixelEngine = { KEYS, isPowered, createStage, move, overlaps, drawArrow, bumpElement, reducedMotion };
})();
