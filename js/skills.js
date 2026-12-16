/*
 * World 1-2: the skills. Each [data-skill] item on the page is a solid block; hitting it
 * from below, clicking it or tapping it gives its coin once. Below 1000px wide the skills
 * wrap into a plain grid that is not solid, and the character only watches from the floor.
 * The exit pipe fires "skills:warp" on document, which brings the character to js/projects.js.
 */
(() => {
  "use strict";

  const sprites = window.PixelSprites;
  const scenery = window.PixelScenery;
  const { createStage, drawArrow, bumpElement, reducedMotion } = window.PixelEngine;
  const { TILE } = scenery;

  const section = document.querySelector("[data-skills]");
  const level = section.querySelector("[data-level]");
  const groups = [...section.querySelectorAll("[data-group]")];
  const skills = [...section.querySelectorAll("[data-skill]")];
  const count = section.querySelector("[data-count]");
  const PIPE_W = 26;

  let world = null;
  let arrived = false;
  let exitUsed = false;
  let collected = 0;

  const stage = createStage({
    root: section,
    back: section.querySelector("[data-layer-back]"),
    front: section.querySelector("[data-layer-front]"),
    threshold: .5,
    build,
    hit(solid) {
      if (solid.skill) hitSkill(solid.skill);
    },
    enter() {
      exitUsed = true;
      document.dispatchEvent(new CustomEvent("skills:warp"));
    },
    start() {
      arrived = true;
    },
    paintBack: (ctx) => ctx.drawImage(world.scene, 0, 0),
    paintFront,
  });

  /* ---------- World ---------- */

  function build({ width, height, groundY }, { read, measure }) {
    const ceiling = read("--ceiling");
    const playable = read("--playable") === 1;
    const frame = measure(level);
    const entry = {
      x: playable ? Math.max(2, frame.x - 36) : width - PIPE_W - 10,
      y: ceiling, w: PIPE_W, h: read("--entry"), hanging: true,
    };
    const exit = { x: Math.min(width - PIPE_W - 2, frame.x + frame.w + 14), y: groundY - 22, w: PIPE_W, h: 22 };

    const blocks = new Map(skills.map((skill) => {
      const cell = measure(skill);
      const face = measure(skill.querySelector("[data-block]"));
      return [skill, { x: cell.x, y: face.y, w: cell.w, h: face.h, skill }];
    }));

    // One brick strip per line of blocks in a group; a group has several lines once it wraps
    const strips = [];
    for (const group of groups) {
      const lines = new Map();
      for (const skill of group.querySelectorAll("[data-skill]")) {
        const block = blocks.get(skill);
        const line = lines.get(block.y) ?? { x: block.x, y: block.y, w: 0, h: block.h };
        line.w = block.x + block.w - line.x;
        lines.set(block.y, line);
      }
      strips.push(...lines.values());
    }

    const solids = [{ x: -TILE, y: groundY, w: width + TILE * 2, h: height }];
    if (playable) {
      solids.push({ x: -TILE, y: -TILE, w: width + TILE * 2, h: ceiling + TILE }, entry, exit, ...blocks.values());
    }

    world = { width, height, groundY, ceiling, entry, exit: playable ? exit : null, strips, blocks };
    world.scene = scenery.paintCave(world);
    stage.playable = playable;
    stage.solids = solids;
    stage.pipe = world.exit;

    if (arrived || reducedMotion.matches) {
      if (!playable || !arrived) stage.player.x = entry.x + (PIPE_W - stage.player.w) / 2;
    } else {
      stage.warpOut(entry);
    }
  }

  document.addEventListener("hero:warp", () => {
    if (!reducedMotion.matches) stage.warpOut(world.entry);
    section.scrollIntoView();
  });

  /* ---------- Skill blocks ---------- */

  function hitSkill(skill) {
    const face = skill.querySelector("[data-block]");
    bumpElement(face, 12);
    if (skill.classList.contains("is-used")) return;
    skill.classList.add("is-used");
    collected += 1;
    count.textContent = `${collected}/${skills.length}`;
    if (!reducedMotion.matches) stage.popCoin(world.blocks.get(skill));
    if (collected === skills.length) {
      count.textContent += " All clear!";
      stage.player.pose = sprites.thumb;
    }
  }

  for (const skill of skills) skill.addEventListener("click", () => hitSkill(skill));

  /* ---------- Drawing ---------- */

  function paintFront(ctx) {
    if (!world.exit || exitUsed) return;
    const bob = reducedMotion.matches ? 0 : Math.round(Math.sin(stage.clock * 5));
    drawArrow(ctx, world.exit.x + PIPE_W / 2, world.exit.y - (stage.onPipe() ? 41 : 15) - bob, true);
  }
})();
