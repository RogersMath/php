# Panthers Help Panthers

A free, open story game about helping college friends get unstuck. Players listen, ask questions and suggest next steps, and a guide points them to official Palm Beach State College pages for anything that depends on college rules. **Panthers help Panthers.**

An independent project by Jesse Rogers. It is not an official Palm Beach State College product.

> **Review copy. This version is not cleared for distribution. PBSC brand approval pending.**
> It carries Palmer and the college's logo so college leaders can see what an official version would look like. The game shows the same notice on every screen.

## Play

Open `index.html` from any static host (GitHub Pages works as is). Nothing to build or install.

- Full story: five friends, one for each Paw, with a different cast and order each time. A new story never opens with a friend who opened one of the last four.
- One Paw: `index.html#paw-learning` (also `purpose`, `persistence`, `connection`, `opportunity`). Add a name to pick the friend: `#paw-learning-tuan`.
- Replay a story: `index.html#story-CODE`, using the story code shown in the menu.

## How it's built

Static HTML, CSS and plain JavaScript. No framework, no build step, no accounts, no analytics, and no network requests except official links the player chooses to open.

| Path | What it holds |
|---|---|
| `js/pe.js` | Shell carried over from the Fix-It faculty games: DOM helper, storage, settings, sounds, paged dialogs |
| `js/story.js` | Seeded randomness and cast selection (no DOM, so the validator can run it) |
| `js/app.js` | Screens, encounters, menus, saved progress, no-scroll fitting |
| `data/config.js` | Guide placeholder and portrait switch |
| `data/brand.js` | Active brand pack: currently the PBSC review pack (Palmer, logo, review notice). `PC.brand(null)` gives the open edition |
| `brand/pbsc/` | PBSC review art: Palmer and the college logo. Not covered by the open licenses |
| `data/claws.js` | The five Paws, reflection prompts, instructor notes |
| `data/characters.js` | The eight friends |
| `data/scenarios/*.js` | One file per conversation |
| `data/resources.js` | Verified official links, with dates |
| `data/research.js` | Research library in AMA style, with limits and a design hypothesis |
| `css/style.css` | Look and layout |
| `art/` | Title painting, campus scenes, portraits (`portraits/pc_<id>_<mood>.webp`), Paw emblems |
| `tools/validate.js` | Content and generator checks, including the brand pack |
| `tools/readability.py` | Reading-level check for every line a student reads: grade 4 to 6, plain words, no subject jargon (`pip install cmudict`) |
| `tools/dump-text.js`, `tools/dale-chall-words.txt` | Used by the reading check: all student-facing text, and the Dale-Chall list of words most 4th graders know |
| `tests/e2e.py` | Browser checks at five screen sizes, keyboard-only, axe-core |

## Checks

```
node tools/validate.js                       # content, references, sensitivity gating, generator
python3 tests/e2e.py path/to/axe.min.js      # needs Playwright and Chrome
```

The validator confirms: every resource is verified, every citation exists, no phone numbers or specific dates in dialogue, two defensible answers per conversation, four women and four men, all 18 valid casts reachable, the same story code always gives the same story, and unapproved sensitive scenarios can never appear.

## Adding a conversation

1. Copy a file in `data/scenarios/`, give it a new `id`, a `claw` and a `who`.
2. Keep `level: 'standard'`. `elevated` and `sensitive` scenarios stay hidden until they carry `approved: true`, which should only be set after review by the right college specialists. Even then, players must opt in under Settings.
3. Use only resources from `data/resources.js` whose `status` is `verified`. Never write hours, deadlines, eligibility rules or contact details into dialogue. Link the official page instead.
4. Add the file to `index.html`, then run `node tools/validate.js`.

## Art

Each friend has four painted portraits in `art/portraits/` named `pc_<id>_<mood>.webp` (moods: neutral, worried, doubtful, hopeful). Each conversation has a campus scene in `art/scenes/` (`<scene>_wide.webp` and `<scene>_tall.webp`), set by the scenario's `scene` field. If an image is missing, the game falls back to emoji, and `portraits: false` in `data/config.js` turns portraits off. The guide stays a placeholder until the college approves its own mascot artwork.

## Brand packs

The college branding sits in one swappable layer, so the game itself stays the same. `data/brand.js` makes one `PC.brand({...})` call. It can rename the guide and give it art, add a logo, replace shared text and set a review notice. When a notice is set, it shows as a strip on every screen and inside every dialog.

- **This version:** the PBSC review pack, with Palmer, the college's America 250 logo and the notice "This version is not cleared for distribution. PBSC brand approval pending."
- **Open edition:** replace the contents of `data/brand.js` with `PC.brand(null);` and delete `brand/pbsc/`. Nothing else changes.
- **Once PBSC approves:** remove `notice` from `data/brand.js`, and the strip and dialog lines disappear.

## Publish on GitHub Pages

Settings → Pages → Build and deployment → Deploy from a branch → `main`, folder `/ (root)`. The game will be at `https://<user>.github.io/<repo>/`.

## Licenses

- Code: MIT (`LICENSE`).
- Original story text and educational content: CC BY 4.0 (`LICENSE-CONTENT.md`).
- Palm Beach State College names, trademarks, logos and mascot (Palmer), including everything in `brand/pbsc/` and the brand text in `data/brand.js`, are excluded from both licenses. All rights stay with the college.
- See `ATTRIBUTION.md` for fonts and art.
