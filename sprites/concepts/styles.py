"""Hand-placed 32x32 style concepts (round 3). Every pixel is typed by hand.

Front views are authored as the LEFT HALF (16 columns) and mirrored, then
`extra` pixels add asymmetric details. Side views are authored full width.
'.' is empty, 'K' is ink. Missing silhouette outline is filled in with ink,
and art is bottom-aligned so feet sit on row 29.
"""

INK = "#2B1B1E"

# ------------------------------------------------------------------ Miso front
MISO_FRONT = dict(
    palette={"O": "#F29A4A", "D": "#C9672A", "C": "#FFF1DC", "P": "#F48FA0", "W": "#FFFFFF"},
    half=[
        "......K.........",
        ".....KOK........",
        ".....KPOK.......",
        "....KOPPOK......",
        "....KOPPPOKKKKKK",
        "...KOOPPOOOOOOOO",
        "...KOOOOOOOODOOD",
        "..KOOOOOOOOOODOO",
        "..KOOOOOOOOOOOOO",
        "..KOOOKKKOOOOOOO",
        ".KOOOKKWKKOOOOOO",
        ".KOOOKKKKKOOOOOO",
        ".KDOOKKKKKOOOOOO",
        ".KOOOOKKKOOOCCCP",
        ".KOPPOOOOOOCCCCK",
        ".KDOOOOOOOOCCKKC",
        "..KOOOOOOOOOCCCC",
        "...KKOOOOOOOOOOO",
        ".....KKKOOOOCCCC",
        "......KOOOOCCCCC",
        "......KDOOOCCCCC",
        ".....KOODOOCCCCC",
        ".....KOOOOOOCCCC",
        ".....KODOOOOKCCC",
        ".....KOOOOOKCCCK",
        ".....KOOOOOKCCCK",
        "......KKKKKKKKKK",
    ],
    # tail curling up the right side
    extra=[(27, 25, "O"), (28, 24, "O"), (28, 23, "D"), (28, 22, "O"), (28, 21, "O"), (27, 20, "O"),
           (27, 24, "O"), (27, 21, "O")],
)

# ------------------------------------------------------------------ Swifty Rick front
SWIFTY_FRONT = dict(
    palette={"R": "#E2342D", "D": "#A3211C", "F": "#FFF5EE", "Y": "#FFC83D", "W": "#FFFFFF"},
    half=[
        "...........KKKKK",
        ".........KKRRRRR",
        "........KRRRRRRR",
        ".......KRRRRRRRR",
        "......KRRRRRRRRR",
        ".....KRRRRRRRRRR",
        ".....KRDDDDRRRRR",
        "....KRRKKKRRRRRR",
        "....KRKKWKKRRRRR",
        "....KRKKKKKRRRRR",
        "....KRFKKKFFRRKK",
        "...KRRFFFFFFFFKY",
        "..KDKRFFFFFFFFKY",
        ".KDDKRFFFFFFFFFK",
        ".KDDKRFFFFFFFFFF",
        ".KDDKRRFFFFFFFFF",
        "KDDDKRRFFFFFFFFF",
        "KDDKRRRRFFFFFFFF",
        "KDDKRRRRRFFFFFFF",
        "KDKKRRRRRRRFFFFF",
        "KDK.KRRRRRRRRRRR",
        "KK...KRRRRRRRRRR",
        "K.....KKRRRRRRRR",
        "........KKKKKKKK",
        ".............K..",
        "............KKK.",
    ],
    # the "Rick" quiff
    extra=[(15, -1, "R"), (16, -1, "R"), (17, -2, "R"), (18, -2, "R"), (16, -2, "R")],
)

