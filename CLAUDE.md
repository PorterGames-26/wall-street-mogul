# Wall Street Mogul — project rules

Wall Street Mogul is a cozy isometric business tycoon game by **Porter Games** (Chris). Think Pocket City × Coffee Inc with 2 Broke Girls humor, set in a DC / Northern Virginia style city. It's a CEO game seen through an accountant's eyes: **anyone can enjoy it, finance people LOVE it.** It is not a finance simulator. No spreadsheets, no GAAP homework. You read numbers and make decisions.

Live site: https://wall-street-mogul.vercel.app (Vercel project `wall-street-mogul`, team Porter Games). Pushing to `main` deploys to production automatically.

The current build plan is in `UPDATE-1-PLAN.md`. Read it before starting work.

## Non-negotiable rules

1. **Never wipe, reset or break a player's save.** Friends are already playing. Every update must upgrade old saves in place (`migrate()` in `engine.js`). Before shipping, test the upgrade on copies of saves from every earlier version and confirm the books still balance afterward. Ask Chris before any change to how saves are stored.
2. **The books always balance.** Assets = liabilities + equity at every month close, and the cash flow statement ties beginning cash to ending cash. Run the simulation tests after any money change. A mismatch blocks shipping.
3. **No real brands in the game.** Any real brand, product or company Chris mentions gets a parody name in-game (GTA-style: ChatGPT → "ChadGPT", Mastercard → "MasterCharge", Block Blast → our own puzzle). The game must be safe to sell later.
4. **Every feature must fit all three modes.** For each feature, decide what it looks like in Brain Rot, Normal and Finance Bro.
5. **Nothing ships untested.** Test, then commit, then push.
6. **Keep wording matched to the business type.** A bar never says "pizza," a boutique never says "drinks."

## The three modes (difficulty)

**The mode decides everything: wording, mini-game difficulty, how much is on screen.** Check every feature against these, in Chris's words:
- Brain Rot: "On your phone, show playing, playing a game." Doom-scrolling, story-time-over-gameplay energy. One tap, obvious jokes, big numbers.
- Normal: "balance of brain rot but not like wow you are a finance person running a business." Plain words only.
- Finance Bro: "You know finance, that's why it's hard but still fun. You know the risks and you can get into the nitty gritty." Assume accountant-level knowledge.

Accounting words (close the month, revenue, net income, margin, budget vs. actual, balance sheet, valuation) appear **only in Finance Bro**. Brain Rot and Normal players aren't accountants: say sales, what you kept, guess, supplies.

- **Brain Rot**: a second-screen game for multitasking or ADHD brains, played with a show on and one thumb. AFK-friendly, comedic, forgiving. Bad things are funny and cheap. Rivals keep failing and their sabotage never works. Most systems are automatic (auto-filer for taxes, auto-manager, cat cam catches skimmers). Brain Rot must never lose this purpose.
- **Normal** (default): the "just play" middle. Real choices with consequences you feel but can recover from. Board-game odds (about 1 in 4 for things like getting caught fudging taxes). Simple numbers, never overwhelming.
- **Finance Bro**: challenging and high stakes, with realistic odds. Full P&L, balance sheet, cash flow, unit economics, cap table, budget vs. actual. Getting caught is rare but brutal. Realistic and educational, but nobody needs an accounting degree to play. Use simple effective tax rates, not tax-code minutiae.

Odds philosophy: Brain Rot = comedy and ease, Normal = board-game odds, Finance Bro = realistic odds.

## Money pacing

