/*
 * World 1-3: the projects, a water level. The character comes out of the green pipe on the left,
 * walks along the seabed collecting coins, and leaves through the stone arch on the right,
 * which fires "projects:warp" on document for js/contact.js. The cards are not part of the game: a click
 * opens them. Below 1000px wide the character only stands by the pipe.
 */
(() => {
  "use strict";

  const scenery = window.PixelScenery;
  const water = window.PixelWater;
  const { paintPicture, paintReef, paintStar } = window.PixelArt;
  const { KEYS, createStage, drawArrow, overlaps, reducedMotion } = window.PixelEngine;
  const { TILE } = scenery;
  const { coin: coinArt } = window.PixelSprites;

  const section = document.querySelector("[data-projects]");
  const cards = [...section.querySelectorAll("[data-card]")];
  const PIPE_W = 26;
  const ARCH = { w: 46, h: 40 };
  const BLOCK_LIFT = 43; // top of the "?" block above the seabed: the character fits under it and can hit it

  let world = null;
  let arrived = false;
  let exitUsed = false;
  let breath = 0;

  const stage = createStage({
    root: section,
    back: section.querySelector("[data-layer-back]"),
    front: section.querySelector("[data-layer-front]"),
    watch: cards,
    threshold: .5,
    build,
    hit: hitBlock,
    enter() {
      exitUsed = true;
      document.dispatchEvent(new CustomEvent("projects:warp"));
    },
    start() {
      arrived = true;
    },
    tick,
    paintBack,
    paintFront,
  });
  const { player } = stage;

  /* ---------- World ---------- */

  function build({ width, groundY, height }, { read, measure }) {
    const playable = read("--playable") === 1;
    const bottom = Math.max(...cards.map(measure).map((box) => box.y + box.h));
    const space = groundY - bottom; // open water under the cards

    const tall = Math.max(14, Math.min(32, space - 8));
    const entry = { x: 8, y: groundY - tall, w: PIPE_W, h: tall };
    const archH = Math.min(ARCH.h, space - 2);
    const arch = archH >= 34 ? { x: width - ARCH.w - 38, y: groundY - archH, w: ARCH.w, h: archH } : null;
    // The doorway works like a pipe whose mouth is level with the seabed
    const doorway = arch && { x: arch.x + 10, y: groundY, w: arch.w - 20, h: TILE };
    const blocks = playable && space >= BLOCK_LIFT - 2 ? [{
      x: width - TILE - 12, y: groundY - BLOCK_LIFT, w: TILE, h: TILE, art: "question", bump: 0,
      used: world?.blocks[0]?.used ?? false,
    }] : [];
    const coins = (playable ? [.2, .6] : []).map((at, i) => ({
      x: Math.round(width * at), y: groundY - 24 - i * 6, w: 8, h: 10, taken: world?.coins[i]?.taken ?? false,
    }));

    world = { width, height, groundY, bottom, space, entry, arch, doorway, blocks, coins };
    world.still = water.paintStill(world);
    world.surface = water.surface(width, Math.round(Math.min(34, height * .12)));

    stage.playable = playable;
    stage.water = 0;
    stage.pipe = playable ? doorway : null;
    stage.solids = [
      { x: -TILE, y: groundY, w: width + TILE * 2, h: height },
      entry, ...blocks,
    ];

    if (arrived || reducedMotion.matches || !playable) {
      player.x = entry.x + PIPE_W + 7;
      player.y = groundY - player.h;
      player.inWater = true;
    } else {
      stage.warpOut(entry);
    }
  }

  function hitBlock(solid) {
    if (!("bump" in solid)) return;
    if (!reducedMotion.matches) solid.bump = 1;
    if (solid.used) return;
    solid.used = true;
    if (!reducedMotion.matches) stage.popCoin(solid);
  }

  /* ---------- Water effects ---------- */

  function bubble(x, y) {
    stage.particles.push({ art: water.bubbles[stage.particles.length % 3], bubble: true, x, y, vx: 0, vy: -26, gravity: -12, life: 3 });
  }

  function tick(dt) {
    for (const block of world.blocks) block.bump = Math.max(0, block.bump - dt / .18);
    for (const coin of world.coins) {
      if (coin.taken || !stage.playable || !overlaps(player, coin)) continue;
      coin.taken = true;
      if (!reducedMotion.matches) stage.sparkle(coin.x + 4, coin.y + 5, "#ffe27a");
    }
    if (!player.inWater || stage.frozen || reducedMotion.matches) return;

    breath -= dt;
    if (breath <= 0) {
      bubble(player.x + (player.facing > 0 ? 10 : -4), player.y + 6);
      breath = .8;
    }
  }

  /* ---------- Cards and dialogs ---------- */

  for (const card of cards) {
    const button = card.querySelector("[data-open]");
    const dialog = document.getElementById(button.dataset.open);
    let pressedOutside = false;
    let byPointer = false;

    button.addEventListener("click", (event) => {
      byPointer = event.detail > 0;
      stage.frozen = true;
      dialog.showModal();
    });
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());

    // A press on the dialog element itself is on the backdrop. The second press of a double click
    // on a card also lands there, and so does not count.
    dialog.addEventListener("pointerdown", (event) => { pressedOutside = event.target === dialog; });
    dialog.addEventListener("click", (event) => {
      if (pressedOutside && event.target === dialog && event.detail < 2) dialog.close();
    });
    // Holding Enter opens the dialog once instead of pressing its close button again and again
    dialog.addEventListener("keydown", (event) => {
      if (event.repeat && event.code === "Enter") event.preventDefault();
    });
    dialog.addEventListener("close", () => {
      stage.frozen = false;
      // The browser gives focus back to the button. After a mouse click the keys go to the game instead.
      if (byPointer && stage.playable) button.blur();
    });

    // Movement keys leave a focused card and go to the game; Space and Enter still press the button
    button.addEventListener("keydown", (event) => {
      const action = KEYS[event.code];
      if (!action || event.code === "Space" || !stage.playable || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      button.blur();
      stage.press(action);
    });
  }

  for (const link of section.querySelectorAll("a")) {
    link.addEventListener("keydown", (event) => { if (event.code === "Space") event.stopPropagation(); });
    link.addEventListener("click", (event) => { if (event.detail > 0) link.blur(); });
  }

  document.addEventListener("skills:warp", () => {
    if (!reducedMotion.matches) stage.warpOut(world.entry);
    section.scrollIntoView();
  });

  /* ---------- Drawing ---------- */

  section.querySelectorAll("[data-star]").forEach(paintStar);
  const pictures = new ResizeObserver((entries) => entries.forEach(({ target }) => paintPicture(target)));
  document.querySelectorAll("[data-art]").forEach((box) => pictures.observe(box));
  const reefs = new ResizeObserver((entries) => entries.forEach(({ target }) => paintReef(target)));
  section.querySelectorAll("[data-reef]").forEach((canvas) => reefs.observe(canvas));

  function paintBack(ctx) {
    const time = reducedMotion.matches ? 0 : stage.clock;
    ctx.drawImage(world.still, 0, 0);
    for (const block of world.blocks) {
      const art = block.used ? scenery.questionUsed : scenery.question;
      ctx.drawImage(art, block.x, block.y - Math.round(Math.sin(block.bump * Math.PI) * 5));
    }
    water.paintMoving(ctx, world, time);
    world.coins.forEach((coin, i) => {
      if (!coin.taken) ctx.drawImage(coinArt, coin.x - 1, coin.y - 1 + Math.round(Math.sin(time * 2.4 + i * 2)));
    });
  }

  function paintFront(ctx) {
    if (!stage.pipe || exitUsed) return;
    const bob = reducedMotion.matches ? 0 : Math.round(Math.sin(stage.clock * 5));
    drawArrow(ctx, world.arch.x + world.arch.w / 2, world.groundY - 16 + bob, true);
  }
})();
