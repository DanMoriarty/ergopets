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
| `sprites/` | Original pet art: layered 32×32 sprite sheets and their source |
| `tools/` | Scripts that build the sprite sheets and previews |
| `docs/` | Status log, decisions and brief |

More folders arrive as the build goes on (engine, pane, zoo, website).

## Licence
- Code: [MIT](LICENSE)
- Art: [CC BY 4.0](LICENSE-ART), credited in each pet's `pet.json`

ErgoPets is made by [Ergoswift](https://ergoswift.tools).