- Normal: a second location takes about **1–2 game years** of saving without loans. Loans can shortcut it, but with no credit history the rate is high, and it drops with every month the business stays open. Seasonal surges happen regardless of history.
- The economy is realistic in every mode (commercial rents $5K–$14K, buildouts $60K+), and the mode sets how forgiving it is. Starting cash opens any of the three businesses with no loan, with almost nothing left over.
- A new Normal bar makes about $800 on a weeknight and $6K on Friday and Saturday (Chris picked this). Weekends pay for the week.
- Rushes pay real sales plus tips, limited to the real rush hours, and always optional.
- Something small happens every 60–90 real seconds (`moments.js`). If Chris gets bored, it's broken.
- New shops open at 0 stars with no staff. Stars come from ads, upgrades, equipment, quality, price and crew mood (`starGoal`), and more stars bring more customers.
- **Hiring comes later (Chris's rule):** a first-time owner doesn't have steady enough traffic to need staff. Weeks 1 to 3 are doable alone, weekends get tight around weeks 4 to 6, and the first hire makes sense around month 2. New shops build a following over about 10 weeks (`buzz`). Nothing should push hiring before week 3.
- Brain Rot is generous, Finance Bro is tight.
- Between milestones, the player needs something to do every few minutes, a small win every 20–30 minutes, and a big milestone every few sessions.

## Voice

- **How Chris talks:** disbelief first ("Like!?!", "wtf", "umm"). Short sentences. CAPS on the one word that matters. Rhetorical questions. Blunt truth, then real money advice. Money and pop references (Birkin, Pay in 4, your 401k). Teases exes and influencers, never the player's looks. **Don't use "babe" as filler**: it stays only in lines Chris wrote himself.
- Humor: 2 Broke Girls energy, personal and funny. Friends said the banter and the personal descriptions are the selling point. Lean into it.
- Narrator: **Tax Mamí Chris** (he/him), a gay FinanceTok influencer who also goes by "Finance for Clicks Chris." It's Chris. Lines are in `UPDATE-1-PLAN.md`. **Chris's written lines play word for word in every mode** (`his()` in `index.html`). A mode may add a short practical note after his line, but never reword, shorten or replace it. Anything written without him should match his voice, and he gets to see it.

## Tech notes

- Static site, no build step. `index.html` = UI, renderer, mini-games. `engine.js` = simulation and accounting engine, no DOM (`window.WSM`). `art/` = sprites. `sw.js` = offline cache (bump the cache name `C` on every release so phones pick up the update). `manifest.webmanifest` + icons = Home Screen app.
- Saves: 3 slots. Slot 1 is `localStorage` key `wsm-save-v1`, then `wsm-save-v1-s2` and `-s3`; `wsm-active` is the slot being played. `S.v` stays 1 forever; `S.up` counts upgrades (`UP` in `engine.js`). The untouched pre-upgrade text is kept at `wsm-backup-<slot>-u<version>`. A slot is only written by the game loaded from it, and only erased by Delete + confirm. On load the UI calls `W.migrate(S)`. If a save can't be upgraded, show a friendly message and open setup. Never crash.
- Calendar: 30-day months, weeks start on Monday (`dow`), dates show as "Fri, Mar 05" and "Year 1", never a real year. `S.econ` is 2 once a save has moved to realistic prices. Moving gives old saves a one-time top-up ($110K Brain Rot, $80K Normal, $83K Finance Bro), approved by Chris.
- The chase (`chase.js`, art in `art/chase/`) = the dine-and-dash pop-up: three-lane runner, VERY hard but always winnable. Rules are pure functions so `node tests/chase.js` can play it with bots (Normal: a decent player wins 15 to 45%). Reuse it for jail breaks in Update 2.
- Rush = read the ticket, MAKE it, charge it (`KIT` in `index.html`, art in `art/menu/` and `art/rush/`). **Making it is the fun part. Never remove it.** The recipe is always on screen, every rush uses a short menu that fits one shelf, and only Finance Bro hides a recipe after you've made it twice. Every business type gets the same love: bar, pizza AND boutique.
- Every scenario must change something the player can see (cash, stars, crowd size for days, mood, a raise, someone quitting, a rival, a follow-up days later). `impact()` in `engine.js` applies it and returns the chips; `s.buffs` = crowd changes, `S.later` = follow-ups, `S.echo` = follow-ups waiting to be shown. No jokes without consequences. Employee scenarios only use real employees; customers never share an employee's name.
- `moments.js` holds the customer drama, staff drama, tap moments and phone messages. Chris reads and approves these lines. Benj (he), Tara, Erica, Giselle and Edda (she) are his friends and recurring characters. **Edda** is a fashion girl who goes to Paris: a boutique owner or shopper, never an employee and never in food. **Erica** is his home girl he drinks with: always around the bar, gets money, takes no BS, and gets you back if you provoke her.
- Tax Mamí's bubble always sits under the top bar and pushes open menus down. It must never cover a button.
- Time: `BASE = 8` real seconds per open game hour at 1x; closed hours run 6x faster. A game month is 30 days.
- Ledger: `S.L` (equip, ad, dep, stp, itp, ap, inv, cap, re) plus `S.loans`; cash-flow buckets op/inv/fin in `S.m.cf`. `closeMonth()` builds the P&L, balance sheet (with a `check` that must be 0) and cash flow into `S.months`.
- Taxes: bills in `S.bills`, filed with `fileTax`; fudged amounts sit in `L.hid` until caught (`bust`) or forgotten; `L.lien` blocks loans and new shops. Theft: hires can have a hidden `sk` flag, `skimDay`. Owned buildings: `s.own`, `L.bldg`/`L.bad`, mortgages are loans with `mort`. County votes: `S.prop`, `S.rates`.
- Story: `S.story.ch` 1 to 3, `STORY` (in order) and `STORY2` (any order, tracked in `got`). Tax Mamí Chris: `TOUR` (first day, `S.tour`), `TIPS` (once per save, `S.tips`), `HELP` ("?" button), `FEED` (opening).
- Business types live in `TYPES` (pizza, bar, boutique), each with its own hours, prices, costs, rush windows and crime factor. Employees are named (`s.emps`) with skill, wage, mood and a quirk.
- Character style (Chris is picky about this, and right): same look as the city, 2D painted cartoon with bold dark brown outlines, never a 3D/CGI render. Head about one fifth of the height, a natural neck, head and body drawn as one piece by the same hand, all body types. Show Chris a proof before building on it. In `mini.js` + `art/mini/` each person is painted whole (`p_<outfit>_<body>`, bald), and only hair (`h_`) and accessories (`x_`) go on top. Never glue separate heads onto bodies.
- Tests: `node tests/sim.js` (books), `node tests/saves.js` (old saves in `tests/saves/` upgrade cleanly), `node tests/voice.js` (Chris's lines are word for word), `node tests/ui.js [screenshot folder]` (phone-size UI; `SHARD=0/3`, `1/3`, `2/3` run it in parts side by side).
- Testing: write Node scripts that load `engine.js` and simulate months per mode and business type, checking balance-sheet and cash-flow ties. For the UI, drive the page with Playwright at a phone-sized viewport (about 420×860) and look at screenshots.
- Art: cartoon isometric blocks generated with Vercel AI Gateway (`bfl/flux-3.1-image`, about $0.02 per image) on a white background, then cut into sprites (`art/*.webp`: buildings 512px wide, cropped to the sidewalk slab, centers in `A` in `index.html`; mini-game art in `art/rush/`). The city is modeled after DC, not an exact copy: mostly low blocks with a few tall towers downtown (`_tall` art, picked by location), brick rowhouses, green yards, the Mall and Potomac around the grid (`buildScenery`, `drawLand`), light traffic. Keep blocks simple and calm so shops stand out. New games start with about 36 open lots and fill in over years, fastest near the player's shops (`growCity`). No emojis as mini-game art, and quality comes first. Keep new art in the same cozy cartoon style. Tell Chris before spending money.
