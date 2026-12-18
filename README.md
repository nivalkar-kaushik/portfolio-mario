# Playable portfolio

Four sections that are also four levels of a small platform game, in plain HTML, CSS and JavaScript: World 1-1 is the hero, World 1-2 is the skills, underground, World 1-3 is the projects, in the sea, and World 1-4 is the contact links, at night. No build step and no npm packages.

## Run locally

```sh
python3 -m http.server 8010 --bind 127.0.0.1
# then open http://localhost:8010
```

Opening `index.html` from disk also works.

## How it plays

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Left/Right arrows or A/D | On-screen arrows |
| Jump | Space, Up or W | Jump button |
| Enter the pipe | Down or S while standing on it | Down button |

In World 1-1, Claude Code is the power-up that turns a developer into a powerful engineer. Hit the first "?" block from below and the Claude Code mascot comes out. Catching it gives the character golden hair and a glow, more speed and a higher jump, and lets them smash bricks from below. The power-up lasts 15 seconds and blinks for the last 3. The look shows in every level; the extra speed and jump work in World 1-1 only. The other "?" blocks give a coin. A WORLD 1-1 signpost stands left of the pipe; `js/hero.js` places it from the pipe's position, and it is hidden below 1000px wide. The nav has GitHub and LinkedIn buttons beside "Let's Talk", "+ More" under the heading links to the skills, and the AI tag's sparkles blink unless "reduce motion" is on.

A green dragon with BUG on its shell guards the castle and breathes fire to the left every 3 seconds. The dragon and its fire throw the normal character back. The powered-up character is immune to fire and beats the dragon by touching it. When the power-up ends, the first "?" block holds the mascot again and a beaten dragon returns. The fire fades out at the left edge of the ledge, so the rest of the level is safe. Phones have no ledge, castle or dragon. With "reduce motion" turned on, the change is instant, nothing blinks or pulses, and the dragon stands still without fire.

The pipe leads down to World 1-2. Screens too narrow for the pipe leave it out along with its instructions and button.

In World 1-2 every skill is a block. Hitting it from below, clicking it or tapping it gives its coin once, and the counter runs to 29. The pipe on the right leads to World 1-3, and the "Back to World 1-1" link leads back up. The level is one screen tall. Below 1000px wide the skills become a wrapped grid to tap, and the character stands on the floor without controls. With "reduce motion" turned on, the blocks do not bump, no coins fly out, and the character starts on the floor.

World 1-3 is fully under water. The character comes out of the green pipe on the left and walks along the seabed, past two coins and a "?" block, to the stone arch on the right. Pressing Down inside the arch leads to World 1-4. The coins are not counted. Clicking a project card opens its details. Below 1000px wide the cards are two by two and the character has no controls; this layout is not tested and is cramped on phones.

In World 1-4 the character starts on a grass ledge on the left under a row of bricks; the "?" block in it gives one coin. The Email, LinkedIn and GitHub blocks sit in the middle under the sign and open by click, tap or Enter; jumping into one does nothing. Clicking Email opens a mail app and copies the address. The address is also shown under the blocks with a Copy button; where the browser refuses clipboard access, the button selects the address instead. Two golden steps lead up a cliff to the castle. Walking into its door shows a thumbs up, walks the character inside, sets off 6 fireworks and returns to World 1-1. With "reduce motion" turned on, the character stays at the door with a thumbs up and there are no fireworks. Below 1000px wide the blocks are a column to tap and there is no game.

## Structure

```
index.html              Markup and all text
css/hero.css            Shared colours, hero layout, nav buttons, tags, signpost, on-screen buttons
css/skills.css          Underground level: sizes, platforms, phone grid
css/projects.css        Sea level: cards, dialogs, sizes; also the wooden sign and pixel frames World 1-4 uses
css/contact.css         Night level: sign vines, speech bubble, contact blocks, address strip, sizes
js/sprites.js           Character (normal and powered-up), Claude Code mascot and coin pixel art
js/scenery.js           Tiles, terrain, castle, pipes, hills, clouds, cave
js/engine.js            Shared by all levels: physics, pipes, power-up, input, loop, drawing the player
js/dragon.js            Dragon and fire pixel art
js/hero.js              World 1-1: blocks, mascot, dragon behaviour, coins, messages
js/skills.js            World 1-2: skill blocks and coin counter
js/projects.js          World 1-3: level, cards, dialogs
js/projects-scene.js    Water, ruins, seabed, arch, bubbles, fish
js/projects-art.js      Card pictures, coral and weeds; drawing helpers World 1-4 uses
js/contact.js           World 1-4: links, copy button, "?" block, castle-door finish, fireworks
js/contact-scene.js     Night sky, floating islands, castle, cliff, waterfall, golden steps
assets/cv/cv.pdf        Resume file (sample content, not linked from the page)
assets/img/mushroom.svg Logo and browser tab icon
assets/img/skills/      Skill logos from Simple Icons (CC0), recoloured; rest.svg and fabric.svg are drawn for this site
assets/fonts/           Pixelify Sans (headings, hero) and Jersey 20 (skills text), both SIL Open Font License
```

The scripts measure the skill blocks on the page and use them as solid blocks, so moving them in CSS moves them in the game. The hero blocks are drawn by `js/hero.js`, lined up with the left edge of the heading. Keep `--clearance` in `css/hero.css` between 25 and 45: the character is 24 art pixels tall and jumps about 62, or about 88 when powered up. The matching limits for the skills level are at the top of `css/skills.css`.

## Before publishing

1. The site has no resume download. When the real resume is ready, put it at `assets/cv/cv.pdf`, remove its line from `.gitignore` and link it, for example from World 1-4.
2. Confirm the "Available for opportunities" line in `index.html` is what you want to say publicly.
3. The Claude Code mascot belongs to Anthropic. Check Anthropic's brand terms before using it in the game on a public site.

## Adding a skill

Copy an `<li class="skill" data-skill>` line in `index.html`, change the name, put its logo in `assets/img/skills/`, and update the "0/29" starting text. The level is sized for rows of at most 9 + 3 skills (Tools and AI); a longer row needs a smaller `--cell` in `css/skills.css`.

## Changing a script or stylesheet

Raise the `?v=8` number on the file links in the head of `index.html`, or returning visitors can get a mix of old and new files.

## Projects

Each card is an `<li data-card>` in `index.html`, and its "View Project" button opens the `<dialog>` whose id is in `data-open`. Card pictures are drawn in `js/projects-art.js` and named by `data-art`. The "More on GitHub" link is in the bottom strip.

The arch and the "?" block need about 43 art pixels of open water under the cards, set by `--bed` in `css/projects.css`. With less than 41 the block is left out, and with less than 36 the arch is left out too.

Water is an option of `js/engine.js`: a level turns it on by setting `stage.water` to the y of the water's surface in `build()`; World 1-3 sets it to 0, the top of the screen. Below it the character sinks slowly and walks slower, and jumps as on land. There is no swimming.
