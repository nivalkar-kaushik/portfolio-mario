/*
 * Night scenery for the contact level. paintStill draws everything that never moves into one canvas;
 * paintMoving draws twinkling stars, drifting clouds, spinning coins and the waterfall.
 * Units are art pixels. The world comes from js/contact.js: groundY, ledge, steps, cliff, castleX, doorX, decor.
 */
(() => {
  "use strict";

  const { makeCanvas, coin } = window.PixelSprites;
  const { brick, question, questionUsed } = window.PixelScenery;
  const { rect, disc, part, bands } = window.PixelArt;

  const SKY = ["#0a1050", "#0f1862", "#152172", "#1c2b84", "#243693", "#30409f", "#3f4aa8", "#5156b0"];
  const INK = "#0a0b2b";
  const GRASS = ["#12502a", "#2f9a3c", "#6fd65a", "#b6f58a"];
  const DIRT = { gap: "#3b1a0c", face: "#8a4421", light: "#b56435", shade: "#62290f" };

  /* ---------- Far scenery ---------- */

  function hill(ctx, x, base, r, color, light) {
    disc(ctx, light, x, base + Math.round(r * .3), r);
    disc(ctx, color, x + 1, base + Math.round(r * .3) + 2, r);
  }

  function pine(ctx, x, base, h, color) {
    rect(ctx, color, x - 1, base - 4, 2, 4);
    for (let i = 0; i < h; i++) {
      const half = Math.round((i % 7) * .55 + i * .22);
      rect(ctx, color, x - half, base - 4 - h + i, half * 2, 1);
    }
  }

  /* A rock island hanging in the sky, flat on top, tapering to a point */
  function island(ctx, cx, top, w, shade) {
    const [rock, light, grass] = shade;
    const depth = Math.round(w * .55);
    for (let i = 0; i < depth; i++) {
      const half = Math.max(1, Math.round((w / 2) * (1 - (i / depth) ** 1.4)));
      rect(ctx, rock, cx - half, top + i, half * 2, 1);
      rect(ctx, light, cx - half, top + i, Math.max(1, Math.round(half * .35)), 1);
    }
    rect(ctx, grass, cx - w / 2 - 1, top - 2, w + 2, 3);
    for (let x = cx - w / 2 + 3; x < cx + w / 2 - 3; x += 7) disc(ctx, grass, x, top - 2, 3);
  }

  /* Small domed temple, seen from far away */
  function temple(ctx, cx, base) {
    const stone = "#5d6ab8";
    const dark = "#3b4590";
    rect(ctx, dark, cx - 11, base - 3, 22, 3);
    for (const x of [-9, -4, 2, 7]) rect(ctx, stone, cx + x, base - 13, 2, 10);
    rect(ctx, dark, cx - 11, base - 15, 22, 2);
    disc(ctx, stone, cx, base - 15, 8);
    rect(ctx, SKY[4], cx - 8, base - 15, 16, 8);
    rect(ctx, dark, cx - 11, base - 15, 22, 2);
    rect(ctx, "#8fa0f0", cx, base - 26, 1, 4);
  }

  /* ---------- Castle, 96 wide. The door is at DOOR from its left edge ---------- */

  const WALL = ["#585d80", "#9095b4", "#c6cae2"];
  const LIT = "#ffd75e";
  const DOOR = 48;

  function wall(c, x, y, w, h) {
    rect(c, WALL[1], x, y, w, h);
    rect(c, WALL[2], x, y, 2, h);
    rect(c, WALL[0], x + Math.ceil(w * .72), y, Math.floor(w * .28), h);
    for (let row = y + 8, i = 0; row < y + h - 3; row += 9, i++) {
      rect(c, WALL[0], x + 3 + (i * 7) % Math.max(1, w - 9), row, 4, 1);
      rect(c, WALL[2], x + 2 + (i * 11) % Math.max(1, w - 9), row + 4, 3, 1);
    }
  }

  function battlement(c, x, y, w) {
    rect(c, WALL[1], x, y, w, 4);
    rect(c, WALL[2], x, y, w, 1);
    rect(c, WALL[0], x, y + 3, w, 1);
    for (let bx = x; bx < x + w - 2; bx += 7) {
      rect(c, WALL[1], bx, y - 4, 4, 4);
      rect(c, WALL[2], bx, y - 4, 4, 1);
    }
  }

  function roof(c, x, y, w) {
    for (let i = 0; i < w; i++) {
      const half = Math.max(1, Math.round((w / 2) * (i + 1) / w));
      rect(c, "#d23b4b", x + w / 2 - half, y - w + i, half * 2, 1);
      rect(c, "#8f2348", x + w / 2 + half * .25, y - w + i, half * .75, 1);
      rect(c, "#ff7d74", x + w / 2 - half, y - w + i, 1, 1);
    }
  }

  /* Pennant on a roof tip */
  function pennant(c, x, y) {
    rect(c, "#2b2158", x, y - 8, 1, 8);
    rect(c, "#e8402f", x + 1, y - 8, 4, 3);
    rect(c, "#e8402f", x + 5, y - 7, 1, 1);
  }

  function light(c, x, y, w, h) {
    rect(c, "#2b2158", x - 1, y - 1, w + 2, h + 2);
    rect(c, LIT, x, y, w, h);
    rect(c, "#fff3b8", x, y, 1, h);
    rect(c, "#2b2158", x, y + Math.floor(h / 2), w, 1);
  }

  /* Draws through `ctx` with every coordinate multiplied by `k`, so the castle can be drawn smaller */
  function scaled(ctx, k) {
    const at = (n) => Math.round(n * k);
    return {
      set fillStyle(color) { ctx.fillStyle = color; },
      fillRect(x, y, w, h) {
        const left = at(x);
        const top = at(y);
        ctx.fillRect(left, top, Math.max(1, at(x + w) - left), Math.max(1, at(y + h) - top));
      },
    };
  }

  function castle(ctx, x, base, k) {
    part(ctx, x, base, (raw) => {
      const c = scaled(raw, k);
      // Keep
      wall(c, 32, -84, 32, 84);
      battlement(c, 30, -86, 36);
      wall(c, 40, -100, 16, 12);
      roof(c, 37, -100, 22);
      light(c, 46, -97, 4, 6);
      light(c, 38, -74, 5, 9);
      light(c, 53, -74, 5, 9);
      // Front wall
      wall(c, 12, -46, 72, 46);
      battlement(c, 11, -48, 75);
      // Side towers
      for (const tx of [0, 78]) {
        wall(c, tx, -62, 18, 62);
        rect(c, WALL[2], tx - 1, -63, 20, 2);
        rect(c, WALL[0], tx - 1, -61, 20, 1);
        roof(c, tx - 2, -63, 22);
        pennant(c, tx + 9, -85);
        light(c, tx + 7, -54, 4, 8);
        light(c, tx + 7, -30, 4, 8);
      }
      // Door, open and lit from inside
      disc(c, "#2b2158", DOOR, -20, 13);
      rect(c, "#2b2158", DOOR - 13, -20, 26, 20);
      disc(c, "#f2a535", DOOR, -20, 10);
      rect(c, "#f2a535", DOOR - 10, -20, 20, 20);
      disc(c, LIT, DOOR, -18, 7);
      rect(c, LIT, DOOR - 7, -18, 14, 18);
      rect(c, "#fff3b8", DOOR - 4, -14, 8, 14);
    }, INK);
  }

  /* ---------- Ground: grass over brown bricks ---------- */

  function dirt(ctx, x, y, w, h) {
    rect(ctx, DIRT.gap, x, y, w, h);
    for (let ty = y + 4, row = 0; ty < y + h; ty += 8, row++) {
      for (let tx = x + (row % 2 ? -8 : 0); tx < x + w; tx += 16) {
        const left = Math.max(x, tx);
        const right = Math.min(x + w, tx + 15);
        if (right <= left) continue;
        const bh = Math.min(7, y + h - ty);
        rect(ctx, DIRT.face, left, ty, right - left, bh);
        rect(ctx, DIRT.light, left, ty, right - left, 1);
        if (bh === 7) rect(ctx, DIRT.shade, left, ty + 6, right - left, 1);
      }
    }
  }

  function grass(ctx, x, y, w) {
    for (let i = 0; i < w; i++) {
      const drop = [0, 1, 2, 3, 3, 2, 1, 0, 1, 2, 2, 1][(x + i) % 12];
      rect(ctx, GRASS[0], x + i, y, 1, 6 + drop);
      rect(ctx, GRASS[1], x + i, y, 1, 4 + drop);
    }
    rect(ctx, GRASS[2], x, y, w, 2);
    rect(ctx, GRASS[3], x, y, w, 1);
  }

  /* A block of land with grass on top; `side` draws a dark edge on the right */
  function land(ctx, x, y, w, h, side) {
    dirt(ctx, x, y, w, h);
    if (side) rect(ctx, DIRT.gap, x + w - 1, y, 1, h);
    grass(ctx, x, y, w);
  }

  function bush(ctx, x, base, r) {
    part(ctx, x, base, (c) => {
      disc(c, GRASS[1], 0, 0, r);
      disc(c, GRASS[1], r, 1, r - 1);
      disc(c, GRASS[2], -1, -1, Math.max(1, r - 3));
    }, INK);
  }

  function flower(ctx, x, base, color) {
    rect(ctx, GRASS[0], x, base - 3, 1, 3);
    rect(ctx, color, x - 1, base - 5, 3, 1);
    rect(ctx, color, x, base - 6, 1, 3);
    rect(ctx, "#ffe066", x, base - 5, 1, 1);
  }

  function fence(ctx, x, base, posts) {
    part(ctx, x, base, (c) => {
      for (let i = 0; i < posts; i++) {
        rect(c, "#a0582a", i * 8, -13, 3, 13);
        rect(c, "#d58a4f", i * 8, -13, 1, 13);
      }
      rect(c, "#a0582a", 0, -10, (posts - 1) * 8 + 3, 2);
      rect(c, "#a0582a", 0, -5, (posts - 1) * 8 + 3, 2);
    }, INK);
  }

  /* Golden blocks the character climbs to the castle */
  function goldStep(ctx, { x, y, w, h }) {
    for (let ty = y; ty < y + h; ty += 8) {
      for (let tx = x; tx < x + w; tx += 8) {
        rect(ctx, "#5a3400", tx, ty, 8, 8);
        rect(ctx, "#ffc928", tx, ty, 7, 7);
        rect(ctx, "#fff0a8", tx, ty, 7, 1);
        rect(ctx, "#fff0a8", tx, ty, 1, 7);
        rect(ctx, "#d48a10", tx + 1, ty + 6, 6, 1);
      }
    }
  }

  /* ---------- Still picture ---------- */

  function paintStill(world) {
    const { width, height, groundY, ledge, steps, cliff, castleX, doorX, decor, scale } = world;
    const canvas = makeCanvas(width, height);
    const ctx = canvas.getContext("2d");
    bands(ctx, SKY, width, 0, groundY);

    // Islands far away, one carrying a temple behind the blocks
    const far = ["#28337f", "#34409a", "#2f6a80"];
    island(ctx, Math.round(width * .32), Math.round(groundY * .58), 44, far);
    temple(ctx, Math.round(width * .32), Math.round(groundY * .58) - 2);
    island(ctx, Math.round(width * .55), Math.round(groundY * .66), 30, far);
    island(ctx, Math.round(width * .18), Math.round(groundY * .74), 22, far);

    for (let x = 10, i = 0; x < width + 40; x += 66, i++) hill(ctx, x, groundY, 30 + (i * 13) % 22, "#283a86", "#3a4f9e");
    for (let x = -4, i = 0; x < width + 20; x += 17, i++) pine(ctx, x, groundY + 1, 14 + (i * 7) % 13, "#1d2f6e");
    for (let x = 30, i = 0; x < width + 30; x += 52, i++) hill(ctx, x, groundY, 12 + (i * 5) % 8, "#1c5a4e", "#2e8068");

    // Ground, the raised start ledge and the cliff
    land(ctx, 0, groundY, width, height - groundY);
    land(ctx, ledge.x, ledge.y, ledge.w, groundY - ledge.y + 8, true);
    if (decor) {
      fence(ctx, ledge.w + 8, groundY + 1, 3);
      for (let i = 0; i < 9; i++) {
        flower(ctx, Math.round(ledge.w + 12 + i * (cliff.x - ledge.w - 30) / 9 + (i % 3) * 5), groundY + 1, i % 2 ? "#ffffff" : "#ff7fb0");
      }
      bush(ctx, Math.round((ledge.w + cliff.x) * .45), groundY, 6);
      bush(ctx, Math.round((ledge.w + cliff.x) * .62), groundY, 5);
      flower(ctx, ledge.x + 10, ledge.y + 1, "#ff7fb0");
      flower(ctx, ledge.x + 16, ledge.y + 1, "#ffffff");
      bush(ctx, ledge.x + ledge.w - 12, ledge.y, 5);
    }
    land(ctx, cliff.x, cliff.y, cliff.w, groundY - cliff.y + 8, false);
    rect(ctx, DIRT.gap, cliff.x, cliff.y, 1, groundY - cliff.y);

    // Golden path from the cliff edge to the door
    for (let x = cliff.x; x < doorX + 6; x += 6) {
      rect(ctx, "#5a3400", x, cliff.y, 6, 2);
      rect(ctx, "#ffc928", x, cliff.y, 5, 1);
    }
    for (const step of steps) goldStep(ctx, step);
    castle(ctx, castleX, cliff.y, scale);
    // Light from the open door on the path
    for (let i = 0; i < 3; i++) rect(ctx, `rgb(255 215 94 / ${.5 - i * .12})`, doorX - 9 - i * 2, cliff.y + 2 + i, 18 + i * 4, 1);
    return canvas;
  }

  /* ---------- Things that move ---------- */

  function nightCloud(size) {
    const canvas = makeCanvas(Math.round(52 * size), Math.round(19 * size));
    const ctx = canvas.getContext("2d");
    const puffs = [[10, 14, 7], [21, 10, 10], [33, 13, 8], [42, 15, 6]].map((puff) => puff.map((n) => Math.round(n * size)));
    puffs.forEach(([x, y, r]) => disc(ctx, "#4b57b4", x, y, r));
    puffs.forEach(([x, y, r]) => disc(ctx, "#6f7ad0", x, y - 1, r - 1));
    puffs.forEach(([x, y, r]) => disc(ctx, "#a3abe8", x - 1, y - Math.ceil(r * .35), Math.max(1, Math.round(r * .55))));
    return canvas;
  }

  const CLOUDS = [nightCloud(1), nightCloud(.7)];

  function stars(ctx, width, groundY, time) {
    const count = Math.round(width / 7);
    for (let i = 1; i <= count; i++) {
      const x = (i * 97 + (i * i * 31) % 53) % width;
      const y = (i * 61 + (i * i * 17) % 41) % Math.round(groundY * .62);
      if (Math.sin(time * 1.6 + i * 2.4) < -.75) continue;
      rect(ctx, i % 4 ? "#cfd4ff" : "#fff3b8", x, y, 1, 1);
      if (i % 11 === 0) {
        rect(ctx, "#ffffff", x - 1, y, 3, 1);
        rect(ctx, "#ffffff", x, y - 1, 1, 3);
      }
    }
  }

  function waterfall(ctx, x, top, bottom, time) {
    const w = 9;
    rect(ctx, "#1f5fc8", x, top, w, bottom - top);
    for (let col = 0; col < w; col++) {
      const shift = Math.floor(time * 40 + col * 3) % 9;
      for (let y = top - 9 + shift; y < bottom; y += 9) {
        rect(ctx, col % 3 ? "#5fb4ff" : "#c8ecff", x + col, Math.max(top, y), 1, 3);
      }
    }
    rect(ctx, "#2b7ef0", x - 1, top, w + 2, 2);
    // Splash where it lands
    for (let i = 0; i < 6; i++) {
      const lift = Math.round(Math.abs(Math.sin(time * 6 + i * 1.3)) * 4);
      rect(ctx, i % 2 ? "#ffffff" : "#a8dcff", x - 3 + i * 3, bottom - 2 - lift, 2, 2);
    }
  }

  function paintMoving(ctx, world, time) {
    const { width, groundY, cliff, decor, coins } = world;
    stars(ctx, width, groundY, time);
    [[.03, .3, 1], [.2, .5, 0], [.56, .4, 0], [.68, .16, 1]].forEach(([x, y, size], i) =>
      ctx.drawImage(CLOUDS[size], Math.round(x * width + Math.sin(time * .2 + i * 2) * 6), Math.round(y * groundY)));

    if (!decor) return;
    waterfall(ctx, cliff.x + cliff.w - 22, cliff.y + 2, groundY + 3, time);

    // Blocks hanging on the left
    for (const block of world.blocks) ctx.drawImage(block.used ? questionUsed : block.question ? question : brick, block.x, Math.round(block.y - block.bump));

    // Coins turning in the air
    for (const [i, c] of coins.entries()) {
      const turn = Math.abs(Math.cos(time * 3 + i));
      const w = Math.max(2, Math.round(coin.width * turn));
      ctx.drawImage(coin, Math.round(c.x + (coin.width - w) / 2), Math.round(c.y + Math.sin(time * 2 + i) * 2), w, coin.height);
    }
  }

  window.PixelNight = { paintStill, paintMoving, CASTLE_W: 96, CASTLE_H: 146, DOOR };
})();
