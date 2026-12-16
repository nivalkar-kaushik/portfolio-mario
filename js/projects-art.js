/* Project card pictures and the pixel-art helpers they share with the water scenery. Units are art pixels. */
(() => {
  "use strict";

  const { makeCanvas } = window.PixelSprites;
  const INK = "#14132b";

  /* ---------- Drawing helpers, in art pixels ---------- */

  function rect(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /* Rectangle whose corner rows are inset by the numbers in `corner` */
  function round(ctx, color, x, y, w, h, corner = [1]) {
    for (let row = 0; row < h; row++) {
      const inset = corner[Math.min(row, h - 1 - row)] ?? 0;
      rect(ctx, color, x + inset, y + row, w - inset * 2, 1);
    }
  }

  function disc(ctx, color, cx, cy, r) {
    for (let dy = -r; dy < r; dy++) {
      const half = Math.round(Math.sqrt(r * r - (dy + .5) ** 2));
      rect(ctx, color, cx - half, cy + dy, half * 2, 1);
    }
  }

  /* Paints one part of a picture and puts a one-pixel outline around its silhouette */
  function part(ctx, x, y, paint, ink = INK) {
    const { width, height } = ctx.canvas;
    const art = makeCanvas(width, height);
    const artCtx = art.getContext("2d");
    artCtx.translate(Math.round(x), Math.round(y));
    paint(artCtx);
    const shadow = makeCanvas(width, height);
    const shadowCtx = shadow.getContext("2d");
    shadowCtx.drawImage(art, 0, 0);
    shadowCtx.globalCompositeOperation = "source-in";
    rect(shadowCtx, ink, 0, 0, width, height);
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => ctx.drawImage(shadow, dx, dy));
    ctx.drawImage(art, 0, 0);
  }

  /* Calls `color(x, y)` for every pixel of a box centred on 0,0 and fills the ones that return a colour */
  function plot(ctx, half, color) {
    for (let y = -half; y < half; y++) {
      for (let x = -half; x < half; x++) {
        const fill = color(x + .5, y + .5);
        if (fill) rect(ctx, fill, x, y, 1, 1);
      }
    }
  }

  /* ---------- Scenery shared by the pictures and the background ---------- */

  const WEEDS = ["#0f5a2c", "#2c9a3f", "#7fdc4f"];
  const PINK = ["#a81f6c", "#f0489a", "#ff9fcb"];
  const PURPLE = ["#4b2aa0", "#8a55e6", "#c3a0ff"];

  /* Stacked colours from `top` to `bottom`, with a checkered row where two of them meet */
  function bands(ctx, colors, width, top, bottom) {
    colors.forEach((color, i) => {
      const y = Math.round(top + (bottom - top) * i / colors.length);
      rect(ctx, color, 0, y, width, bottom - y);
      if (i) for (let x = i % 2; x < width; x += 2) rect(ctx, color, x, y - 1, 1, 1);
    });
  }

  /* A swaying stalk with leaves on alternate sides */
  function weed(ctx, x, base, height, [dark, mid, light]) {
    for (let i = 0; i < height; i++) {
      const sway = Math.round(Math.sin(i * .28) * 1.5);
      rect(ctx, dark, x + sway - 1, base - i, 4, 1);
      rect(ctx, mid, x + sway, base - i, 2, 1);
      if (i > 3 && i % 6 === 0) {
        const side = i % 12 ? 1 : -1;
        const root = x + sway + (side > 0 ? 2 : -1);
        for (let j = 0; j < 4; j++) {
          rect(ctx, dark, root + j * side, base - i - j - 1, 1, 4);
          rect(ctx, j % 2 ? light : mid, root + j * side, base - i - j, 1, 2);
        }
      }
    }
    rect(ctx, light, x + Math.round(Math.sin((height - 1) * .28) * 1.5), base - height, 2, 2);
  }

  const CORAL = [
    [0, 0, 0, -11], [0, -4, -7, -8], [-7, -8, -8, -17], [-7, -8, -13, -11], [-13, -11, -14, -16],
    [0, -7, 6, -11], [6, -11, 8, -20], [6, -11, 13, -13], [13, -13, 14, -19], [0, -11, -2, -25], [-1, -17, 3, -22],
  ];

  function coral(ctx, x, base, scale, [dark, mid, light]) {
    part(ctx, x, base, (c) => {
      const stroke = (color, size) => CORAL.forEach(([x0, y0, x1, y1]) => {
        const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * scale);
        for (let i = 0; i <= steps; i++) {
          rect(c, color, (x0 + (x1 - x0) * i / steps) * scale, (y0 + (y1 - y0) * i / steps) * scale, size, size);
        }
      });
      stroke(dark, scale < .7 ? 3 : 4);
      stroke(mid, scale < .7 ? 2 : 3);
      stroke(light, 1);
    }, "#2a0f4a");
  }

  function rock(ctx, x, base, r) {
    part(ctx, 0, 0, (c) => {
      c.beginPath();
      c.rect(0, 0, ctx.canvas.width, base);
      c.clip();
      [[0, 1, "#3d3f9c"], [-.1, .84, "#5a63cf"], [-.24, .5, "#7d8cf0"]].forEach(([shift, size, color]) =>
        disc(c, color, Math.round(x + shift * r), Math.round(base + shift * r), Math.max(1, Math.round(r * size))));
      rect(c, "#b4c2ff", x - r * .5, base - r * .66, r * .4, 1);
      rect(c, "#2c2c7a", x + r * .2, base - r * .3, r * .3, 1);
      rect(c, "#2c2c7a", x + r * .36, base - r * .3, 1, r * .2);
    }, "#151647");
  }

  function sparkle(ctx, color, x, y, r) {
    rect(ctx, color, x - r, y, r * 2 + 1, 1);
    rect(ctx, color, x, y - r, 1, r * 2 + 1);
    if (r > 1) rect(ctx, color, x - 1, y - 1, 3, 3);
  }

  /* ---------- Card pictures. Each subject fits in 76 by 49 and stands on `g` ---------- */

  const DEEP = ["#12489f", "#1a5cb8", "#2d78cf"];

  function backdrop(ctx, w, h, g) {
    bands(ctx, ["#36b6f6", "#27a3f0", "#1a8fe8", "#137cdc", "#1069cc"], w, 0, h);
    for (let y = 0; y < g; y += 2) {
      const alpha = ((1 - y / g) * .22).toFixed(2);
      rect(ctx, `rgb(200 244 255 / ${alpha})`, w * .3 - y * .4, y, 9 + y * .1, 2);
      rect(ctx, `rgb(200 244 255 / ${alpha})`, w * .62 - y * .2, y, 14 + y * .1, 2);
    }
    for (let x = 4, i = 0; x < w + 8; x += 13, i++) disc(ctx, "#1470cf", x, g + 1, 6 + (i * 5) % 5);
    [[.1, .26], [.88, .2], [.8, .5]].forEach(([x, y], i) => {
      rect(ctx, "#c4f1ff", w * x, h * y, 3 - (i % 2), 3 - (i % 2));
    });
  }

  function seabed(ctx, w, h, g) {
    rect(ctx, "#1b4aa6", 0, g, w, h - g);
    for (let x = 0; x < w; x++) rect(ctx, "#3f78d4", x, g, 1, 2 + [0, 1, 2, 1, 0, 0, 1, 1][x % 8]);
    rect(ctx, "#86b8ff", 0, g, w, 1);
  }

  function shrine(ctx, x, g) {
    part(ctx, x, g - 24, (c) => {
      rect(c, DEEP[2], 7, 0, 4, 2);
      rect(c, DEEP[1], 3, 2, 12, 3);
      rect(c, DEEP[2], 0, 5, 18, 1);
      rect(c, DEEP[1], 0, 6, 18, 3);
      rect(c, DEEP[0], 3, 9, 12, 15);
      [1, 13].forEach((cx) => { rect(c, DEEP[1], cx, 9, 4, 15); rect(c, DEEP[2], cx, 9, 1, 15); });
      rect(c, DEEP[1], -1, 21, 20, 3);
      rect(c, DEEP[2], -1, 21, 20, 1);
    }, "#0c2f78");
  }

  function robot(ctx, x, y) {
    const white = "#ffffff", pale = "#c3d3ef", blue = "#2f7de1", deep = "#1c55ad", glow = "#3fe0ff";
    const draw = (paint) => part(ctx, x, y, paint);
    // Antenna, legs and feet
    draw((c) => { rect(c, pale, 16, 3, 2, 5); round(c, blue, 15, 0, 4, 4); rect(c, "#9fd0ff", 16, 1, 1, 1); });
    draw((c) => { rect(c, pale, 12, 39, 4, 5); rect(c, pale, 19, 39, 4, 5); });
    draw((c) => { round(c, blue, 9, 43, 7, 4, [2, 1]); rect(c, deep, 9, 46, 7, 1); rect(c, "#7db4f7", 11, 43, 2, 1); });
    draw((c) => { round(c, blue, 19, 43, 7, 4, [2, 1]); rect(c, deep, 19, 46, 7, 1); rect(c, "#7db4f7", 21, 43, 2, 1); });
    // Waving arm, then the resting arm
    draw((c) => { rect(c, pale, 25, 30, 6, 4); rect(c, white, 25, 30, 5, 2); rect(c, pale, 30, 26, 4, 7); rect(c, white, 30, 26, 2, 6); });
    draw((c) => { round(c, white, 30, 20, 6, 6, [1]); rect(c, pale, 34, 22, 2, 3); rect(c, white, 29, 22, 1, 2); rect(c, blue, 31, 26, 4, 1); });
    draw((c) => { round(c, white, 4, 29, 6, 8, [2, 1]); rect(c, pale, 8, 31, 2, 5); rect(c, blue, 4, 36, 5, 1); });
    draw((c) => { round(c, white, 3, 37, 6, 5, [1]); rect(c, pale, 6, 39, 3, 2); rect(c, INK, 5, 40, 1, 2); });
    // Body with a chest light
    draw((c) => {
      round(c, pale, 9, 27, 17, 13, [2, 1]);
      round(c, white, 9, 27, 14, 11, [2, 1]);
      rect(c, blue, 10, 38, 15, 1);
      disc(c, "#1c8fe0", 17, 33, 3);
      disc(c, glow, 17, 33, 2);
      rect(c, white, 16, 32, 1, 1);
    });
    // Head
    draw((c) => { round(c, blue, 2, 12, 5, 10, [1]); rect(c, "#7db4f7", 3, 13, 1, 7); round(c, deep, 28, 12, 5, 10, [1]); rect(c, blue, 28, 13, 3, 7); });
    draw((c) => {
      round(c, pale, 5, 6, 25, 20, [6, 4, 2, 1, 1]);
      round(c, white, 5, 6, 23, 18, [6, 4, 2, 1, 1]);
      round(c, INK, 8, 10, 19, 11, [2, 1]);
      round(c, "#12265e", 9, 11, 17, 9, [2, 1]);
      rect(c, "#24428f", 11, 11, 5, 1);
      [12, 20].forEach((ex) => {
        round(c, glow, ex, 13, 3, 4, [0]);
        rect(c, white, ex, 13, 1, 2);
      });
      rect(c, glow, 15, 17, 1, 1);
      rect(c, glow, 19, 17, 1, 1);
      rect(c, glow, 16, 18, 3, 1);
      rect(c, "#ffb3b3", 8, 22, 3, 1);
      rect(c, "#ffb3b3", 24, 22, 3, 1);
    });
  }

  const AMBER = ["#ffe78a", "#f5a91c", "#b96a0a", "#4f2703"];

  function tube(c, [light, face, shade], x, y, w, h, across = false) {
    const size = across ? h : w;
    const band = (color, at, thick) => (across ? rect(c, color, x, y + at, w, thick) : rect(c, color, x + at, y, thick, h));
    band(face, 0, size);
    band(light, 1, 2);
    band(shade, size - 3, 3);
  }

  /* The way out: along the top edge, then down behind the belt */
  function kafkaPipes(ctx, cx, g) {
    const vertical = (x, y, h) => part(ctx, cx + x, y, (c) => tube(c, AMBER, 0, 0, 9, h), AMBER[3]);
    const collar = (x, y) => part(ctx, cx + x - 1, y, (c) => tube(c, AMBER, 0, 0, 11, 4), AMBER[3]);
    part(ctx, cx + 14, g - 40, (c) => tube(c, AMBER, 0, 0, 16, 9, true), AMBER[3]);
    part(ctx, cx + 11, g - 41, (c) => tube(c, AMBER, 0, 0, 4, 11, true), AMBER[3]);
    vertical(28, g - 32, 33);
    part(ctx, cx + 27, g - 41, (c) => {
      round(c, AMBER[1], 0, 0, 11, 11, [3, 1, 1]);
      rect(c, AMBER[0], 1, 1, 6, 2);
      rect(c, AMBER[2], 8, 3, 3, 8);
    }, AMBER[3]);
    collar(28, g - 29);
    collar(28, g - 8);
  }

  function parcel(ctx, x, y, w, h) {
    part(ctx, x, y, (c) => {
      const tape = Math.round(w / 2) - 1;
      rect(c, "#d79a58", 0, 0, w, h);
      rect(c, "#f4c88c", 0, 0, w, 3);
      rect(c, "#b57a3d", 0, 3, w, 1);
      rect(c, "#b57a3d", w - 2, 4, 2, h - 4);
      rect(c, "#fff0cf", tape, 0, 3, Math.min(7, h - 2));
      rect(c, "#8f5a28", 2, h - 3, 3, 1);
    }, "#4a2608");
  }

  function conveyor(ctx, cx, g) {
    [-17, 9].forEach((x) => part(ctx, cx + x, g - 7, (c) => {
      rect(c, "#a5532a", 0, 0, 4, 8);
      rect(c, "#d98650", 0, 0, 1, 8);
      rect(c, "#a5532a", -1, 7, 6, 2);
    }, "#3d1a0a"));
    part(ctx, cx - 23, g - 17, (c) => {
      round(c, "#a01820", 0, 0, 42, 12, [4, 2, 1, 1]);
      round(c, "#e2332c", 0, 0, 42, 10, [4, 2, 1, 1]);
      rect(c, "#ff9078", 4, 0, 34, 1);
      round(c, "#5c0d16", 3, 3, 36, 6, [1]);
      [7, 16, 25, 34].forEach((x) => {
        disc(c, "#8d95a8", x + 1, 6, 3);
        disc(c, "#eef2fa", x + 1, 6, 2);
        rect(c, "#8d95a8", x + 1, 6, 1, 1);
      });
    }, "#33070c");
    parcel(ctx, cx - 12, g - 33, 14, 15);
    parcel(ctx, cx + 3, g - 29, 13, 11);
  }

  /* Two links at 45 degrees. Each lies over the other on one side, so they look interlocked */
  function chain(ctx, cx, cy) {
    const ring = (along, aside) => (x, y) => {
      const u = (x - y) * Math.SQRT1_2 - along;
      const v = (x + y) * Math.SQRT1_2 - aside;
      const du = Math.max(Math.abs(u) - 6.5, 0) * Math.sign(u);
      const length = Math.hypot(du, v);
      const d = length - 7.6;
      if (Math.abs(d) > 3.2) return null;
      if (Math.abs(d) > 2.4) return "#0a2358";
      const nx = (du + v) * Math.SQRT1_2 / length * d;
      const ny = (v - du) * Math.SQRT1_2 / length * d;
      const light = -(nx * .55 + ny * .85);
      if (light > 1.5) return "#8cc6ff";
      if (light > .4) return "#3f93f5";
      return light < -1.1 ? "#164a9f" : "#2270dd";
    };
    const upper = ring(9, -2.2);
    const lower = ring(-9, 2.2);
    ctx.save();
    ctx.translate(cx, cy);
    plot(ctx, 26, (x, y) => (x + y > 0 ? upper(x, y) || lower(x, y) : lower(x, y) || upper(x, y)));
    ctx.restore();
  }

  function seedling(ctx, cx, g) {
    part(ctx, cx, g, (c) => {
      for (let i = 0; i < 12; i++) {
        const half = Math.round(24 * Math.sqrt(1 - ((11.5 - i) / 13) ** 2)) - (i < 2 ? 3 : 0);
        rect(c, "#7a3f1d", -half, i - 11, half * 2, 1);
        rect(c, "#54280f", half * .45, i - 11, half * .55, 1);
      }
      [[-9, -10, 8], [-15, -6, 7], [-4, -5, 6], [5, -8, 4], [-20, -2, 5], [8, -3, 5]].forEach(([x, y, w]) => {
        rect(c, "#a96333", x, y, w, 2);
        rect(c, "#cf8a50", x, y, w - 2, 1);
      });
      [[-10, -3], [2, -9], [1, -2], [14, -5], [-17, -4], [17, -1]].forEach(([x, y]) => rect(c, "#3b1a08", x, y, 2, 1));
    }, "#2b1206");
    part(ctx, cx, g, (c) => {
      rect(c, "#2f9a2b", -2, -21, 4, 12);
      rect(c, "#86dd45", -2, -21, 1, 12);
      rect(c, "#1f6f22", 1, -21, 1, 12);
    }, "#0d3a14");
    // Leaf: the overlap of two circles, along a line from the stem to the tip
    const leaf = (side) => part(ctx, cx + side * 2, g - 20, (c) => plot(c, 26, (px, y) => {
      const x = px * side;
      const u = x * .86 - y * .51 - 11.5;
      const v = x * .51 + y * .86;
      if (Math.hypot(u, Math.abs(v) + 6.5) > 13.3) return null;
      if (Math.abs(v) < .55 && u < 8) return "#1f7a24";
      if (v < -3.6) return "#b9f26a";
      if (v < 0) return "#6fd23a";
      return v > 3.6 ? "#2a8a2a" : "#45b02f";
    }), "#0d3a14");
    leaf(-1);
    leaf(1);
  }

  const PICTURES = {
    bank(ctx, w, g, cx) {
      shrine(ctx, w - 20, g);
      coral(ctx, 8, g + 1, .9, PINK);
      weed(ctx, 18, g + 1, 18, WEEDS);
      weed(ctx, w - 4, g + 1, 12, WEEDS);
      robot(ctx, cx - 18, g - 44);
    },
    kafka(ctx, w, g, cx) {
      weed(ctx, 4, g + 1, 26, WEEDS);
      weed(ctx, 11, g + 1, 15, WEEDS);
      coral(ctx, w - 3, g + 1, .6, PINK);
      kafkaPipes(ctx, cx, g);
      conveyor(ctx, cx, g);
    },
    link(ctx, w, g, cx) {
      weed(ctx, 5, g + 1, 24, WEEDS);
      weed(ctx, 12, g + 1, 14, WEEDS);
      weed(ctx, w - 7, g + 1, 26, WEEDS);
      coral(ctx, w - 15, g + 1, .5, PINK);
      chain(ctx, cx, Math.round(Math.max(21, g * .54)));
      sparkle(ctx, "#ffffff", cx - 17, Math.round(g * .3), 2);
      sparkle(ctx, "#ffffff", cx + 18, Math.round(g * .78), 1);
    },
    farm(ctx, w, g, cx) {
      weed(ctx, 4, g + 1, 26, WEEDS);
      weed(ctx, w - 6, g + 1, 22, WEEDS);
      coral(ctx, 12, g + 1, .5, PINK);
      seedling(ctx, cx, g);
    },
  };

  /* Coral and weeds over the two lower corners of a card, so they stay clear of the button between them */
  function paintReef(canvas) {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const scale = clientWidth > 250 ? 2 : 1.5;
    const w = canvas.width = Math.round(clientWidth / scale);
    const h = canvas.height = Math.round(clientHeight / scale);
    const ctx = canvas.getContext("2d");
    weed(ctx, 7, h - 2, 25, WEEDS);
    weed(ctx, 14, h - 2, 13, WEEDS);
    rock(ctx, 5, h - 1, 7);
    coral(ctx, 18, h - 1, .5, PURPLE);
    weed(ctx, w - 9, h - 2, 23, WEEDS);
    weed(ctx, w - 17, h - 2, 12, WEEDS);
    coral(ctx, w - 20, h - 1, .45, PINK);
    rock(ctx, w - 6, h - 1, 8);
  }

  function paintPicture(box) {
    const { clientWidth, clientHeight } = box;
    if (!clientWidth || !clientHeight) return;
    const ratio = window.devicePixelRatio || 1;
    const fit = Math.min(clientWidth / 76, clientHeight / 49) * ratio;
    // Whole device pixels keep the art even; very small boxes scale freely to stay legible
    const scale = (fit >= 2 ? Math.floor(fit) : fit) / ratio;
    const w = Math.floor(clientWidth / scale);
    const h = Math.floor(clientHeight / scale);
    const canvas = makeCanvas(w, h);
    canvas.style.width = `${w * scale}px`;
    canvas.style.height = `${h * scale}px`;
    canvas.style.left = `${Math.floor((clientWidth - w * scale) / 2)}px`;
    const ctx = canvas.getContext("2d");
    const g = h - Math.max(4, Math.round(h * .1));
    backdrop(ctx, w, h, g);
    seabed(ctx, w, h, g);
    PICTURES[box.dataset.art](ctx, w, g, Math.floor(w / 2));
    // Stepped corners
    [4, 2, 1, 1].forEach((inset, row) => {
      [row, h - 1 - row].forEach((y) => {
        ctx.clearRect(0, y, inset, 1);
        ctx.clearRect(w - inset, y, inset, 1);
      });
    });
    box.replaceChildren(canvas);
  }

  function paintStar(canvas) {
    canvas.width = canvas.height = 27;
    const corners = Array.from({ length: 10 }, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? 6.6 : 13;
      return [Math.cos(angle) * r, Math.sin(angle) * r];
    });
    const inside = (x, y) => corners.reduce((hit, [ax, ay], i) => {
      const [bx, by] = corners[(i + 9) % 10];
      return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !hit : hit;
    }, false);
    part(canvas.getContext("2d"), 13, 14, (c) => plot(c, 13, (x, y) => {
      if (!inside(x, y)) return null;
      if (!inside(x - 1.6, y - 2)) return "#fff3a6";
      if (!inside(x + 1.8, y + 2)) return "#e08a12";
      return "#ffcf2a";
    }), "#3a1c00");
  }

  window.PixelArt = {
    rect, disc, part, bands, weed, coral, rock, WEEDS, PINK, PURPLE, paintPicture, paintReef, paintStar,
  };
})();
