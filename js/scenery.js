/* Background drawing: terrain, castle, pipe, hills, clouds and tiles. Units are art pixels. */
(() => {
  "use strict";

  const { makeCanvas } = window.PixelSprites;
  const TILE = 16;

  function rect(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function disc(ctx, color, cx, cy, r) {
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.round(Math.sqrt(r * r - dy * dy));
      rect(ctx, color, cx - half, cy + dy, half * 2, 1);
    }
  }

  function tile(paint) {
    const canvas = makeCanvas(TILE, TILE);
    paint(canvas.getContext("2d"));
    return canvas;
  }

  function brickTile(gap, face, light, shade) {
    return tile((ctx) => {
      rect(ctx, gap, 0, 0, 16, 16);
      [[0, 0, 7], [8, 0, 7], [0, 8, 3], [4, 8, 7], [12, 8, 4]].forEach(([x, y, w]) => {
        rect(ctx, face, x, y, w, 7);
        rect(ctx, light, x, y, w, 1);
        rect(ctx, shade, x, y + 6, w, 1);
      });
    });
  }

  const brick = brickTile("#5f2613", "#c4652b", "#e98f4b", "#994519");
  /* A piece of a smashed brick */
  const brickChip = makeCanvas(6, 6);
  brickChip.getContext("2d").drawImage(brick, 1, 1, 6, 6, 0, 0, 6, 6);

  const caveBrick = brickTile("#06222f", "#17708f", "#5cc7dd", "#0d4a63");

  const caveStone = tile((ctx) => {
    rect(ctx, "#06222f", 0, 0, 16, 16);
    rect(ctx, "#17708f", 0, 0, 15, 15);
    rect(ctx, "#5cc7dd", 0, 0, 15, 1);
    rect(ctx, "#5cc7dd", 0, 0, 1, 15);
    rect(ctx, "#0d4a63", 1, 13, 14, 2);
    rect(ctx, "#0d4a63", 13, 1, 2, 14);
    rect(ctx, "#2f93b0", 4, 4, 6, 2);
    rect(ctx, "#2f93b0", 4, 4, 2, 5);
  });

  function questionTile(used) {
    const [face, light, shade, mark] = used
      ? ["#9a6a3c", "#b98a58", "#6b4423", "#6b4423"]
      : ["#ffc928", "#fff0a8", "#c97a00", "#7a3d00"];
    return tile((ctx) => {
      rect(ctx, "#3a1c00", 0, 0, 16, 16);
      rect(ctx, face, 1, 1, 14, 14);
      rect(ctx, light, 1, 1, 14, 1);
      rect(ctx, light, 1, 1, 1, 14);
      rect(ctx, shade, 1, 14, 14, 1);
      rect(ctx, shade, 14, 1, 1, 14);
      [[3, 3], [12, 3], [3, 12], [12, 12]].forEach(([x, y]) => rect(ctx, shade, x, y, 1, 1));
      if (used) return;
      rect(ctx, mark, 6, 3, 4, 2);
      rect(ctx, mark, 5, 4, 2, 2);
      rect(ctx, mark, 9, 4, 2, 3);
      rect(ctx, mark, 7, 7, 3, 2);
      rect(ctx, mark, 7, 8, 2, 2);
      rect(ctx, mark, 7, 11, 2, 2);
    });
  }

  function fillTiles(ctx, art, x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    for (let ty = y; ty < y + h; ty += TILE) {
      for (let tx = x; tx < x + w; tx += TILE) ctx.drawImage(art, tx, ty);
    }
    ctx.restore();
  }

  /* Brick body with a grass cap. `taper` insets the lowest row for floating ledges. */
  function terrain(ctx, x, y, w, h, taper = 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h - (taper ? 8 : 0));
    ctx.rect(x + taper, y, w - taper, h);
    ctx.clip();
    for (let ty = y + 4; ty < y + h; ty += TILE) {
      for (let tx = x; tx < x + w; tx += TILE) ctx.drawImage(brick, tx, ty);
    }
    ctx.restore();
    rect(ctx, "#2f7d1c", x, y, w, 6);
    for (let gx = 0; gx < w; gx++) {
      const drop = [0, 1, 2, 3, 3, 2, 1, 0, 1, 2, 2, 1][gx % 12];
      rect(ctx, "#2f7d1c", x + gx, y + 6, 1, drop);
      rect(ctx, "#57b92b", x + gx, y + 1, 1, 3 + drop);
    }
    rect(ctx, "#a6ea4f", x, y, w, 2);
  }

  function roof(ctx, x, y, w) {
    const steps = Math.ceil(w / 2);
    for (let i = 0; i < steps; i++) {
      const rowW = w - i * 2;
      rect(ctx, "#e5453b", x + i, y - i * 2 - 2, rowW, 2);
      rect(ctx, "#a82a30", x + i + Math.ceil(rowW * .6), y - i * 2 - 2, Math.floor(rowW * .4), 2);
    }
    return y - steps * 2;
  }

  function tower(ctx, x, base, w, h) {
    const top = base - h;
    rect(ctx, "#525a86", x - 1, top, w + 2, h);
    rect(ctx, "#dfe3f2", x, top, w, h);
    rect(ctx, "#b0b7d3", x + Math.ceil(w * .65), top, Math.floor(w * .35), h);
    rect(ctx, "#525a86", x - 2, top, w + 4, 4);
    rect(ctx, "#c9cfe4", x - 1, top + 1, w + 2, 2);
    rect(ctx, "#39406b", x + w / 2 - 1, top + 9, 3, 6);
    return roof(ctx, x - 2, top, w + 4);
  }

  function castle(ctx, x, base) {
    const flagTop = tower(ctx, x + 28, base, 16, 44);
    rect(ctx, "#525a86", x + 35, flagTop - 8, 1, 9);
    rect(ctx, "#ffcf33", x + 36, flagTop - 8, 7, 4);
    rect(ctx, "#525a86", x + 9, base - 27, 54, 27);
    rect(ctx, "#ccd2e6", x + 10, base - 24, 52, 24);
    for (let cx = 10; cx < 62; cx += 8) rect(ctx, "#ccd2e6", x + cx, base - 28, 5, 5);
    [[16, 18], [44, 18], [20, 10], [50, 9]].forEach(([bx, by]) => rect(ctx, "#a9b1cf", x + bx, base - by, 6, 2));
    disc(ctx, "#39406b", x + 36, base - 10, 6);
    rect(ctx, "#39406b", x + 30, base - 10, 12, 10);
    rect(ctx, "#7a4a2a", x + 32, base - 9, 8, 9);
    rect(ctx, "#39406b", x + 35, base - 9, 1, 9);
    tower(ctx, x + 2, base, 12, 34);
    tower(ctx, x + 58, base, 12, 34);
  }

  function pipe(ctx, x, y, w, h) {
    const column = (px, py, pw, ph) => {
      rect(ctx, "#0f3d12", px, py, pw, ph);
      rect(ctx, "#2fa42f", px + 1, py + 1, pw - 2, ph - 1);
      rect(ctx, "#9bea6a", px + 3, py + 1, 3, ph - 1);
      rect(ctx, "#1d7420", px + pw - 6, py + 1, 5, ph - 1);
    };
    column(x + 2, y + 8, w - 4, h - 8);
    column(x, y, w, 9);
    rect(ctx, "#0f3d12", x, y + 8, w, 1);
  }

  function hill(ctx, cx, base, r, color, light) {
    disc(ctx, color, cx, base + Math.round(r * .35), r);
    disc(ctx, light, cx - Math.round(r * .3), base - Math.round(r * .25), Math.max(2, Math.round(r * .12)));
    disc(ctx, light, cx + Math.round(r * .25), base - Math.round(r * .1), Math.max(2, Math.round(r * .09)));
  }

  function cloud(size) {
    const puffs = [[10, 14, 7], [21, 10, 10], [33, 13, 8], [42, 16, 5]]
      .map((puff) => puff.map((n) => Math.round(n * size)));
    const canvas = makeCanvas(Math.round(50 * size), Math.round(20 * size));
    const ctx = canvas.getContext("2d");
    puffs.forEach(([x, y, r]) => disc(ctx, "#b9e0ff", x, y, r));
    puffs.forEach(([x, y, r]) => disc(ctx, "#ffffff", x, y - 2, r - 1));
    return canvas;
  }

  /* Paint everything that never moves into one offscreen canvas. */
  function paintScene(world) {
    const canvas = makeCanvas(world.width, world.height);
    const ctx = canvas.getContext("2d");
    const { groundY, width, ledge } = world;
    for (let x = 20, i = 0; x < width + 40; x += 74, i++) {
      hill(ctx, x, groundY, 30 + (i % 3) * 8, "#4fb0e8", "#7cc9f4");
    }
    for (let x = 60, i = 0; x < width + 20; x += 118, i++) {
      hill(ctx, x, groundY, 15 + (i % 2) * 6, "#37983a", "#63c24a");
    }
    // Without the ledge the castle stands on the ground, if there is room beside the pipe
    const clearX = world.pipe ? world.pipe.x + world.pipe.w + 4 : 142;
    if (!ledge && width - 78 >= clearX) castle(ctx, width - 78, groundY);
    terrain(ctx, 0, groundY, width, world.height - groundY);
    if (ledge) {
      castle(ctx, width - 80, ledge.y);
      terrain(ctx, ledge.x, ledge.y, ledge.w, ledge.h, 10);
    }
    if (world.pipe) pipe(ctx, world.pipe.x, world.pipe.y, world.pipe.w, world.pipe.h);
    return canvas;
  }

  /* Everything that never moves in the underground level */
  function paintCave(world) {
    const canvas = makeCanvas(world.width, world.height);
    const ctx = canvas.getContext("2d");
    const { width, height, groundY, ceiling, entry, exit, strips } = world;
    fillTiles(ctx, caveBrick, 0, 0, width, ceiling);
    fillTiles(ctx, caveStone, 0, groundY, width, height - groundY);
    for (const strip of strips) {
      fillTiles(ctx, caveBrick, strip.x, strip.y, strip.w, strip.h);
      rect(ctx, "#06222f", strip.x + strip.w - 1, strip.y, 1, strip.h);
    }
    ctx.save();
    ctx.translate(0, entry.y + entry.h);
    ctx.scale(1, -1);
    pipe(ctx, entry.x, 0, entry.w, entry.h);
    ctx.restore();
    if (exit) pipe(ctx, exit.x, exit.y, exit.w, exit.h);
    return canvas;
  }

  window.PixelScenery = {
    TILE,
    brick,
    brickChip,
    question: questionTile(false),
    questionUsed: questionTile(true),
    clouds: [cloud(1), cloud(.7), cloud(.5)],
    paintScene,
    paintCave,
  };
})();
