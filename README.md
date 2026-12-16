# Playable portfolio

Four sections that are also four levels of a small platform game, in plain HTML, CSS and JavaScript: World 1-1 is the hero, World 1-2 is the skills, underground, World 1-3 is the projects, in the sea, and World 1-4 is the contact links, at night. No build step and no npm packages.

## Run locally

```sh
python3 -m http.server 8010 --bind 127.0.0.1
# then open http://localhost:8010
```

Opening `index.html` from disk also works, but some browsers open the PDF in a tab instead of downloading it.

## How it plays

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Left/Right arrows or A/D | On-screen arrows |
| Jump | Space, Up or W | Jump button |
| Enter the pipe | Down or S while standing on it | Down button |

Hit the "Download Resume" block from below and the Claude Code mascot comes out. Touching it downloads the resume. Clicking the block, or pressing Enter on it, downloads the resume without playing.

The pipe leads down to World 1-2. Screens too narrow for the pipe, such as phones, leave it out along with its instructions and button.

In World 1-2 every skill is a block. Hitting it from below, clicking it or tapping it gives its coin once, and the counter runs to 29. The pipe on the right leads to World 1-3, and the "Back to World 1-1" link leads back up. The level is one screen tall. Below 1000px wide the skills become a wrapped grid to tap, and the character stands on the floor without controls. With "reduce motion" turned on, the blocks do not bump, no coins fly out, and the character starts on the floor.

World 1-3 is fully under water. The character comes out of the green pipe on the left and walks along the seabed, past two coins and a "?" block, to the stone arch on the right. Pressing Down inside the arch leads to World 1-4. The coins are not counted. Clicking a project card opens its details. Below 1000px wide the cards are two by two and the character has no controls; this layout is not tested and is cramped on phones.

In World 1-4 the Email, LinkedIn and GitHub blocks open by click, tap or Enter; jumping into one does nothing. Clicking Email also copies the address. Three steps lead up to a flagpole. Touching it raises the flag, walks the character into the castle, sets off 3 to 7 fireworks depending on how high the pole was caught, and returns to World 1-1. With "reduce motion" turned on, the flag goes straight up and the character stays in the level. Below 1000px wide the blocks are a column to tap and there is no game.

## Structure

```
index.html              Markup and all text
css/hero.css            Shared colours, hero layout, on-screen buttons
css/skills.css          Underground level: sizes, platforms, phone grid
css/projects.css        Sea level: cards, dialogs, sizes; also the wooden sign and pixel frames World 1-4 uses
css/contact.css         Night level: contact blocks, sizes
js/sprites.js           Character, Claude Code mascot and coin pixel art
js/scenery.js           Tiles, terrain, castle, pipes, hills, clouds, cave
js/engine.js            Shared by all levels: physics, pipes, input, loop, drawing the player
js/hero.js              World 1-1: prize (the mascot), resume download, coins
js/skills.js            World 1-2: skill blocks and coin counter
js/projects.js          World 1-3: level, cards, dialogs
js/projects-scene.js    Water, ruins, seabed, arch, bubbles, fish
js/projects-art.js      Card pictures, coral and weeds; drawing helpers World 1-4 uses
js/contact.js           World 1-4: links, flagpole finish, fireworks
js/contact-scene.js     Night sky, castle, steps, flag
assets/cv/cv.pdf        Resume file (sample content)
assets/img/mushroom.svg Logo and browser tab icon
assets/img/skills/      Skill logos from Simple Icons (CC0), recoloured; rest.svg and fabric.svg are drawn for this site
assets/fonts/           Pixelify Sans (headings, hero) and Jersey 20 (skills text), both SIL Open Font License
```

The scripts measure the two hero buttons and the skill blocks on the page and use them as solid blocks, so moving them in CSS moves them in the game. Keep `--clearance` in `css/hero.css` between 25 and 45: the character is 24 art pixels tall and jumps about 62. The matching limits for the skills level are at the top of `css/skills.css`.

## Before publishing

1. Put the real resume at `assets/cv/cv.pdf` and remove its line from `.gitignore`. Git ignores the file while it is sample text, so "Download Resume" does not work in a fresh clone.
2. Confirm the "Available for opportunities" line in `index.html` is what you want to say publicly.
3. The Claude Code mascot belongs to Anthropic. Check Anthropic's brand terms before using it in the game on a public site.

## Adding a skill

Copy an `<li class="skill" data-skill>` line in `index.html`, change the name, put its logo in `assets/img/skills/`, and update the "0/29" starting text. The level is sized for rows of at most 9 + 3 skills (Tools and AI); a longer row needs a smaller `--cell` in `css/skills.css`.

## Changing a script or stylesheet

Raise the `?v=4` number on the file links in the head of `index.html`, or returning visitors can get a mix of old and new files.

## Projects

Each card is an `<li data-card>` in `index.html`, and its "View Project" button opens the `<dialog>` whose id is in `data-open`. Card pictures are drawn in `js/projects-art.js` and named by `data-art`. The "More on GitHub" link is in the bottom strip.

The arch and the "?" block need about 43 art pixels of open water under the cards, set by `--bed` in `css/projects.css`. With less than 41 the block is left out, and with less than 36 the arch is left out too.

Water is an option of `js/engine.js`: a level turns it on by setting `stage.water` to the y of the water's surface in `build()`; World 1-3 sets it to 0, the top of the screen. Below it the character sinks slowly and walks slower, and jumps as on land. There is no swimming.
