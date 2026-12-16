/*
 * World 1-1: the hero. The "Download Resume" and "Explore My Work" links are measured
 * from the page and used as solid blocks, so layout changes in CSS carry into the game.
 * Entering the pipe fires "hero:warp" on document; js/contact.js fires "contact:warp" for the way back.
 */
(() => {
  "use strict";

  const sprites = window.PixelSprites;
  const scenery = window.PixelScenery;
  const { createStage, move, overlaps, drawArrow, bumpElement, reducedMotion } = window.PixelEngine;
  const { TILE } = scenery;

  const hero = document.querySelector("[data-hero]");
  const resumeLink = document.querySelector("[data-resume]");
  const workLink = document.querySelector("[data-work]");
  const toast = document.querySelector("[data-toast]");
  const pipeControls = hero.querySelectorAll("[data-pipe-control]");

  const PRIZE_SPEED = 42;
  const TOAST_MS = 3500;

  /* [x, y, size index] as fractions of the sky. Positions stay clear of the hero text. */
  const CLOUDS_WIDE = [[.42, .12, 0], [.57, .32, 2], [.66, .2, 1], [.84, .35, 1]];
  const CLOUDS_NARROW = [[.62, .2, 1]];

  let world = null;
  let prize = null;
  let resumeBlockFound = false;
  let pipeUsed = false;

  const stage = createStage({
    root: hero,
    back: hero.querySelector("[data-layer-back]"),
    front: hero.querySelector("[data-layer-front]"),
    watch: [resumeLink],
    threshold: .4,
    build,
    hit: hitBlock,
    enter() {
      pipeUsed = true;
      document.dispatchEvent(new CustomEvent("hero:warp"));
    },
    tick(dt) {
      updatePrize(dt);
      updateCoins();
      for (const block of world.blocks) block.bump = Math.max(0, block.bump - dt / .18);
    },
    paintBack,
    paintFront,
  });

  /* ---------- World ---------- */

  function build({ width, height, groundY }, { measure }) {
    const ground = height - groundY;
    const resume = { ...measure(resumeLink), el: resumeLink, onHit: popPrize };
    const work = { ...measure(workLink), el: workLink };
    const solids = [{ x: -TILE, y: groundY, w: width + TILE * 2, h: ground + TILE }, resume, work];
    const next = { width, height, groundY, resume, blocks: [], coins: [], ledge: null, pipe: null };

    // The pipe needs open sky above it, so it stands between the work block and the ledge.
    // The 20px gap leaves room to jump up onto it.
    const pipe = { x: work.x + work.w + 20, y: groundY - 22, w: 26, h: 22 };
    if (pipe.x + pipe.w <= width - 4) {
      next.pipe = pipe;
      solids.push(pipe);
    }
    for (const control of pipeControls) control.hidden = !next.pipe;

    const ledgeX = Math.round(Math.max(width * .6, pipe.x + pipe.w + 14));
    if (width - ledgeX >= 120) {
      next.ledge = { x: ledgeX, y: groundY - 56, w: width - ledgeX, h: 26 };
      const blockY = next.ledge.y - 44;
      next.blocks = [
        { x: ledgeX + 14, y: blockY, w: TILE, h: TILE, art: scenery.brick, bump: 0 },
        { x: ledgeX + 14 + TILE, y: blockY, w: TILE, h: TILE, art: scenery.question, bump: 0, onHit: useQuestion },
      ];
      next.coins = [
        { x: ledgeX + 18, y: blockY - 16 },
        { x: ledgeX + 34, y: groundY - 18 },
        { x: ledgeX + 50, y: groundY - 18 },
      ];
      solids.push(next.ledge, ...next.blocks);
    }

    prize = null;
    world = next;
    world.scene = scenery.paintScene(world);
    stage.solids = solids;
    stage.pipe = world.pipe;
  }

  /* ---------- Events in the world ---------- */

  function hitBlock(solid) {
    if (solid.el) bumpElement(solid.el, 14);
    else if ("bump" in solid) solid.bump = 1;
    solid.onHit?.(solid);
  }

  function popPrize() {
    resumeBlockFound = true;
    if (prize) return;
    const { resume } = world;
    prize = {
      x: resume.x + resume.w / 2 - 7, y: resume.y, w: 14, h: 10,
      vx: PRIZE_SPEED, vy: 0, emerging: 1,
    };
  }

  function updatePrize(dt) {
    if (!prize) return;
    if (prize.emerging > 0) {
      prize.emerging = Math.max(0, prize.emerging - dt / .6);
      prize.y = world.resume.y - prize.h * (1 - prize.emerging);
      return;
    }
    const { wall } = move(prize, stage.solids, dt);
    const maxX = world.width - prize.w;
    if (wall || prize.x < 0 || prize.x > maxX) {
      prize.x = Math.max(0, Math.min(maxX, prize.x));
      prize.vx *= -1;
    }
    if (overlaps(stage.player, prize)) collectPrize();
  }

  function collectPrize() {
    stage.sparkle(prize.x + 7, prize.y + 5, "#fff0a8");
    prize = null;
    resumeLink.click();
  }

  function useQuestion(block) {
    if (block.used) return;
    block.used = true;
    block.art = scenery.questionUsed;
    stage.popCoin(block);
  }

  function updateCoins() {
    world.coins = world.coins.filter((coin) => {
      const touched = overlaps(stage.player, { ...coin, w: 8, h: 10 });
      if (touched) stage.sparkle(coin.x + 4, coin.y + 5, "#ffd43b");
      return !touched;
    });
  }

  document.addEventListener("contact:warp", () => {
    if (world.pipe) stage.warpOut(world.pipe);
    hero.scrollIntoView();
  });

  /* ---------- Drawing ---------- */

  function paintBack(ctx) {
    const layout = world.ledge ? CLOUDS_WIDE : CLOUDS_NARROW;
    layout.forEach(([fx, fy, size], i) => {
      const sway = reducedMotion.matches ? 0 : Math.sin(stage.clock * .25 + i * 2) * 7;
      ctx.drawImage(scenery.clouds[size], Math.round(fx * world.width + sway), Math.round(fy * world.groundY));
    });
    ctx.drawImage(world.scene, 0, 0);
  }

  /* Arrows at the resume block and the pipe, each shown until first used */
  function drawCues(ctx) {
    const bob = reducedMotion.matches ? 0 : Math.round(Math.sin(stage.clock * 5));
    const { resume, pipe } = world;
    if (!resumeBlockFound) drawArrow(ctx, Math.round(resume.x + resume.w / 2), resume.y + resume.h + 5 + bob, false);
    if (pipe && !pipeUsed) drawArrow(ctx, pipe.x + pipe.w / 2, pipe.y - (stage.onPipe() ? 41 : 15) - bob, true);
  }

  /* While emerging, only the part above the resume block is visible */
  function drawPrize(ctx) {
    if (!prize) return;
    ctx.save();
    if (prize.emerging > 0) {
      ctx.beginPath();
      ctx.rect(0, 0, world.width, world.resume.y + 1);
      ctx.clip();
    }
    ctx.drawImage(sprites.prize, Math.round(prize.x) - 2, Math.round(prize.y) - 1);
    ctx.restore();
  }

  function paintFront(ctx) {
    drawCues(ctx);
    for (const block of world.blocks) {
      const lift = Math.round(Math.sin(block.bump * Math.PI) * 5);
      ctx.drawImage(block.art, Math.round(block.x), Math.round(block.y) - lift);
    }
    for (const coin of world.coins) ctx.drawImage(sprites.coin, Math.round(coin.x) - 1, Math.round(coin.y) - 1);
    drawPrize(ctx);
  }

  /* ---------- Download message. Mouse clicks and the prize both go through this link. ---------- */

  let toastTimer = 0;
  resumeLink.addEventListener("click", () => {
    toast.textContent = "Resume Downloaded!";
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
      toast.textContent = "";
    }, TOAST_MS);
  });
})();
