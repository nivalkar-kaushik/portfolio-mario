/* The dragon that guards the castle, with BUG on its shell, and its fire. Both face left. Units are art pixels. */
(() => {
  "use strict";

  const { makeCanvas, render } = window.PixelSprites;
  const W = 42;
  const H = 36;
  const OUTLINE = "#160f1f";
  const GREEN = "#2fa52f";
  const LIGHT = "#7ddb4e";
  const SHADE = "#1b6f2a";
  const SHELL = "#155c33";
  const CREAM = "#fff0c4";
  const BELLY = "#f5b350";
  const BELLY_SHADE = "#cf7f2c";

  const LETTERS = [
    "ww..w.w..ww",
    "w.w.w.w.w..",
    "ww..w.w.w.w",
    "w.w.w.w.w.w",
    "ww...w...ww",
  ];

  function paint(step, mouthOpen) {
    const canvas = makeCanvas(W, H);
    const ctx = canvas.getContext("2d");
    const rect = (color, x, y, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const disc = (color, cx, cy, rx, ry) => {
      for (let dy = -ry; dy <= ry; dy++) {
        const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / ((ry + .5) * (ry + .5))));
        rect(color, cx - half, cy + dy, half * 2 + 1, 1);
      }
    };
    /* Rows of [x, width] from y down */
    const rows = (color, y, list) => list.forEach(([x, w], i) => rect(color, x, y + i, w, 1));

    // Tail
    rows(GREEN, 24, [[34, 4], [34, 6], [33, 8], [32, 8], [31, 8], [30, 7]]);
    rows(CREAM, 22, [[39, 1], [38, 2], [39, 2]]);

    // Spikes along the back
    rows(CREAM, 4, [[22, 1], [22, 2], [21, 3], [21, 4]]);
    rows(CREAM, 5, [[30, 1], [29, 2], [28, 3], [28, 4]]);
    rows(CREAM, 10, [[36, 2], [34, 4], [34, 3], [34, 2]]);
    rows(CREAM, 16, [[38, 2], [36, 4], [36, 3], [36, 2]]);

    // Legs; they take turns when walking
    const [front, backLeg] = step ? [-1, 1] : [0, 0];
    rect(SHADE, 26 + backLeg, 27, 7, 6);
    rect(CREAM, 24 + backLeg, 32, 9, 2);
    rect(GREEN, 14 + front, 27, 8, 6);
    rect(LIGHT, 15 + front, 27, 2, 5);
    rect(CREAM, 12 + front, 32, 10, 2);

    // Belly, then the shell with its light rim
    disc(GREEN, 18, 20, 7, 10);
    disc(BELLY, 15, 21, 4, 8);
    for (let y = 16; y < 29; y += 3) rect(BELLY_SHADE, 12, y, 6, 1);
    disc(CREAM, 27, 18, 11, 11);
    disc(SHELL, 28, 18, 10, 10);
    disc(GREEN, 28, 17, 9, 8);
    disc(SHELL, 28, 18, 8, 6);
    LETTERS.forEach((row, y) => [...row].forEach((key, x) => {
      if (key === "w") rect("#ffffff", 23 + x, 16 + y, 1, 1);
    }));

    // Arm
    rect(GREEN, 12, 18, 7, 4);
    rect(LIGHT, 12, 18, 6, 1);
    rect(CREAM, 10, 18, 2, 1);
    rect(CREAM, 9, 20, 3, 1);
    rect(CREAM, 10, 22, 3, 1);

    // Head: horns, skull, snout, jaw
    rows(CREAM, 0, [[18, 2], [17, 3], [16, 3], [15, 3]]);
    rows(CREAM, 1, [[11, 1], [11, 2], [11, 3]]);
    disc(GREEN, 14, 8, 6, 5);
    rows(LIGHT, 4, [[11, 5], [10, 3]]);
    rows(BELLY, 7, [[3, 8], [2, 9], [2, 10]]);
    rect(OUTLINE, 3, 7, 1, 1);
    rect("#ffffff", 9, 5, 3, 3);
    rect("#d3241c", 9, 6, 1, 2);
    rect(SHADE, 8, 4, 4, 1);
    if (mouthOpen) {
      rect("#7c1010", 5, 10, 8, 3);
      rows(BELLY, 13, [[5, 9], [6, 8]]);
      for (const x of [3, 6, 9]) rect("#ffffff", x, 10, 1, 1);
      for (const x of [6, 9]) rect("#ffffff", x, 12, 1, 1);
    } else {
      rect(OUTLINE, 3, 10, 9, 1);
      rows(BELLY, 11, [[4, 10], [5, 8]]);
      for (const x of [4, 7]) rect("#ffffff", x, 10, 1, 1);
    }

    // One dark pixel around the whole shape
    const result = makeCanvas(W + 2, H + 2);
    const resultCtx = result.getContext("2d");
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) resultCtx.drawImage(canvas, dx, dy);
    resultCtx.globalCompositeOperation = "source-in";
    resultCtx.fillStyle = OUTLINE;
    resultCtx.fillRect(0, 0, W + 2, H + 2);
    resultCtx.globalCompositeOperation = "source-over";
    resultCtx.drawImage(canvas, 1, 1);
    return result;
  }

  const FIRE = [
    ".......f..ff...f....",
    "...fffFfffFff..ff...",
    "..fFFFFFFFfFFff..f..",
    ".fFllllFFFFFfFFff...",
    "fFlllllllFFFFFff.ff.",
    ".fFllllFFFFfFFFf....",
    "..fFFFFFFFFfff..f...",
    "...fffFffff...ff....",
  ];

  window.PixelDragon = {
    walk: [paint(0, false), paint(1, false)],
    roar: paint(0, true),
    fire: [render(FIRE), render([...FIRE].reverse())],
    FEET: 34, // rows from the top of the drawing, without its outline, to the soles
  };
})();