# ------------------------------------------------------------------ Capy front
CAPY_FRONT = dict(
    palette={"B": "#A9744A", "D": "#7A5032", "L": "#C8956A", "N": "#4A2E22", "W": "#FFFFFF"},
    half=[
        "....KKK.........",
        "...KDDDKKKKKKKKK",
        "...KDBBBBBBBBBBB",
        "..KBBBBBBBBBBBBB",
        "..KBBBBBBBBBBBBB",
        ".KBBBBBBBBBBBBBB",
        ".KBBBBBKWBBBBBBB",
        ".KBBBBBKKBBBBBBB",
        ".KBBBBBBBBBBBBBB",
        ".KBBBBBBLLLLLLLL",
        ".KBBBBBLLLLNNLLL",
        ".KBBBBLLLLLLLLLL",
        ".KBBBBLLLLLLLLLK",
        ".KBBBBLLLLLLKKLL",
        "..KBBBBLLLLLLLLL",
        "..KBBBBBLLLLLLLL",
        "...KKBBBKKKKKKKK",
        "....KBBBBBBBBBBB",
        "...KBBBBBBBBBBBB",
        "...KBBBBBBBBBBBB",
        "...KDBBBBBBBBBBB",
        "...KDBBBBBBBBBBB",
        "...KDBBKBBBBKBBB",
        "....KDBKDDDDKBBB",
        ".....KKKKKKKKKKK",
    ],
    extra=[],
)

# ------------------------------------------------------------------ side views (full width)
MISO_SIDE = dict(
    palette={"O": "#F29A4A", "D": "#C9672A", "C": "#FFF1DC", "P": "#F48FA0", "d": "#D9803A"},
    full=[
        "....................O....O......",
        "....................OO..OO......",
        "...................OPOOOOPO.....",
        "..O................OODODODOO....",
        ".OO................OOOOOOOOOO...",
        ".OO...............OOOOOKOOOOO...",
        ".O................OOOOOOKOOCCP..",
        ".O...............OOOOOOOOOCCCC..",
        ".OO...OOOOOOOOOOOOOOOOOOOCC.....",
        "..OO.OOODOOODOOODOOOOOCCC.......",
        "...OOOOOODOOODOOODOOOCCCC.......",
        "....OOOOOOOOOOOOOOOOOCCC........",
        ".....OOOOOOOOOOOOOOOOOC.........",
        "......OO.dd......OO.dd..........",
        "......OO.dd......OO.dd..........",
        "......OO.dd......OO.dd..........",
        "......CC.CC......CC.CC..........",
    ],
)

SWIFTY_SIDE = dict(
    palette={"R": "#E2342D", "D": "#A3211C", "F": "#FFF5EE", "Y": "#FFC83D", "W": "#FFFFFF"},
    full=[
        "......................RR........",
        ".....................RRRRR......",
        "....................RRRRRRR.....",
        "...................RRRRKWRRR....",
        "...................RRRRKKRRRYY..",
        "..................RRRRRRFFFFY...",
        ".........DDDDDDRRRRRRRFFFF......",
        "......DDDDDDDDDDDRRRRFFFF.......",
        "...DDDDDDDDDDDDDDDDRRRRF........",
        "DDDDDDDDDDDDDDDRRRRRRRR.........",
        "..DD.....RRRRRRRRRRRRR..........",
        ".D.D......RRRRRRRRRR............",
        "D...D.........K..K..............",
        "D....D.......KK.KK..............",
    ],
)

CAPY_SIDE = dict(
    palette={"B": "#A9744A", "D": "#7A5032", "L": "#C8956A", "N": "#4A2E22", "W": "#FFFFFF"},
    full=[
        "......................DD........",
        "...........BBBBBBBBBDBBBBBB.....",
        "........BBBBBBBBBBBBBBBBBBBBB...",
        "......BBBBBBBBBBBBBBBBBBKWBBBB..",
        ".....BBBBBBBBBBBBBBBBBBBKKBBBBN.",
        "....BBBBBBBBBBBBBBBBBBBBBBBBBBB.",
        "....BBBBBBBBBBBBBBBBBBLLLLLLLLL.",
        "...BBBBBBBBBBBBBBBBBBLLLLLLLKKL.",
        "...BBBBBBBBBBBBBBBBBBKLLLLLLLL..",
        "...BBBBBBBBBBBBBBBBBBBKKKKKKKK..",
        "...BBBBBBBBBBBBBBBBBBBBBB.......",
        "....BBBBBBBBBBBBBBBBBBBBB.......",
        "....LLLLLLLLLLLLLLLLLLLL........",
        ".....BBB.DDD.....BBB.DDD........",
        ".....BBB.DDD.....BBB.DDD........",
        ".....BBB.DDD.....BBB.DDD........",
    ],
)

