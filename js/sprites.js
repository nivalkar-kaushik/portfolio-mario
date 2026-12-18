/* Character-map pixel art. Each letter is one art pixel, "." is transparent. */
(() => {
  "use strict";

  const PALETTE = {
    h: "#1a1416", // hair
    H: "#4b4148", // curl highlight
    e: "#241815", // beard, brows, pupils
    s: "#e9a166", // skin
    S: "#bd7440", // skin shade
    g: "#0d0d14", // mascot eyes
    w: "#ffffff",
    r: "#a3264a", // checked shirt
    R: "#5a1630", // shirt check
    j: "#2f6cc0", // jeans
    J: "#1d4580", // jeans shade
    c: "#d8232f", // sneakers
    b: "#f7f4ee", // sneaker toe and sole
    o: "#d97757", // Claude Code mascot
    y: "#ffd43b", // coin
    Y: "#d98a00", // coin shade
    k: "#ffc21f", // powered-up hair
    K: "#fff3a6", // powered-up hair highlight
    f: "#cf2a0e", // fire
    F: "#ff8a1f", // fire, inner
    l: "#ffeaa0", // fire, core
  };

  /* The character looks right: curly hair, full beard, checked shirt, jeans and sneakers */
  const HEAD = [
    ".....hhh.hhhh.....",
    "...hhHHhhhHHhhh...",
    "..hHHhhhHHhhhHHhh.",
    ".hhHhhHHhhhHHhhHh.",
    "hhhhhHHhhHHhhhHhhh",
    ".hHHhhhhhHhhhHHhh.",
    "hhHhhHHhsssssHhh..",
    "..hhhhhseeesseee..",
    "..hhsshsswesswe...",
    "...hsSssswesswes..",
    "....seesssssssSs..",
    "....eeesseeeeee...",
    ".....eeeeeSSSee...",
    "......eeeeeeee....",
    ".......eeeeee.....",
  ];

  /* Powered-up hair: golden spikes that stand 3 rows above the normal head. The beard stays dark. */
  const POWER_HEAD = [
    ".......k..........",
    "...k..kk...k......",
    "...kk.kKk.kk..k...",
    "k..kKkkKkkKk.kk...",
    "kk.kKKkKKkKKkKk.k.",
    ".kkkKKkKKkKKkKkkk.",
    ".kkKkKKkKKkKKkKk..",
    "kkkKKkKKkKKkKkkkk.",
    ".kkkKkkKkkKkkKkk..",
    ...HEAD.slice(6).map((row) => row.replaceAll("h", "k").replaceAll("H", "K")),
  ];

  const IDLE = [
    ".....rRrsswrRr....",
    "....rrRrrwrrRrr...",
    "...RRRRRRwRRRRRR..",
    "...rrrRrrrrrRrrr..",
    "...rrRRRRwRRRRrr..",
    "...ssrRrrrrrRrss..",
    "...ssjjjjjjjjjss..",
    "....jjjjjjjjjj....",
    "....jjjJ.jjjjJ....",
    "....jjjJ..jjjJ....",
    "....cccbb.cccbb...",
  ];

  const RUN_A = [
    ".....rRrsswrR.....",
    "....rrRrrwrrRrr...",
    "..rRRRRRRwRRRRRss.",
    ".rrrrrRrrrrrRrrss.",
    ".ssrrRRRRwRRRr....",
    ".ss..rRrrrrrRr....",
    "....jjjjjjjjjjj...",
    "...jjjjjjjjjjjjj..",
    "..Jjjjj....jjjjj..",
    ".ccJJ.......Jjccb.",
    ".ccb.........ccbb.",
  ];

  const RUN_B = [
    ".....rRrsswrR.....",
    ".....rRrrwrrRr....",
    "....RRRRRwRRRRR...",
    "....rrrRrrrrRrr...",
    "....RRrssRwRRRR...",
    ".....rrssrrrRr....",
    ".....jjjjjjjjj....",
    "......jjjjjjj.....",
    "....JJJjjjjj......",
    "...ccJ.jjjJ.......",
    "...ccb.cccbb......",
  ];

  const JUMP = [
    ".ss..rRrsswrRr.ss.",
    ".rrrrrRrrwrrRrrrr.",
    "..RRRRRRRwRRRRRR..",
    ".....rRrrrrrRr....",
    "....RRRRRwRRRRR...",
    ".....rRrrrrrRr....",
    "....jjjjjjjjjjj...",
    "...jjjjjjjjjjjjj..",
    "..Jjjjj...jjjjjj..",
    "..ccJJ.....Jjccb..",
    "..ccb.......ccbb..",
  ];

  /* Thumbs-up pose, below the first 13 rows of the head. Its raised arm makes the rows wider than the other poses. */
  const THUMB_REST = [
    "......eeeeeeee......",
    ".......eeeeee...ss..",
    ".....rRrsswrRr..sss.",
    "....rrRrrwrrRrr.ssSS",
    "...RRRRRRwRRRRRrssss",
    "...rrrRrrrrrRrrRssSS",
    "...rrRRRRwRRRRRrr...",
    "...ssrRrrrrrRrr.....",
    "...ssjjjjjjjjj......",
    ...IDLE.slice(7),
  ];

  const PRIZE = [
    "..oooooooooooo..",
    "..oooooooooooo..",
    "..oogoooooogoo..",
    "..oogoooooogoo..",
    "oooooooooooooooo",
    "oooooooooooooooo",
    "..oooooooooooo..",
    "..oooooooooooo..",
    "...o.o....o.o...",
    "...o.o....o.o...",
  ];

  const COIN = [
    "..yyyy..",
    ".ywwyyY.",
    "ywyyyYyY",
    "ywyyyYyY",
    "ywyyyYyY",
    "ywyyyYyY",
    "ywyyyYyY",
    "ywyyyYyY",
    ".yyyyYY.",
    "..YYYY..",
  ];

  const OUTLINE = "#160f1f";

  function makeCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  /* Render a map with a 1px outline. The result is 2px wider and taller than the map. */
  function render(rows) {
    const width = Math.max(...rows.map((row) => row.length));
    const canvas = makeCanvas(width + 2, rows.length + 2);
    const ctx = canvas.getContext("2d");
    const eachPixel = (paint) => rows.forEach((row, y) => {
      [...row].forEach((key, x) => { if (key !== ".") paint(key, x + 1, y + 1); });
    });
    ctx.fillStyle = OUTLINE;
    eachPixel((_, x, y) => {
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
    });
    eachPixel((key, x, y) => {
      ctx.fillStyle = PALETTE[key];
      ctx.fillRect(x, y, 1, 1);
    });
    return canvas;
  }

  /* The sprite with a golden glow `spread` pixels wide behind it, on a canvas with GLOW_PAD free pixels around it */
  const GLOW_PAD = 5;
  function glow(art, spread) {
    const canvas = makeCanvas(art.width + GLOW_PAD * 2, art.height + GLOW_PAD * 2);
    const ctx = canvas.getContext("2d");
    for (const [radius, color] of [[spread, "#ffd84a66"], [spread - 2, "#fff3a6aa"]]) {
      const shape = makeCanvas(canvas.width, canvas.height);
      const shapeCtx = shape.getContext("2d");
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy <= radius * radius + 1) shapeCtx.drawImage(art, GLOW_PAD + dx, GLOW_PAD + dy);
        }
      }
      shapeCtx.globalCompositeOperation = "source-in";
      shapeCtx.fillStyle = color;
      shapeCtx.fillRect(0, 0, shape.width, shape.height);
      ctx.drawImage(shape, 0, 0);
    }
    ctx.drawImage(art, GLOW_PAD, GLOW_PAD);
    return canvas;
  }

  /* Each normal pose maps to its powered-up version: two glow frames and how far they reach left of and above the pose */
  const powered = new Map();
  function pose(body, beardRows = 0) {
    const join = (head) => [...head.slice(0, head.length - beardRows), ...body];
    const normal = render(join(HEAD));
    const strong = render(join(POWER_HEAD));
    powered.set(normal, {
      frames: [glow(strong, 4), glow(strong, 5)],
      left: GLOW_PAD,
      above: GLOW_PAD + strong.height - normal.height,
    });
    return normal;
  }

  window.PixelSprites = {
    makeCanvas,
    render,
    idle: pose(IDLE),
    run: [pose(RUN_A), pose(RUN_B)],
    jump: pose(JUMP),
    thumb: pose(THUMB_REST, 2), // brings its own last two beard rows
    powered,
    prize: render(PRIZE),
    coin: render(COIN),
  };
})();
