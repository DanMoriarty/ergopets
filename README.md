# ErgoPets

Little companions for big spreadsheets. Free, open-source pixel pets that live in Microsoft Excel: they nap when you stop, wake when you type and wear tiny hats. Make your own pet or add one to the zoo. Never reads your data.

> **Status:** early build, not released yet. See [docs/STATUS.md](docs/STATUS.md).

## Meet the cast
| Pet | Animal |
|---|---|
| Swifty Rick | red swift (the Ergoswift mascot) |
| Miso | cat |
| Biscuit | dog |
| Capy | capybara |
| Pickle | frog |

## What it does (first version)
- **Pet yard:** a side pane in Excel (Windows, Mac and web) where your pets live.
- **Reactions:** pets nap when you're idle, wake when you edit, and now and then peek at the cell you selected. Only event signals are used; cell values are never read, stored or sent.
- **Play:** pet, treat, throw the ball, nap.
- **Make your pet:** a dog or cat with your own colours and name, saved as a picture.
- **Wardrobe:** six small accessories that are free or earned, never bought.
- **The zoo:** add your own pet by pull request.

## Repository layout
| Folder | What's in it |
|---|---|
| `src/engine/` | The pet engine: behaviour, movement, ball and unlocks. No Office or DOM code, so a future Windows companion can reuse it |
| `src/render/` | Draws pets and accessories from the sprite data |
| `src/pane/` | The Excel side pane ("Pet yard") and the only code that talks to Excel |
| `src/assets/` | `pets.json` (generated sprite data) and icons |
| `sprites/` | Hand-placed pixel art source (`concepts/styles.py`) and exported PNG sheets |
| `tools/` | Sprite export, scenery, previews, build and a tiny local server |
| `relay/` | Optional weather relay (Cloudflare Worker) for MET Norway data; not deployed |
| `tests/` | Engine unit tests and Playwright tests with a mocked Office.js |
| `docs/` | Status log, decisions, sideload guide, previews |

## Try it in Excel (desktop)
Needs Node.js 18+ and Excel on Windows or Mac.
```
npm install      # first time only
npm start        # HTTPS dev server + opens Excel with ErgoPets sideloaded
npm stop         # when you're done: unloads the add-in and stops the server
```
The first `npm start` installs a trusted localhost certificate; say Yes when asked. In Excel, open **Home > Pet yard**.
For Excel on the web: `npm run start:web -- --document "<link to a workbook in OneDrive/SharePoint>"`.

## Develop
```
python3 tools/export_pets.py           # art -> src/assets/pets.json and PNG sheets
npm test                               # engine + build tests
npm run test:e2e                       # pane tests in headless Chrome (CHROME_PATH to override)
npm run serve                          # http://127.0.0.1:3000/pane/taskpane.html (demo mode)
node tools/build.mjs https://host/path # dist/ + manifest.xml for sideloading
```
See [docs/SIDELOAD.md](docs/SIDELOAD.md) to try it in Excel and [docs/UNINSTALL.md](docs/UNINSTALL.md) to remove it.

## Licence
- Code: [MIT](LICENSE)
- Art: [CC BY 4.0](LICENSE-ART), credited in each pet's `pet.json`

ErgoPets is made by [Ergoswift](https://ergoswift.tools).