STYLES = {
    "V1 · Kawaii front": {"miso": MISO_FRONT, "swifty": SWIFTY_FRONT, "capy": CAPY_FRONT, "treat": "ink"},
    "V2 · Desktop side": {"miso": MISO_SIDE, "swifty": SWIFTY_SIDE, "capy": CAPY_SIDE, "treat": "ink"},
    "V3 · Cosy front": {"miso": MISO_FRONT, "swifty": SWIFTY_FRONT, "capy": CAPY_FRONT, "treat": "cosy"},
}


# ================================================================== round 4
# Daniel's notes (11 Dec): chubby kawaii SIDE views like Bexcellent's bird and
# exclusiveOlive's capybaras; Capy needs Rainloaf-style capybara features (flat
# head, blunt square snout, dark nose, small back ear, short dark legs, patches);
# Swifty only needs to be red with a long tail; no skinny realism; a tiny kawaii
# rear detail is welcome. Fill only: the outline is added automatically.

CAPY_SIDE4 = dict(
    # Capybara head: big deep rectangle, flat top, blunt vertical muzzle,
    # nostril at top front, eye high and back, tiny ear top back, long jaw.
    palette={"B": "#D98D55", "D": "#A9643A", "H": "#B8723F", "S": "#6B3F28", "T": "#4E2C1C", "N": "#3E2418"},
    full=[
        "...................DD...........",
        "...................BBBBBBBBBB...",
        "..................BBBBBBBBBBBN..",
        "........BBBBBBBBBBBBBBBKBBBBBN..",
        ".....BBBBBBBBBBBBBBBBBBKBBBBBB..",
        "....BBBBBBBBBBBBBBBBBBBBBBBBBB..",
        "...BBBBBBDDBBBBBBBBBBBBBBBBBBB..",
        "...BBBBBBBBBBBBBBBBBBBBBBBBBBB..",
        "...BBBBBBBBBBBBBDDBBBBBBBBBKKB..",
        "...BBBBBBBBBBBBBBBBBBBDDDDDDD...",
        "...BBBBBBBBBBBBBBBBBBBB.........",
        "...BBBBBBBBBBBBBBBBBBBB.........",
        "....HHHHHHHHHHHHHHHHHH..........",
        ".....BBBB.......BBB.............",
        ".....SS..TT.....SS..TT..........",
        ".....SS..TT.....SS..TT..........",
        ".....SS..TT.....SS..TT..........",
        ".....SS..TT.....SS..TT..........",
        ".....SSS.TTT....SSS.TTT.........",
    ],
)

MISO_SIDE4 = dict(
    palette={"O": "#F2A65A", "D": "#D27A36", "C": "#FFF1DC", "P": "#F7A7B4", "d": "#D9873F"},
    full=[
        "....................O.....O.....",
        "...................OO....OO.....",
        "..OO...............OPO..OPO.....",
        ".OOO..............OOOOOOOOOOO...",
        ".OO..............OOODOODOOOOOO..",
        ".OO..............OOOOOOOOOOOOO..",
        ".OO..............OOOOOKOOOOKOO..",
        "..OO.............OOOOOKOOOOKOO..",
        "..OO.............OOOPOOOCPCOPO..",
        "...OO..OOOOOOOOOOOOOOOOOCKCOOO..",
        "....OOOOODOOODOOOOOOOOOOOOOOO...",
        "....OOOOOODOOODOOOOOOOOOOOOO....",
        "....OOOOOOOOOOOOOOOOOCCCCOO.....",
        "....KOOOOOOOOOOOOOOOCCCCCO......",
        "....OOOOOOOOOOOOOOOOCCCCO.......",
        ".....OOOOOOOOOOOOOOOOCCO........",
        "......OO.dd.......OO.dd.........",
        "......OO.dd.......OO.dd.........",
        "......OO.dd.......OO.dd.........",
        "......CC.dd.......CC.dd.........",
    ],
)

