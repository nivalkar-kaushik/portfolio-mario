/* Character-map pixel art. Each letter is one art pixel, "." is transparent. */
(() => {
  "use strict";

  const PALETTE = {
    h: "#2b1a17", // hair and beard
    H: "#4a2e27", // hair highlight
    s: "#f0b27e", // skin
    S: "#cf8753", // skin shade
    g: "#0d0d14", // glasses, mascot eyes
    w: "#ffffff",
    r: "#e5352f", // hoodie
    R: "#a91f27", // red shade
    j: "#3a5db0", // jeans
    J: "#263f80", // jeans shade
    b: "#f4f1e8", // shoes
    B: "#b9b3a2", // shoe sole
    o: "#d97757", // Claude Code mascot
    y: "#ffd43b", // coin
    Y: "#d98a00", // coin shade
  };

  const HEAD = [
    "....hhhhhhhh....",
    "...hhHHHhhhhh...",
    "..hhHHhhhhhhhh..",
    "..hhhhhhhhhhhh..",
    "..hhhhsssshhss..",
    "..hhsssssssssss.",
    "..hsggggggggggg.",
    "..hSgwwgsgwwwg..",
    "..hSggggsggggg..",
    "..hhssssssSSss..",
    "..hhhshhhhhhhh..",
    "...hhhhhwwwhhh..",
    "....hhhhhhhhh...",
  ];

  const IDLE = [
    "...rrrRwwRrrr...",
    "..rrrrrwrwrrrr..",
    "..rrRrrwrwrRrr..",
    "..rrRrrrrrrRrr..",
    "..ssRrRRRRrRss..",
    "....RrrrrrrR....",
    "....jjjjjjjj....",
    "....jjjjjjjj....",
    "....jjj..jjj....",
    "....jjJ..jjJ....",
    "....bbbb.bbbb...",
  ];

  const RUN_A = [
    "...rrrRwwRrr....",
    "..rrrrrwrwrrrr..",
    ".rrrRrrwrwrRrrs.",
    ".rrRrrrrrrrRrrs.",
    ".ssRrrRRRRrR....",
    "....rrrrrrrr....",
    "....jjjjjjjjj...",
    "...jjjjjjjjjjj..",
    "..Jjjj....jjjj..",
    ".bbJJ......jjbb.",
    ".bb.........bbb.",
  ];

  const RUN_B = [
    "...rrrRwwRrr....",
    "...rrrrwrwrrr...",
    "...rrRrwrRrrr...",
    "...rrrRrrRrrr...",
    "....rrssRrRR....",
    "....rrrrrrrr....",
    ".....jjjjjj.....",
    ".....jjjjjj.....",
    "....JJJjjj......",
    "...bbJ.jjj......",
    "...bb..bbbb.....",
  ];

  const JUMP = [
    ".ss.rrRwwRrr.ss.",
    ".rrrrrrwrwrrrrr.",
    "..rrrrrwrwrrrr..",
    "....Rrrrrrrr....",
    "....rrRRRRrr....",
    "....rrrrrrrr....",
    "....jjjjjjjjj...",
    "...jjjjjjjjjjj..",
    "..Jjjj...jjjjj..",
    "..bbJ.....jjbb..",
    "..bb.......bbb..",
  ];

  /* Thumbs-up pose; its raised arm makes the rows wider than the other poses */
  const THUMB = [
    ...HEAD.slice(0, 11),
    "...hhhhhwwwhhh..s.",
    "....hhhhhhhhh...s.",
    "...rrrRwwRrrr.ssss",
    "..rrrrrwrwrrr.ssss",
    "..rrRrrwrwrRrrssS.",
    "..rrRrrrrrrRrrrr..",
    "..ssRrRRRRrRrrr...",
    "....RrrrrrrR......",
    ...IDLE.slice(6),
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

  window.PixelSprites = {
    makeCanvas,
    idle: render([...HEAD, ...IDLE]),
    run: [render([...HEAD, ...RUN_A]), render([...HEAD, ...RUN_B])],
    jump: render([...HEAD, ...JUMP]),
    thumb: render(THUMB),
    prize: render(PRIZE),
    coin: render(COIN),
  };
})();
