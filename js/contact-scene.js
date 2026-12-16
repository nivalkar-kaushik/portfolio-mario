/*
 * Night scenery for the contact level. paintStill draws everything that never moves into one canvas;
 * paintMoving draws twinkling stars and drifting clouds. Units are art pixels.
 */
(() => {
  "use strict";

  const { makeCanvas } = window.PixelSprites;
  const { rect, disc, part, bands } = window.PixelArt;

  const SKY = ["#0a0f3a", "#10164a", "#181d5c", "#23246c", "#332d7d", "#48378b", "#634596", "#83559c"];
  const INK = "#0a0b2b";

  /* ---------- Sky ---------- */

  function moon(ctx, x, y, r) {
    for (const [grow, alpha] of [[14, .06], [8, .09], [3, .14]]) disc(ctx, `rgb(255 244 200 / ${alpha})`, x, y, r + grow);
    disc(ctx, "#e9d79a", x, y, r);
    disc(ctx, "#fff6cf", x - 1, y - 1, r - 2);
    [[-.35, -.2, .22], [.3, .25, .28], [.2, -.5, .14], [-.25, .5, .16]].forEach(([dx, dy, size]) =>
      disc(ctx, "#ecdba3", Math.round(x + dx * r), Math.round(y + dy * r), Math.max(1, Math.round(size * r))));
  }

  /* Narrow screens have their links where the moon would be, so it is smaller and lower */
  function moonAt({ width, height }) {
    return width > 300
      ? { x: Math.round(width * .13), y: Math.round(height * .27), r: 21 }
      : { x: Math.round(width * .16), y: Math.round(height * .7), r: 13 };
  }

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

  /* ---------- Castle, 96 wide. The door is at DOOR from its left edge ---------- */

  const WALL = ["#4b5296", "#7d86c9", "#a9b1ea"];
  const LIT = "#ffd75e";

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
    const rows = w;
    for (let i = 0; i < rows; i++) {
      const half = Math.max(1, Math.round((w / 2) * (i + 1) / rows));
      rect(c, "#d23b4b", x + w / 2 - half, y - rows + i, half * 2, 1);
      rect(c, "#8f2348", x + w / 2 + half * .25, y - rows + i, half * .75, 1);
      rect(c, "#ff7d74", x + w / 2 - half, y - rows + i, 1, 1);
    }
  }

  function light(c, x, y, w, h) {
    rect(c, "#2b2158", x - 1, y - 1, w + 2, h + 2);
    rect(c, LIT, x, y, w, h);
    rect(c, "#fff3b8", x, y, 1, h);
    rect(c, "#2b2158", x, y + Math.floor(h / 2), w, 1);
  }

  const DOOR = 48;

  function castle(ctx, x, base) {
    part(ctx, x, base, (c) => {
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

  /* ---------- Ground and steps ---------- */

  function stone(ctx, x, y, size) {
    rect(ctx, INK, x, y, size, size);
    rect(ctx, "#6a70b4", x, y, size - 1, size - 1);
    rect(ctx, "#a4acec", x, y, size - 1, 1);
    rect(ctx, "#a4acec", x, y, 1, size - 1);
    rect(ctx, "#464b8c", x + 2, y + size - 3, size - 3, 2);
    rect(ctx, "#464b8c", x + size - 3, y + 2, 2, size - 3);
  }

  function ground(ctx, width, height, groundY) {
    rect(ctx, "#1d1a4f", 0, groundY, width, height - groundY);
    for (let y = groundY + 5, row = 0; y < height; y += 8, row++) {
      for (let x = row % 2 ? -8 : 0; x < width; x += 16) {
        rect(ctx, "#3b3580", x, y, 15, 7);
        rect(ctx, "#544ca3", x, y, 15, 1);
      }
    }
    for (let x = 0; x < width; x++) {
      const drop = [0, 1, 2, 3, 3, 2, 1, 0, 1, 2, 2, 1][x % 12];
      rect(ctx, "#12504f", x, groundY, 1, 6 + drop);
      rect(ctx, "#23806a", x, groundY, 1, 4 + drop);
    }
    rect(ctx, "#63c99a", 0, groundY, width, 1);
  }

  function paintStill(world) {
    const { width, height, groundY, castleX, steps, doorX } = world;
    const canvas = makeCanvas(width, height);
    const ctx = canvas.getContext("2d");
    bands(ctx, SKY, width, 0, groundY);
    const { x: moonX, y: moonY, r: moonR } = moonAt(world);
    moon(ctx, moonX, moonY, moonR);
    for (let x = 10, i = 0; x < width + 40; x += 66, i++) hill(ctx, x, groundY, 34 + (i * 13) % 22, "#3c327c", "#5a4796");
    for (let x = -4, i = 0; x < width + 20; x += 19, i++) pine(ctx, x, groundY + 1, 15 + (i * 7) % 13, "#2a2668");
    for (let x = 34, i = 0; x < width + 30; x += 88, i++) hill(ctx, x, groundY, 17 + (i * 5) % 9, "#1c3f63", "#2f6a80");
    ground(ctx, width, height, groundY);
    castle(ctx, castleX, groundY);
    // Light from the open door on the grass
    for (let i = 0; i < 4; i++) rect(ctx, `rgb(255 215 94 / ${.5 - i * .1})`, doorX - 9 - i * 2, groundY + i, 18 + i * 4, 1);
    for (const step of steps) {
      for (let y = step.y; y < groundY; y += step.w) stone(ctx, step.x, y, step.w);
    }
    return canvas;
  }

  /* ---------- Stars and clouds ---------- */

  function nightCloud(size) {
    const canvas = makeCanvas(Math.round(52 * size), Math.round(19 * size));
    const ctx = canvas.getContext("2d");
    const puffs = [[10, 14, 7], [21, 10, 10], [33, 13, 8], [42, 15, 6]].map((puff) => puff.map((n) => Math.round(n * size)));
    puffs.forEach(([x, y, r]) => disc(ctx, "#4c4697", x, y, r));
    puffs.forEach(([x, y, r]) => disc(ctx, "#6d66b8", x, y - 1, r - 1));
    puffs.forEach(([x, y, r]) => disc(ctx, "#8f89d3", x - 1, y - Math.ceil(r * .35), Math.max(1, Math.round(r * .55))));
    return canvas;
  }

  const CLOUDS = [nightCloud(1), nightCloud(.7)];

  function paintMoving(ctx, world, time) {
    const { width, groundY } = world;
    const { x: moonX, y: moonY, r: moonR } = moonAt(world);
    const count = Math.round(width / 7);
    for (let i = 1; i <= count; i++) {
      const x = (i * 97 + (i * i * 31) % 53) % width;
      const y = (i * 61 + (i * i * 17) % 41) % Math.round(groundY * .62);
      if (Math.sin(time * 1.6 + i * 2.4) < -.75 || Math.hypot(x - moonX, y - moonY) < moonR + 2) continue;
      rect(ctx, i % 4 ? "#cfd4ff" : "#fff3b8", x, y, 1, 1);
      if (i % 11 === 0) {
        rect(ctx, "#ffffff", x - 1, y, 3, 1);
        rect(ctx, "#ffffff", x, y - 1, 1, 3);
      }
    }
    [[.04, .36, 1], [.2, .43, 0], [.82, .1, 1], [.9, .2, 0]].forEach(([x, y, size], i) =>
      ctx.drawImage(CLOUDS[size], Math.round(x * width + Math.sin(time * .2 + i * 2) * 6), Math.round(y * groundY)));
  }

  /* ---------- Flagpole. The flag flies to the right of the pole ---------- */

  const LETTERS = ["#..#.#..#", "#.#..##.#", "##...#.##", "#.#..#..#", "#..#.#..#"];

  function paintPole(ctx, { x, top, base }) {
    rect(ctx, INK, x - 2, top, 4, base - top);
    rect(ctx, "#8fe0a0", x - 1, top, 2, base - top);
    rect(ctx, "#e2ffe0", x - 1, top, 1, base - top);
    disc(ctx, INK, x, top - 3, 5);
    disc(ctx, "#ffcf33", x, top - 3, 4);
    rect(ctx, "#fff6cf", x - 2, top - 5, 2, 2);
    stone(ctx, x - 5, base - 10, 10);
  }

  function paintFlag(ctx, x, y, time) {
    for (let i = 0; i < 23; i++) {
      // The columns with the letters move together, so the letters keep their shape
      const bend = i > 2 && i < 15 ? 8 : i;
      const wave = Math.round(Math.sin(bend * .35 - time * 5) * Math.min(1, bend / 8));
      const notch = i > 18 ? (i - 18) : 0;
      const column = (color, from, h) => {
        if (!notch) return rect(ctx, color, x + 2 + i, y + wave + from, 1, h);
        const half = 7 - notch;
        rect(ctx, color, x + 2 + i, y + wave + from, 1, half);
        rect(ctx, color, x + 2 + i, y + wave + from + h - half, 1, half);
      };
      column(INK, -1, 15);
      column(i > 16 ? "#b82a35" : "#e8402f", 0, 13);
      const letter = i - 4;
      LETTERS.forEach((row, line) => { if (row[letter] === "#") rect(ctx, "#ffffff", x + 2 + i, y + wave + 4 + line, 1, 1); });
    }
  }

  window.PixelNight = { paintStill, paintMoving, paintPole, paintFlag, CASTLE_W: 96, DOOR };
})();