SWIFTY_SIDE4 = dict(
    palette={"R": "#E2342D", "D": "#A3211C", "F": "#FFF5EE", "Y": "#FFC83D", "W": "#FFFFFF"},
    full=[
        "..............RRRRRR............",
        "............RRRRRRRRRR..........",
        "...........RRRRRRRRRRRR.........",
        "..........RRRRRRRRRRRRRR........",
        ".........RRRRRRRRRRRKWRRR.......",
        ".........RRRRRRRRRRRKKRFFR......",
        ".........RRRRRRRRRRRRRFFFFYY....",
        ".........RRRDDDDDRRRRFFFFFY.....",
        ".........RRDDDDDDDRRRFFFFF......",
        ".........RRRDDDDDDDRRFFFF.......",
        "......DDDRRRRDDDDDRRRFFFF.......",
        "...DDDDDDRRRRRRRRRRRFFF.........",
        "DDDDD....RRRRRRRRRRRRR..........",
        "...DDDD...RRRRRRRRRRR...........",
        "DDDD........RRRRRRR.............",
        "..............Y..Y..............",
        "..............Y..Y..............",
        ".............YY.YY..............",
    ],
)

ROUND4 = {
    "Cosy outline (V3)": {"swifty": SWIFTY_SIDE4, "miso": MISO_SIDE4, "capy": CAPY_SIDE4, "treat": "cosy"},
    "Ink outline": {"swifty": SWIFTY_SIDE4, "miso": MISO_SIDE4, "capy": CAPY_SIDE4, "treat": "ink"},
}


# Pickle, the frog. Original design (not a copy of any pack): round, glossy, lighter belly, orange-red feet.
FROG_SIDE5 = dict(
    palette={"G": "#62B84A", "D": "#3F8C36", "L": "#D2E57C", "R": "#EE6A3C", "W": "#FFFFFF", "P": "#F4A0A0"},
    full=[
        "...................GGGG.........",
        "..................GGKWGG........",
        "..........GGGGGGGGGKKGGG........",
        "........GGGDGGGDGGGGGGGGG.......",
        ".......GGGWGGGGGGGGGGGGGGG......",
        "......GGGGDGGGGGGGGPGKKKKG......",
        "......GGGGGGGGGGGGGGLLLLL.......",
        "......DDDDGGGGGGGGGLLLLLL.......",
        ".....DGGGGDGGGGGGGLLLLLL........",
        ".....DGGGGGDGGGGLLLLLLG.........",
        "......DGGGGGDLLLLLLLGGG.........",
        "......RRRRRRR.......GR..........",
        "...................RRRR.........",
    ],
)

ROUND5 = {
    "Cosy outline (V3)": {"swifty": SWIFTY_SIDE4, "miso": MISO_SIDE4, "capy": CAPY_SIDE4, "frog": FROG_SIDE5, "treat": "cosy"},
    "Ink outline": {"swifty": SWIFTY_SIDE4, "miso": MISO_SIDE4, "capy": CAPY_SIDE4, "frog": FROG_SIDE5, "treat": "ink"},
}


