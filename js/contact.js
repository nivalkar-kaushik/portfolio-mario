/*
 * World 1-4: contact, the last level. The three links are solid blocks that open only by click, tap or Enter, never by a jump.
 * Touching the flagpole starts the finish: slide down while the flag goes up, walk into the castle,
 * fireworks. It ends with "contact:warp" on document, and "projects:warp" from js/projects.js brings the character in.
 * Below 1000px wide the links are a plain column and the character only stands by the castle.
 */
(() => {
  "use strict";

  const sprites = window.PixelSprites;
  const night = window.PixelNight;
  const { TILE } = window.PixelScenery;
  const { createStage, drawArrow, reducedMotion } = window.PixelEngine;

  const section = document.querySelector("[data-contact]");
  const links = [...section.querySelectorAll("[data-reach]")];
  const notice = section.querySelector("[data-notice]");

  const POLE_H = 132;
  const FLAG_H = 14;
  const SLIDE_SPEED = 85;
  const WALK_SPEED = 62;
  const FIREWORK_GAP = .45;
  const FIREWORK_COLORS = ["#ffd75e", "#ff6f91", "#7ce0ff", "#9dffb0", "#ffffff"];

  let world = null;
  let finish = null;   // { phase, time, shots, burst } while the character is out of the visitor's hands
  let raised = 0;      // height of the flag, 0 to 1
  let finished = false;

  const stage = createStage({
    root: section,
    back: section.querySelector("[data-layer-back]"),
    front: section.querySelector("[data-layer-front]"),
    watch: links,
    threshold: .5,
    build,
    hit() {}, // a jump into a block stops there and does nothing else
    tick,
    paintBack,
    paintFront,
  });
  const { player } = stage;

  /* ---------- World ---------- */

  function build({ width, height, groundY }, { read, measure }) {
    const playable = read("--playable") === 1;
    const castleX = width - night.CASTLE_W - 4;
    const pole = { x: castleX - 32, top: groundY - POLE_H, base: groundY };
    const steps = playable ? [1, 2, 3].map((rise, i) => ({
      x: pole.x - 26 - (3 - i) * TILE, y: groundY - rise * TILE, w: TILE, h: rise * TILE,
    })) : [];

    world = { width, height, groundY, castleX, doorX: castleX + night.DOOR, pole, steps };
    world.still = night.paintStill(world);

    stage.playable = playable;
    stage.solids = [
      { x: -TILE, y: groundY, w: width + TILE * 2, h: height },
      ...steps,
      ...(playable ? links.map(measure) : []),
    ];
    // A resize during the finish gives the character back to the visitor
    restart();
    player.x = playable ? 14 : Math.max(4, pole.x - 30);
  }

  function restart() {
    finish = null;
    raised = 0;
    stage.frozen = false;
    player.warp = null;
    player.pose = null;
    player.facing = 1;
    player.vx = player.vy = 0;
    player.x = 14;
    player.y = world.groundY - player.h;
    player.grounded = true;
  }

  /* ---------- Finish ---------- */

  function grabPole() {
    const { pole } = world;
    finished = true;
    say("Thanks for playing!");
    player.vx = player.vy = 0;
    player.facing = 1;
    player.grounded = true;
    player.x = pole.x - player.w;
    if (reducedMotion.matches) {
      raised = 1;
      player.y = pole.base - player.h;
      player.pose = sprites.thumb;
      finish = { phase: "still" };
      return;
    }
    const height = Math.max(0, (pole.base - player.y - player.h) / (POLE_H - player.h));
    stage.frozen = true;
    player.pose = sprites.jump;
    finish = { phase: "slide", time: 0, shots: 3 + Math.round(Math.min(1, height) * 4), burst: 0 };
  }

  const PHASES = {
    slide(dt) {
      const floor = world.pole.base - player.h;
      player.y = Math.min(floor, player.y + SLIDE_SPEED * dt);
      raised = Math.min(1, raised + dt / .9);
      if (player.y === floor && raised === 1) next("cheer");
    },
    cheer() {
      player.pose = sprites.thumb;
      if (finish.time > .7) next("walk");
    },
    walk(dt) {
      player.pose = null;
      player.vx = WALK_SPEED; // picks the running sprites; the engine does not move a frozen player
      player.travel += WALK_SPEED * dt;
      player.x += WALK_SPEED * dt;
      if (player.x + player.w / 2 < world.doorX) return;
      player.vx = 0;
      // Out of sight, the way a player inside a pipe is
      player.warp = { pipe: { x: player.x, y: world.groundY, w: player.w, h: 0 }, phase: "inside", depth: 1 };
      next("fireworks");
    },
    fireworks() {
      if (finish.burst < finish.shots && finish.time > finish.burst * FIREWORK_GAP) {
        firework(finish.burst);
        finish.burst += 1;
      }
      if (finish.time > finish.shots * FIREWORK_GAP + 1.4) {
        restart();
        document.dispatchEvent(new CustomEvent("contact:warp"));
      }
    },
  };

  function next(phase) {
    finish.phase = phase;
    finish.time = 0;
  }

  function firework(i) {
    const x = world.width * [.8, .62, .9, .3, .72, .18, .5][i % 7];
    const y = world.height * [.3, .42, .22, .4, .2, .5, .44][i % 7];
    const color = FIREWORK_COLORS[i % FIREWORK_COLORS.length];
    for (let ring = 1; ring <= 3; ring++) {
      const rays = ring * 8;
      for (let ray = 0; ray < rays; ray++) {
        const angle = (ray / rays) * Math.PI * 2 + ring * .2;
        stage.particles.push({
          color: ring === 1 ? "#ffffff" : color, x, y,
          vx: Math.cos(angle) * ring * 24, vy: Math.sin(angle) * ring * 24, gravity: 34, life: .75 + ring * .14,
        });
      }
    }
  }

  function tick(dt) {
    if (finish) {
      finish.time += dt;
      PHASES[finish.phase]?.(dt);
    } else if (stage.playable && !player.warp && player.x + player.w >= world.pole.x && player.x < world.pole.x + 6) {
      grabPole();
    }
  }

  document.addEventListener("projects:warp", () => {
    restart();
    section.scrollIntoView();
  });

  /* ---------- Links ---------- */

  let noticeTimer = 0;
  function say(text) {
    notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ""; }, 4000);
  }

  for (const link of links) {
    // Many computers have no mail app set up, so the address is copied as well
    link.addEventListener("click", () => {
      if (!link.dataset.copy) return;
      navigator.clipboard?.writeText(link.dataset.copy).then(() => say("Email address copied"), () => {});
    });
  }

  for (const link of section.querySelectorAll("a")) {
    link.addEventListener("keydown", (event) => { if (event.code === "Space") event.stopPropagation(); });
    link.addEventListener("click", (event) => { if (event.detail > 0) link.blur(); });
  }

  /* ---------- Drawing ---------- */

  section.querySelectorAll("[data-star]").forEach(window.PixelArt.paintStar);

  function paintBack(ctx) {
    const time = reducedMotion.matches ? 0 : stage.clock;
    const { pole } = world;
    ctx.drawImage(world.still, 0, 0);
    night.paintMoving(ctx, world, time);
    night.paintPole(ctx, pole);
    const low = pole.base - 12 - FLAG_H;
    night.paintFlag(ctx, pole.x, Math.round(low + (pole.top + 4 - low) * raised), time);
  }

  function paintFront(ctx) {
    if (!stage.playable || finished) return;
    const bob = reducedMotion.matches ? 0 : Math.round(Math.sin(stage.clock * 5));
    drawArrow(ctx, world.pole.x, world.pole.top - 23 - bob, true);
  }
})();
