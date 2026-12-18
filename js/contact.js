/*
 * World 1-4: contact, the last level. The three links are solid blocks that open only by click, tap or Enter, never by a jump.
 * The character starts on a ledge on the left. Golden steps lead up a cliff to the castle; walking into the
 * door starts the finish: thumbs up, walk in, fireworks. It ends with "contact:warp" on
 * document, and "projects:warp" from js/projects.js brings the character in.
 * Below 1000px wide the links are a plain column and the character only stands by the steps.
 */
(() => {
  "use strict";

  const sprites = window.PixelSprites;
  const night = window.PixelNight;
  const { TILE } = window.PixelScenery;
  const { createStage, drawArrow, bumpElement, reducedMotion } = window.PixelEngine;

  const section = document.querySelector("[data-contact]");
  const links = [...section.querySelectorAll("[data-reach]")];
  const notice = section.querySelector("[data-notice]");
  const mailStrip = section.querySelector(".mail");

  const LEDGE_H = 30;
  const CLIFF_H = 40;
  const STEP_RISES = [13, 26];
  const STEP_W = 12;
  const ROW_HALF = 46; // half the width of the 3 blocks and their gaps, from .reach in contact.css
  const WALK_SPEED = 62;
  const FIREWORK_GAP = .45;
  const FIREWORK_COLORS = ["#ffd75e", "#ff6f91", "#7ce0ff", "#9dffb0", "#ffffff"];

  let world = null;
  let finish = null;   // { phase, time, shots, burst } while the character is out of the visitor's hands
  let finished = false;

  const stage = createStage({
    root: section,
    back: section.querySelector("[data-layer-back]"),
    front: section.querySelector("[data-layer-front]"),
    watch: links,
    threshold: .5,
    build,
    hit,
    tick,
    paintBack,
    paintFront,
  });
  const { player } = stage;

  /* ---------- World ---------- */

  function build({ width, height, groundY }, { read, measure }) {
    const playable = read("--playable") === 1;
    // The castle shrinks on short worlds so it stays under the sign's level
    const cliffY = groundY - CLIFF_H;
    // On phones the links stack down the screen, so the castle also stays below the address strip
    const room = playable ? cliffY - 26 : cliffY - (measure(mailStrip).y + measure(mailStrip).h) - 6;
    const scale = Math.max(playable ? .5 : .3, Math.min(1, room / night.CASTLE_H));
    const castleW = Math.round(night.CASTLE_W * scale);
    const castleX = width - castleW - 8;
    const cliff = { x: castleX - 10, y: cliffY };
    cliff.w = width - cliff.x;
    const stepsX = cliff.x - STEP_RISES.length * STEP_W;
    const steps = STEP_RISES.map((rise, i) => ({ x: stepsX + i * STEP_W, y: groundY - rise, w: STEP_W, h: rise }));
    const ledge = { x: 0, y: groundY - LEDGE_H, w: Math.max(52, Math.min(90, Math.round(width * .2))) };

    // The contact blocks sit under the sign, in the middle of the screen, and never over the ledge or steps
    const start = ledge.w + 6;
    const finish = width - stepsX + 4;
    const mid = Math.max(start + ROW_HALF, Math.min(width / 2, width - finish - ROW_HALF));
    section.style.setProperty("--start", start);
    section.style.setProperty("--finish", finish);
    section.style.setProperty("--mid", Math.round(mid));

    // A row of bricks with a "?" block over the ledge, low enough to hit with a jump from it
    const rowY = ledge.y - 80;
    const blocks = playable
      ? [0, 1, 2].map((i) => ({ x: i * TILE, y: rowY, w: TILE, h: TILE, question: i === 2, used: false, bump: 0 }))
      : [];
    const coins = [
      { x: Math.round(width * .2), y: Math.round(groundY * .28) },
      { x: Math.round(width * .235), y: Math.round(groundY * .5) },
      { x: Math.round(width * .72), y: Math.round(groundY * .42) },
    ];

    world = {
      width, height, groundY, ledge, steps, cliff, castleX, scale, doorX: castleX + Math.round(night.DOOR * scale),
      blocks, coins, decor: playable,
    };
    world.still = night.paintStill(world);

    stage.playable = playable;
    stage.solids = [
      { x: -TILE, y: groundY, w: width + TILE * 2, h: height },
      { x: ledge.x - TILE, y: ledge.y, w: ledge.w + TILE, h: LEDGE_H },
      ...steps,
      { x: cliff.x, y: cliff.y, w: cliff.w + TILE, h: CLIFF_H },
      ...blocks,
      ...(playable ? links.map(measure) : []),
    ];
    // A resize during the finish gives the character back to the visitor
    restart();
    if (!playable) {
      player.x = Math.max(4, stepsX - 20);
      player.y = groundY - player.h;
    }
  }

  function restart() {
    finish = null;
    stage.frozen = false;
    player.warp = null;
    player.pose = null;
    player.facing = 1;
    player.vx = player.vy = 0;
    player.x = 14;
    player.y = world.ledge.y - player.h;
    player.grounded = true;
  }

  /* ---------- Blocks over the ledge ---------- */

  function hit(solid) {
    const block = world.blocks.find((b) => b === solid);
    if (!block) return; // a jump into a contact block stops there and does nothing else
    block.bump = 4;
    if (block.question && !block.used) {
      block.used = true;
      stage.popCoin(block);
    }
  }

  /* ---------- Finish ---------- */

  function reachDoor() {
    finished = true;
    say("Thanks for playing!");
    player.vx = player.vy = 0;
    player.facing = 1;
    if (reducedMotion.matches) {
      player.pose = sprites.thumb;
      finish = { phase: "still" };
      return;
    }
    stage.frozen = true;
    finish = { phase: "cheer", time: 0, shots: 6, burst: 0 };
  }

  const PHASES = {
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
      player.warp = { pipe: { x: player.x, y: world.cliff.y, w: player.w, h: 0 }, phase: "inside", depth: 1 };
      next("fireworks");
    },
    fireworks() {
      if (finish.burst < finish.shots && finish.time > .5 + finish.burst * FIREWORK_GAP) {
        firework(finish.burst);
        finish.burst += 1;
      }
      if (finish.time > .5 + finish.shots * FIREWORK_GAP + 1.4) {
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
    for (const block of world.blocks) block.bump = Math.max(0, block.bump - dt * 40);
    if (finish) {
      finish.time += dt;
      PHASES[finish.phase]?.(dt);
    } else if (
      stage.playable && !player.warp && player.grounded
      && player.y + player.h <= world.cliff.y + 1 && player.x + player.w / 2 >= world.doorX - 14
    ) {
      reachDoor();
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
      bumpElement(link, 6);
      if (!link.dataset.copy) return;
      navigator.clipboard?.writeText(link.dataset.copy).then(() => say("Email address copied"), () => {});
    });
  }

  // The address under the blocks, with a button that copies it
  const mail = section.querySelector("[data-mail]");
  const copyButton = section.querySelector("[data-copy-mail]");
  let copyTimer = 0;
  copyButton.addEventListener("click", () => {
    bumpElement(copyButton, 3);
    const copied = navigator.clipboard
      ? navigator.clipboard.writeText(mail.textContent.trim())
      : Promise.reject(new Error("no clipboard"));
    copied.then(() => {
      copyButton.textContent = "Copied!";
      say("Email address copied");
    }, () => {
      // Without clipboard access, select the address so Ctrl+C copies it
      getSelection().selectAllChildren(mail);
      copyButton.textContent = "Press Ctrl+C";
    });
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyButton.textContent = "Copy"; }, 2000);
  });

  for (const link of section.querySelectorAll("a, button")) {
    link.addEventListener("keydown", (event) => { if (event.code === "Space") event.stopPropagation(); });
    link.addEventListener("click", (event) => { if (event.detail > 0) link.blur(); });
  }

  /* ---------- Drawing ---------- */

  section.querySelectorAll("[data-star]").forEach(window.PixelArt.paintStar);
  section.querySelectorAll("[data-vine]").forEach(paintVine);

  /* Leaves hanging off a corner of the sign; a vine marked "end" is mirrored in CSS */
  function paintVine(canvas) {
    canvas.width = 20;
    canvas.height = 30;
    const ctx = canvas.getContext("2d");
    const leaf = (x, y, flip) => {
      ctx.fillStyle = "#14431f";
      ctx.fillRect(x - 1, y - 1, 6, 5);
      ctx.fillStyle = "#3fa64a";
      ctx.fillRect(x, y, 4, 3);
      ctx.fillStyle = "#8be36a";
      ctx.fillRect(flip ? x + 2 : x, y, 2, 1);
    };
    ctx.fillStyle = "#1f6a2c";
    for (let y = 2; y < 28; y++) ctx.fillRect(8 + Math.round(Math.sin(y * .45) * 2), y, 2, 1);
    [[2, 1, 0], [11, 3, 1], [3, 9, 0], [12, 13, 1], [4, 18, 0], [11, 23, 1]].forEach(([x, y, flip]) => leaf(x, y, flip));
  }

  function paintBack(ctx) {
    const time = reducedMotion.matches ? 0 : stage.clock;
    ctx.drawImage(world.still, 0, 0);
    night.paintMoving(ctx, world, time);
  }

  function paintFront(ctx) {
    if (!stage.playable || finished) return;
    const bob = reducedMotion.matches ? 0 : Math.round(Math.sin(stage.clock * 5));
    drawArrow(ctx, world.doorX, world.cliff.y - Math.round(33 * world.scale) - 14 - bob, true);
  }
})();