BISCUIT_SIDE5 = dict(
    palette={"O": "#E3A75C", "E": "#8E5429", "C": "#FFF1DC", "d": "#C98A45", "P": "#F27C8A", "N": "#2B1B1E"},
    full=[
        "..................OOOOO.........",
        ".................OOOOOOO........",
        "................EEOOOOOOO.......",
        "...............EEEOOOOKOOO......",
        "...............EEEOOOOKOOCCCN...",
        "...............EEEOOOOOOCCCCN...",
        "...O...........EEEOOOOOOCCCC....",
        "..OO............EEOOOOOOOKCC....",
        "..OO.............OOOOOOOOCC.....",
        "...OO...OOOOOOOOOOOOOOOOC.......",
        "....OOOOOOOOOOOOOOOOOOCCC.......",
        "....KOOOOOOOOOOOOOOOOCCCC.......",
        "....OOOOOOOOOOOOOOOOOCCC........",
        "....OOOOOOOOOOOOOOOOOCC.........",
        ".....OOOOOOOOOOOOOOOOO..........",
        "......OO.dd.......OO.dd.........",
        "......OO.dd.......OO.dd.........",
        "......OO.dd.......OO.dd.........",
        "......CC.dd.......CC.dd.........",
    ],
)

# Approved cast look (Daniel, 11 Dec 2026): round-5 side views, cosy outline.
CAST5 = {"swifty": SWIFTY_SIDE4, "miso": MISO_SIDE4, "biscuit": BISCUIT_SIDE5, "capy": CAPY_SIDE4, "frog": FROG_SIDE5}

# Idle animation rigs, in authored (unshifted) coordinates:
# head = (x0, y0, x1, y1) box that dips 1px; eyes = pixels that close on blink.
RIGS = {
    # head/tail = (x0, y0, x1, y1) boxes; legs = (y0, y1, near_cols, far_cols); None = hops
    "swifty": {"head": (17, 0, 27, 6), "eyes": [(20, 4), (20, 5)], "tail": (0, 10, 8, 14),
               "legs": None, "legrows": (15, 17)},
    "miso": {"head": (16, 0, 30, 9), "eyes": [(22, 6), (22, 7), (27, 6), (27, 7)], "tail": (1, 0, 4, 9),
             "legs": (16, 19, [6, 7, 18, 19], [9, 10, 21, 22])},
    "biscuit": {"head": (15, 0, 29, 8), "eyes": [(22, 3), (22, 4)], "tail": (2, 6, 4, 9),
                "legs": (15, 18, [6, 7, 18, 19], [9, 10, 21, 22])},
    "capy": {"head": (17, 0, 30, 9), "eyes": [(23, 3), (23, 4)], "tail": None,
             "legs": (14, 18, [5, 6, 7, 16, 17, 18], [9, 10, 11, 20, 21, 22])},
    "frog": {"head": (17, 0, 25, 2), "eyes": [(20, 1), (20, 2)], "tail": None, "legs": None, "legrows": (11, 12)},
}

# Swifty Rick's raised wing for the fly cycle (pixels above the back, y may be negative)
SWIFTY_WING_UP = [(7, -5, 'D'), (8, -5, 'D'), (7, -4, 'D'), (8, -4, 'D'), (9, -4, 'D'), (10, -4, 'D'), (8, -3, 'D'), (9, -3, 'D'), (10, -3, 'D'), (11, -3, 'D'), (12, -3, 'D'), (9, -2, 'D'), (10, -2, 'D'), (11, -2, 'D'), (12, -2, 'D'), (13, -2, 'D'), (14, -2, 'D'), (10, -1, 'D'), (11, -1, 'D'), (12, -1, 'D'), (13, -1, 'D'), (14, -1, 'D'), (15, -1, 'D'), (11, 0, 'D'), (12, 0, 'D'), (13, 0, 'D'), (14, 0, 'D'), (15, 0, 'D'), (12, 1, 'D'), (13, 1, 'D'), (14, 1, 'D')]

# Accessory anchors in authored coordinates: head = where a hat's bottom centre
# sits, eye = the (front) eye, neck = where a bow tie or scarf centres.
ANCHORS = {
    "swifty": {"head": (17, 0), "eye": (20, 4), "neck": (22, 9)},
    "miso": {"head": (23, 3), "eye": (22, 6), "neck": (21, 12)},
    "biscuit": {"head": (21, 0), "eye": (22, 3), "neck": (21, 10)},
    "capy": {"head": (24, 1), "eye": (23, 3), "neck": (21, 9)},
    "frog": {"head": (21, 0), "eye": (20, 1), "neck": (22, 6)},
}
