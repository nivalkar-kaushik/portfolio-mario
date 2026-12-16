/*
 * Water level scenery. paintStill draws everything that never moves into one canvas;
 * paintMoving draws the light on the surface, bubbles and fish for a moment in time. Units are art pixels.
 */
(() => {
  "use strict";

  const { makeCanvas } = window.PixelSprites;
  const { paintScene } = window.PixelScenery;
  const { rect, disc, part, bands, weed, coral, rock, WEEDS, PINK, PURPLE } = window.PixelArt;

  const WATER = ["#25b4fb", "#189ff6", "#118bf0", "#0e78e6", "#0c67d9", "#0b57c9", "#0a49b6", "#0a3da2"];
  const SURFACE = 96; // width of the repeating light pattern

  /* ---------- Far away: light, cliffs and ruins ---------- */

  function paintLight(ctx, { width, groundY }) {
    [[.1, 10], [.22, 22], [.36, 12], [.47, 30], [.6, 14], [.72, 24], [.88, 12], [1.02, 20]].forEach(([at, size]) => {
      const lean = (at - .5) * .7;
      for (let y = 0; y < groundY; y += 2) {
        const alpha = Math.ceil((1 - y / groundY) * 6) * .028;
        rect(ctx, `rgb(190 240 255 / ${alpha})`, at * width + y * lean, y, size + y * .14, 2);
      }
    });
  }

  function column(ctx, x, top, base, w, [dark, face, light]) {
    rect(ctx, face, x, top, w, base - top);
    rect(ctx, light, x, top, 1, base - top);
    rect(ctx, dark, x + w - 2, top, 2, base - top);
    rect(ctx, face, x - 1, top, w + 2, 2);
    rect(ctx, light, x - 1, top, w + 2, 1);
    for (let y = top + 8; y < base; y += 9) rect(ctx, dark, x, y, w, 1);
  }

  /* A cliff at the edge of the screen with a broken temple on it. `side` is 1 on the left, -1 on the right */
  function farTemple(ctx, edge, side, top, groundY) {
    const tones = ["#0d63cf", "#1274dd", "#2a8eec"];
    const at = (x, w) => (side > 0 ? edge + x : edge - x - w);
    const base = top + 34;
    column(ctx, at(2, 7), top + 4, base, 7, tones);
    column(ctx, at(15, 7), top + 9, base, 7, tones);
    column(ctx, at(28, 7), top + 9, base, 7, tones);
    column(ctx, at(42, 6), top + 22, base, 6, tones);
    rect(ctx, tones[1], at(12, 26), top + 5, 26, 5);
    rect(ctx, tones[2], at(12, 26), top + 5, 26, 1);
    rect(ctx, tones[1], at(3, 4), top - 3, 4, 7);
    rect(ctx, tones[1], at(0, 52), base, 52, 4);
    rect(ctx, tones[2], at(0, 52), base, 52, 1);
    for (let y = base + 4; y < groundY; y++) {
      const w = 50 - (y - base) * .16 + Math.round(Math.sin(y * .5) * 2 + Math.sin(y * .17) * 3);
      rect(ctx, "#0e66d1", at(0, w), y, w, 1);
      rect(ctx, "#0c5ac2", at(0, w * .6), y, w * .6, 1);
    }
  }

  function farReef(ctx, { width, groundY }) {
    const tones = ["#0a46ae", "#0c51bd", "#1161cd"];
    for (let x = 8, i = 0; x < width + 30; x += 34, i++) {
      const r = 12 + (i * 7) % 9;
      disc(ctx, tones[0], x, groundY + 2, r);
      disc(ctx, tones[1], x - 2, groundY + 4, r - 3);
    }
    [.38, .56].forEach((x, i) => {
      const left = Math.round(width * x);
      const top = groundY - 38 + i * 5;
      column(ctx, left, top + 5, groundY, 6, tones);
      column(ctx, left + 14, top + 5, groundY, 6, tones);
      column(ctx, left + 27, top + 16, groundY, 6, tones);
      rect(ctx, tones[1], left - 3, top, 26, 5);
      rect(ctx, tones[2], left - 3, top, 26, 1);
    });
    for (let x = 30, i = 0; x < width; x += 41, i++) weed(ctx, x, groundY + 2, 16 + (i * 11) % 16, ["#0b4fba", "#0e5fcb", "#1672dc"]);
  }

  /* ---------- Near: seabed, arch and reef ---------- */

  const STONE = ["#2b6f9e", "#4fa3c8", "#9ee0ee"];

  function stoneBlock(c, x, y, w, h) {
    rect(c, STONE[1], x, y, w, h);
    rect(c, STONE[2], x, y, w, 1);
    rect(c, STONE[2], x, y, 1, h);
    rect(c, STONE[0], x, y + h - 1, w, 1);
    rect(c, STONE[0], x + w - 1, y, 1, h);
  }

  /* The way out: two pillars, an arch between them and a dark doorway the character goes down in */
  function paintArch(ctx, { x, y, w, h }) {
    const side = 9;
    const r = (w - side * 2) / 2;
    const middle = w / 2;
    const spring = h - 18;
    part(ctx, x, y, (c) => {
      for (let row = 0; row < 18 + r; row++) {
        const up = row - 18;
        const half = up <= 0 ? r : Math.sqrt(Math.max(0, r * r - up * up));
        rect(c, row < 8 ? "#06245f" : "#082f78", middle - half, h - row - 1, half * 2, 1);
      }
      for (let row = spring; row < h; row += 6) {
        const inset = (row / 6) % 2 < 1 ? 0 : 1;
        stoneBlock(c, inset, row, side - inset, Math.min(6, h - row));
        stoneBlock(c, w - side, row, side - inset, Math.min(6, h - row));
      }
      // Arch stones, with a joint every 7 rows or so
      for (let py = 4; py < spring; py++) {
        for (let px = 0; px < w; px++) {
          const dx = px + .5 - middle;
          const dy = spring - py;
          const d = Math.hypot(dx, dy);
          if (d < r) continue;
          const joint = Math.abs((Math.atan2(dy, dx) * 9 / Math.PI) % 1) < .1 && d < r + 8;
          const edge = d < r + 1 || joint || Math.abs(d - r - 8) < .5;
          rect(c, edge ? STONE[0] : py % 7 === 4 ? STONE[2] : STONE[1], px, py, 1, 1);
        }
      }
      stoneBlock(c, -2, 0, 15, 5);
      stoneBlock(c, 13, 0, 14, 5);
      stoneBlock(c, 27, 0, w - 25, 5);
      rect(c, "#3fae5a", 1, 4, 5, 2);
      rect(c, "#3fae5a", 2, 6, 2, 3);
      rect(c, "#3fae5a", w - 12, 4, 7, 1);
    }, "#0a2f66");
  }

  function stump(ctx, x, base, h) {
    part(ctx, x, base - h, (c) => {
      for (let y = 6; y < h; y += 8) stoneBlock(c, 2, y, 12, Math.min(8, h - y));
      stoneBlock(c, 0, 2, 16, 4);
      stoneBlock(c, 2, 0, 8, 3);
    }, "#0a2f66");
  }

  function paintSeabed(ctx, world) {
    const { width, height, groundY, entry, arch, space } = world;
    const base = groundY + 2;
    const size = Math.max(.6, Math.min(1.15, space / 44));
    const tall = 34 * size;
    const wide = width > 300;

    weed(ctx, entry.x + entry.w + 8, base, tall, WEEDS);
    weed(ctx, entry.x + entry.w + 17, base, tall * .7, WEEDS);
    if (wide) {
      weed(ctx, width * .27, base, tall * .5, WEEDS);
      rock(ctx, width * .37, base, Math.round(10 * size));
      rock(ctx, width * .29, base, Math.round(9 * size));
      coral(ctx, width * .33, base, size * 1.35, PINK);
      coral(ctx, width * .42, base, size * .7, PURPLE);
      rock(ctx, width * .5, base, Math.round(11 * size));
      rock(ctx, width * .53, base, Math.round(7 * size));
      weed(ctx, width * .655, base, tall * .85, WEEDS);
      weed(ctx, width * .675, base, tall * .55, WEEDS);
      rock(ctx, width * .64, base, Math.round(8 * size));
    }
    if (arch) {
      if (wide) {
        stump(ctx, arch.x - 46, base, Math.round(30 * size));
        coral(ctx, arch.x - 18, base, size * .85, PINK);
      }
      paintArch(ctx, arch);
      rock(ctx, arch.x - 2, base, Math.round(6 * size));
    }
    weed(ctx, width - 8, base, tall, WEEDS);
    rock(ctx, width - 2, base, Math.round(12 * size));
    coral(ctx, width - 22, base, size * .6, PURPLE);

    rect(ctx, "#1d3f96", 0, groundY, width, height - groundY);
    for (let x = 0; x < width; x++) {
      const lift = Math.round(Math.sin(x * .09) + Math.sin(x * .23));
      rect(ctx, "#4a6fd0", x, groundY, 1, 4 + lift);
      rect(ctx, "#16317c", x, groundY + 9 + lift, 1, 1);
    }
    rect(ctx, "#8fb4ff", 0, groundY, width, 1);
    for (let x = 5; x < width; x += 17) {
      rect(ctx, "#6f93ea", x, groundY + 6 + (x % 3), 3, 1);
      rect(ctx, "#122a6c", x + 8, groundY + 7 + (x % 4), 2, 1);
    }
  }

  function paintStill(world) {
    const { width, height, groundY, entry } = world;
    const canvas = makeCanvas(width, height);
    const ctx = canvas.getContext("2d");
    bands(ctx, WATER, width, 0, groundY + 4);
    if (width > 300) {
      farTemple(ctx, 0, 1, Math.round(height * .13), groundY);
      farTemple(ctx, width, -1, Math.round(height * .15), groundY);
    }
    paintLight(ctx, world);
    farReef(ctx, world);
    paintSeabed(ctx, world);
    // paintScene keeps its own ground out of sight here and draws only the pipe
    ctx.drawImage(paintScene({ width: entry.x + entry.w, height, groundY: height + 200, pipe: entry }), 0, 0, entry.x + entry.w, groundY, 0, 0, entry.x + entry.w, groundY);
    const r = Math.round(Math.max(5, entry.h * .24));
    rock(ctx, 1, groundY + 2, r + 2);
    coral(ctx, entry.x + entry.w + 1, groundY + 2, .5, PURPLE);
    return canvas;
  }

  /* ---------- Surface light, bubbles and fish ---------- */

  /* The net of light under the surface. It repeats every SURFACE pixels, so sliding it has no seam */
  function surface(width, height) {
    const canvas = makeCanvas(width + SURFACE, height);
    const ctx = canvas.getContext("2d");
    const turn = Math.PI * 2 / SURFACE;
    for (let y = 0; y < height; y++) {
      const fade = 1 - y / height;
      for (let x = 0; x < canvas.width; x++) {
        const a = Math.sin(x * turn * 3 + Math.sin(y * .55 + x * turn) * 1.6);
        const b = Math.sin(y * .85 + Math.sin(x * turn * 2 + y * .2) * 2);
        const line = Math.abs(a + b);
        if (line < .34 * fade + .08) rect(ctx, `rgb(226 252 255 / ${(fade * .95).toFixed(2)})`, x, y, 1, 1);
        else if (line < .8 * fade) rect(ctx, `rgb(120 226 255 / ${(fade * .6).toFixed(2)})`, x, y, 1, 1);
      }
    }
    return canvas;
  }

  const FISH_COLORS = {
    k: "#101433", w: "#ffffff",
    r: "#e8402f", R: "#a9202c", o: "#ff8f5a", y: "#ffd24a", Y: "#d98f12",
    b: "#2f8df0", B: "#1556b5", c: "#8fe0ff",
  };

  const RED_FISH = [
    ".......rrrr.......",
    ".....rrrrrrrr.....",
    "w...rrorrrrrrrr...",
    "ww.rrorrrrwwwwrr..",
    "wwwrrrrrrrwwkwwkr.",
    ".wwrrrwwrrwwkwwkr.",
    "wwwrrwwwrrrwwrwwo.",
    "ww.RrrwwrrrrroooO.",
    "w...RRrrrrroooo...",
    ".....RRRRRRRR.....",
    ".......ww.ww......",
  ].map((row) => row.replaceAll("O", "o"));

  const GOLD_FISH = RED_FISH.map((row) => row.replaceAll("r", "y").replaceAll("R", "Y").replaceAll("o", "w"));

  const BLUE_FISH = [
    ".....yyyy.....",
    "....bbbbbb....",
    "c..bcbbbbbbb..",
    "cc.bcbbbwwbb..",
    "cccbcbbbwkbbb.",
    "ccbbbbcbbbbyy.",
    "cc.Bbbccbbbb..",
    "c...BBBBBBB...",
    ".....yy.......",
  ];

  function fish(rows) {
    const right = makeCanvas(rows[0].length + 2, rows.length + 2);
    part(right.getContext("2d"), 1, 1, (c) => rows.forEach((row, y) => [...row].forEach((key, x) => {
      if (key !== ".") rect(c, FISH_COLORS[key], x, y, 1, 1);
    })), "#0b1538");
    const left = makeCanvas(right.width, right.height);
    const ctx = left.getContext("2d");
    ctx.scale(-1, 1);
    ctx.drawImage(right, -right.width, 0);
    return { right, left };
  }

  /* `from` and `to` are shares of the width. The first two swim beside the title, the last one under the cards */
  const SCHOOL = [
    { art: fish(RED_FISH), from: .05, to: .2, high: .2, speed: 9, start: .45 },
    { art: fish(GOLD_FISH), from: .79, to: .94, high: .19, speed: 8, start: 1.4 },
    { art: fish(BLUE_FISH), from: .44, to: .68, low: .62, speed: 10, start: .7 },
  ];

  function bubbleArt(size) {
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext("2d");
    if (size < 4) {
      rect(ctx, "#d6f5ff", 0, 0, size, size);
      return canvas;
    }
    const r = size / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x + .5 - r, y + .5 - r);
        if (d > r) continue;
        rect(ctx, d > r - 1.1 ? "#c4f1ff" : "rgb(120 210 255 / .4)", x, y, 1, 1);
      }
    }
    const shine = Math.max(1, Math.round(size / 5));
    rect(ctx, "#ffffff", Math.round(size * .25), Math.round(size * .25), shine, shine);
    return canvas;
  }

  const bubbles = [2, 4, 5, 7, 10].map(bubbleArt);

  /* [x as a share of the width, rise speed, size index] */
  const VENTS = [
    [.018, 12, 2], [.03, 9, 3], [.045, 14, 1], [.185, 10, 3], [.195, 13, 1], [.235, 8, 4], [.262, 12, 2], [.3, 15, 0],
    [.49, 9, 3], [.51, 13, 1], [.67, 11, 2], [.685, 14, 1], [.74, 8, 3], [.77, 12, 1], [.8, 9, 3],
    [.94, 8, 4], [.955, 12, 2], [.97, 10, 3], [.985, 14, 1],
  ];

  function paintMoving(ctx, world, time) {
    const { width, height, groundY, bottom, space } = world;
    ctx.drawImage(world.surface, -Math.round((time * 5) % SURFACE), 0);
    VENTS.forEach(([x, speed, size], i) => {
      const rise = (time * speed + i * 61) % (groundY - 8);
      ctx.drawImage(bubbles[size], Math.round(x * width + Math.sin(rise * .12 + i) * 2), Math.round(groundY - 8 - rise));
    });
    for (const { art, from, to, high, low, speed, start } of SCHOOL) {
      if (high && width < 300) continue; // the title fills narrow screens
      const range = (to - from) * width - art.right.width;
      const place = (time * speed + start * range) % (range * 2);
      const back = place > range;
      const x = from * width + (back ? range * 2 - place : place);
      const y = (high ? height * high - 6 : bottom + (space - 14) * low) + Math.sin(time * 1.6 + start * 9) * 2;
      ctx.drawImage(back ? art.left : art.right, Math.round(x), Math.round(y));
    }
  }

  window.PixelWater = { paintStill, paintMoving, surface, bubbles };
})();
