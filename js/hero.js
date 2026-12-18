/*
 * World 1-1: the hero. Claude Code is the power-up: the first "?" block releases its mascot,
 * and catching it turns the developer, for a while, into a stronger character who can smash
 * bricks and beat the fire-breathing dragon called BUG that guards the castle. When the power
 * runs out, the block is filled again and the dragon is back.
 * Entering the pipe fires "hero:warp" on document; js/contact.js fires "contact:warp" for the way back.
 */
(() => {
  "use strict";

  const sprites = window.PixelSprites;
  const scenery = window.PixelScenery;
  const dragonArt = window.PixelDragon;
  const { createStage, move, overlaps, drawArrow, isPowered, reducedMotion } = window.PixelEngine;
  const { TILE } = scenery;

  const hero = document.querySelector("[data-hero]");
  const heading = hero.querySelector("h1");
  const toast = hero.querySelector("[data-toast]");
  const tip = hero.querySelector("[data-tip]");
  const pipeControls = hero.querySelectorAll("[data-pipe-control]");
  const signpost = hero.querySelector(".signpost");

  const PIPE_W = 26;
  const PIPE_H = 22;
  const LEDGE_GAP = 28; // between the pipe and the ledge
  const CASTLE_W = 82;
  const PRIZE_SPEED = 42;
  const DRAGON_W = 38;
  const DRAGON_H = 32;
  const DRAGON_SPEED = 9;
  const FIRST_FIRE = 1.2;
  const FIRE_EVERY = 3;
  const FIRE_SPEED = 55;
  const FIRE_FADE = 26; // the fire fades over this distance and is gone at the edge of the ledge
  const TOAST_MS = 4500;

  /* [x, y, size index] as fractions of the sky. Positions stay clear of the hero text. */
  const CLOUDS_WIDE = [[.42, .12, 0], [.57, .32, 2], [.66, .2, 1], [.84, .35, 1]];
  const CLOUDS_NARROW = [[.62, .2, 1]];

  let world = null;
  let prize = null;
  let prizeBlockFound = false;
  let pipeUsed = false;
  let dragonBeaten = false;
  let wasPowered = false;
  const START_TIP = tip.textContent;

  const stage = createStage({
    root: hero,
    back: hero.querySelector("[data-layer-back]"),
    front: hero.querySelector("[data-layer-front]"),
    threshold: .4,
    boost: true,
    build,
    hit(solid) {
      if ("bump" in solid) solid.bump = 1;
      solid.onHit?.(solid);
    },
    enter() {
      pipeUsed = true;
      document.dispatchEvent(new CustomEvent("hero:warp"));
    },
    tick(dt) {
      updatePrize(dt);
      updateDragon(dt);
      updateFires(dt);
      if (wasPowered && !isPowered()) endPower();
      wasPowered = isPowered();
      updateCoins();
      for (const block of world.blocks) block.bump = Math.max(0, block.bump - dt / .18);
    },
    paintBack,
    paintFront,
  });

  /* ---------- World ---------- */

  const brickAt = (x, y) => ({ x, y, w: TILE, h: TILE, art: scenery.brick, bump: 0, onHit: smashBrick });
  const questionAt = (x, y, onHit) => ({ x, y, w: TILE, h: TILE, art: scenery.question, bump: 0, onHit });

  function build({ width, height, groundY }, { read, measure }) {
    const ground = height - groundY;
    const solids = [{ x: -TILE, y: groundY, w: width + TILE * 2, h: ground + TILE }];

    // Brick, ?, brick, ?, brick, lined up with the hero text
    const rowX = measure(heading).x;
    const rowY = groundY - read("--clearance") - TILE;
    const rowEnd = rowX + TILE * 5;
    const prizeBlock = questionAt(rowX + TILE, rowY, popPrize);
    const blocks = [
      brickAt(rowX, rowY),
      prizeBlock,
      brickAt(rowX + TILE * 2, rowY),
      questionAt(rowX + TILE * 3, rowY, giveCoin),
      brickAt(rowX + TILE * 4, rowY),
    ];
    const next = { width, height, groundY, prizeBlock, blocks, coins: [], ledge: null, pipe: null, dragon: null, fires: [] };

    // The pipe stands just before the ledge, which leaves the mascot room to land and walk
    const pipeX = Math.round(Math.max(rowEnd + 42, width * .6 - LEDGE_GAP - PIPE_W));
    if (pipeX + PIPE_W <= width - 4) {
      next.pipe = { x: pipeX, y: groundY - PIPE_H, w: PIPE_W, h: PIPE_H };
      solids.push(next.pipe);
    }
    for (const control of pipeControls) control.hidden = !next.pipe;
    // The WORLD 1-1 signpost stands on the grass just left of the pipe
    hero.style.setProperty("--pipe-x", pipeX);
    signpost.hidden = !next.pipe;

    const ledgeX = pipeX + PIPE_W + LEDGE_GAP;
    if (width - ledgeX >= 120) {
      next.ledge = { x: ledgeX, y: groundY - 56, w: width - ledgeX, h: 26 };
      const blockY = next.ledge.y - 52;
      blocks.push(brickAt(ledgeX + 14, blockY), questionAt(ledgeX + 14 + TILE, blockY, giveCoin));
      next.coins = [
        { x: ledgeX + 18, y: blockY - 16 },
        { x: ledgeX + 34, y: groundY - 18 },
        { x: ledgeX + 50, y: groundY - 18 },
      ];
      solids.push(next.ledge);

      if (!dragonBeaten) next.dragon = createDragon(next, false);
    }
    solids.push(...blocks);

    prize = null;
    world = next;
    world.scene = scenery.paintScene(world);
    stage.solids = solids;
    stage.pipe = world.pipe;
  }

  /* ---------- Blocks ---------- */

  function useBlock(block) {
    if (block.used) return false;
    block.used = true;
    block.art = scenery.questionUsed;
    return true;
  }

  function giveCoin(block) {
    if (useBlock(block)) stage.popCoin(block);
  }

  function popPrize(block) {
    prizeBlockFound = true;
    if (isPowered()) {
      giveCoin(block);
      return;
    }
    if (!useBlock(block)) return;
    prize = {
      x: block.x + block.w / 2 - 7, y: block.y, w: 14, h: 10,
      vx: PRIZE_SPEED, vy: 0, emerging: 1,
    };
  }

  function smashBrick(block) {
    if (!isPowered()) return;
    world.blocks = world.blocks.filter((other) => other !== block);
    stage.solids = stage.solids.filter((other) => other !== block);
    for (const [vx, vy] of [[-55, -190], [55, -190], [-38, -110], [38, -110]]) {
      stage.particles.push({ art: scenery.brickChip, x: block.x + 5, y: block.y + 5, vx, vy, gravity: 620, life: .8 });
    }
  }

  /* ---------- Claude Code mascot ---------- */

  function updatePrize(dt) {
    if (!prize) return;
    if (prize.emerging > 0) {
      prize.emerging = Math.max(0, prize.emerging - dt / .6);
      prize.y = world.prizeBlock.y - prize.h * (1 - prize.emerging);
      return;
    }
    const { wall } = move(prize, stage.solids, dt);
    const maxX = world.width - prize.w;
    if (wall || prize.x < 0 || prize.x > maxX) {
      prize.x = Math.max(0, Math.min(maxX, prize.x));
      prize.vx *= -1;
    }
    if (!stage.player.warp && overlaps(stage.player, prize)) collectPrize();
  }

  function collectPrize() {
    stage.sparkle(prize.x + 7, prize.y + 5, "#fff0a8");
    prize = null;
    stage.powerUp();
    say("Claude Code power-up! Developer → Powerful Engineer");
    tip.textContent = world.dragon ? "Be quick: smash the bricks and beat the dragon by the castle." : "Be quick: smash the bricks.";
  }

  /* The power has run out: the first "?" block holds the mascot again and the dragon returns */
  function endPower() {
    const { prizeBlock } = world;
    prizeBlock.used = false;
    prizeBlock.art = scenery.question;
    prizeBlockFound = false;
    if (dragonBeaten && world.ledge) {
      dragonBeaten = false;
      world.dragon = createDragon(world, !reducedMotion.matches);
    }
    say("Power-up over. Hit the first ? block again!");
    tip.textContent = START_TIP;
  }

  /* ---------- Dragon ---------- */

  function createDragon({ width, ledge }, fromSky) {
    const floor = ledge.y - DRAGON_H;
    // Left of the castle, or in front of it when the ledge is short
    const maxX = Math.max(width - CASTLE_W - DRAGON_W, ledge.x + 52);
    return {
      x: maxX, y: fromSky ? -DRAGON_H : floor, w: DRAGON_W, h: DRAGON_H, floor, vy: 0,
      minX: Math.max(maxX - 12, ledge.x + 50), maxX, direction: -1,
      rest: 0, nextFire: FIRST_FIRE, roar: 0, beaten: false,
    };
  }

  function updateDragon(dt) {
    const { dragon } = world;
    if (!dragon) return;
    if (dragon.beaten || dragon.y < dragon.floor) {
      dragon.vy += 620 * dt;
      dragon.y += dragon.vy * dt;
      if (!dragon.beaten) dragon.y = Math.min(dragon.y, dragon.floor);
      else if (dragon.y > world.height) world.dragon = null;
      return;
    }
    dragon.rest = Math.max(0, dragon.rest - dt);
    dragon.roar = Math.max(0, dragon.roar - dt);
    if (!reducedMotion.matches) {
      if (!dragon.roar) {
        dragon.x += dragon.direction * DRAGON_SPEED * dt;
        if (dragon.x <= dragon.minX) dragon.direction = 1;
        if (dragon.x >= dragon.maxX) dragon.direction = -1;
      }
      dragon.nextFire -= dt;
      if (dragon.nextFire <= 0) breatheFire(dragon);
    }
    const body = { x: dragon.x + 8, y: dragon.y + 6, w: dragon.w - 12, h: dragon.h - 6 };
    if (dragon.rest || stage.player.warp || !overlaps(stage.player, body)) return;
    if (isPowered()) beatDragon(dragon);
    else {
      dragon.rest = .4;
      throwBack(body);
    }
  }

  function breatheFire(dragon) {
    dragon.nextFire = FIRE_EVERY;
    dragon.roar = .6;
    world.fires.push({ x: dragon.x - 14, y: dragon.y + 7, w: 18, h: 8 });
  }

  const fireStrength = (fire) => Math.max(0, Math.min(1, (fire.x - world.ledge.x) / FIRE_FADE));

  function updateFires(dt) {
    world.fires = world.fires.filter((fire) => {
      fire.x -= FIRE_SPEED * dt;
      const strength = fireStrength(fire);
      // Nearly faded fire no longer hurts
      if (strength > .3 && !stage.player.warp && overlaps(stage.player, { x: fire.x + 2, y: fire.y + 2, w: 12, h: 4 })) {
        stage.sparkle(fire.x + 6, fire.y + 4, "#ff8a1f");
        if (!isPowered()) throwBack(fire);
        return false;
      }
      return strength > 0;
    });
  }

  function beatDragon(dragon) {
    dragonBeaten = true;
    dragon.beaten = true;
    dragon.vy = -170;
    stage.sparkle(dragon.x + dragon.w / 2, dragon.y + 12, "#7ddb4e");
    stage.popCoin(dragon);
    say("Bug fixed!");
    tip.textContent = "Bug fixed. The castle is safe for now.";
  }

  /* The normal developer is too weak for the dragon and its fire */
  function throwBack(from) {
    const { player } = stage;
    const side = player.x + player.w / 2 < from.x + from.w / 2 ? -1 : 1;
    player.vx = side * 190;
    player.vy = -130;
    player.grounded = false;
    say("This bug is too strong. Get the Claude Code power-up first!");
  }

  /* ---------- Coins and messages ---------- */

  function updateCoins() {
    world.coins = world.coins.filter((coin) => {
      const touched = overlaps(stage.player, { ...coin, w: 8, h: 10 });
      if (touched) stage.sparkle(coin.x + 4, coin.y + 5, "#ffd43b");
      return !touched;
    });
  }

  let toastTimer = 0;
  function say(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
      toast.textContent = "";
    }, TOAST_MS);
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

  /* Arrows at the first "?" block and the pipe, each shown until first used */
  function drawCues(ctx) {
    const bob = reducedMotion.matches ? 0 : Math.round(Math.sin(stage.clock * 5));
    const { prizeBlock, pipe } = world;
    if (!prizeBlockFound) drawArrow(ctx, prizeBlock.x + TILE / 2, prizeBlock.y + TILE + 5 + bob, false);
    if (pipe && !pipeUsed) drawArrow(ctx, pipe.x + pipe.w / 2, pipe.y - (stage.onPipe() ? 41 : 15) - bob, true);
  }

  /* While emerging, only the part above the block is visible */
  function drawPrize(ctx) {
    if (!prize) return;
    ctx.save();
    if (prize.emerging > 0) {
      ctx.beginPath();
      ctx.rect(0, 0, world.width, world.prizeBlock.y + 1);
      ctx.clip();
    }
    ctx.drawImage(sprites.prize, Math.round(prize.x) - 2, Math.round(prize.y) - 1);
    ctx.restore();
  }

  function drawDragon(ctx) {
    const { dragon } = world;
    if (!dragon) return;
    const step = reducedMotion.matches ? 0 : Math.floor(stage.clock * 3) % 2;
    const art = dragon.roar ? dragonArt.roar : dragonArt.walk[step];
    const left = Math.round(dragon.x) - 3;
    const top = Math.round(dragon.y) + DRAGON_H - dragonArt.FEET - 1;
    ctx.save();
    if (dragon.beaten) {
      // Beaten: upside down, falling out of the level
      ctx.translate(0, top * 2 + art.height);
      ctx.scale(1, -1);
    }
    ctx.drawImage(art, left, top);
    ctx.restore();
  }

  function drawFires(ctx) {
    const flicker = Math.floor(stage.clock * 8) % 2;
    for (const fire of world.fires) {
      ctx.globalAlpha = fireStrength(fire);
      ctx.drawImage(dragonArt.fire[flicker], Math.round(fire.x) - 1, Math.round(fire.y) - 1);
    }
    ctx.globalAlpha = 1;
  }

  function paintFront(ctx) {
    drawCues(ctx);
    drawPrize(ctx);
    for (const block of world.blocks) {
      const lift = Math.round(Math.sin(block.bump * Math.PI) * 5);
      ctx.drawImage(block.art, Math.round(block.x), Math.round(block.y) - lift);
    }
    for (const coin of world.coins) ctx.drawImage(sprites.coin, Math.round(coin.x) - 1, Math.round(coin.y) - 1);
    drawDragon(ctx);
    drawFires(ctx);
  }
})();
