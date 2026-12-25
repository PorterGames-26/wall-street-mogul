# Update 2: "The world fights back"

Planned with Chris in chat on Dec 24, 2026. This is the full spec. Read `CLAUDE.md` first, then this, before touching code.

**Shape of the update.** Chris wants one big update with fun things AND big gameplay things. Build everything on a branch (`update-2`), let Chris play the private preview, then merge to `main` as one release. Never push half of it to `main` (that ships to players).

**Numbers marked DRAFT** are Claude's proposals. Chris hasn't approved them yet. Put them in one place (see "Draft numbers for Chris to approve" at the end), ask Chris before building on them, and change them when he answers.

**Chris's decisions are written in his words where he gave them.** Don't reinterpret them. If something here seems to conflict, ask Chris instead of guessing.

---

## 0. Build order

Each phase ends with the Definition of Done in `CLAUDE.md` (tests pass, books balance, old saves upgrade, screenshots checked).

| Phase | What | Needs from Chris first |
|---|---|---|
| 0 | Process and safety: robot playtesters, new save fixtures, private dev mode, town bible draft, script draft from his voice bank | His voice bank |
| 1 | Tax Papí rename, intro, Benj and Tara frequency, Red Tape hidden, mini-game framework (optional with a cost to skip, practice rounds, Game Room, shared rush frame) | Script review |
| 2 | Money balance: investors (light), buildings and mortgages, property tax, bank checks, audit/inspection/interview costs, progression ladder | Approve DRAFT numbers |
| 3 | Tax time redesign, fraud paths, "the world remembers," IRS teaching facts, the Shoebox | Approve preparer names and fees |
| 4 | Rivals (all moves both ways), bankruptcy and the crowdfund, secret employee misconduct | — |
| 5 | DC street chase rebuild, ID check, pop-ups, private bookings, online orders tab, "online brand wants space" scenarios | Approve art test batches |
| 6 | E-commerce business type and its mini-games | Approve art test batch |
| 7 | Seasons art (visual), shadow crowd art | Approve art test batch and spend |
| 8 | Fresh-eyes review, full test pass, Chris plays the preview, merge, bump `sw.js` | Chris's OK to ship |

---

## 1. Story and voice

### Tax Papí Chris (name change only)
- **Tax Mamí Chris becomes Tax Papí Chris.** Chris's reason: his boyfriend didn't get the joke. It's a name change only. His lines, personality and role stay the same.
- Change it everywhere: UI, `engine.js`, `moments.js`, help, tips, the "?" button, tests (`tests/voice.js`), and the docs.
- Old saves: anything stored with the old name displays the new one.

### The intro
- **The order stays: Benj (Ben) → Tara → Tax Papí → the player.** Benj and Tara still appear in the intro. Chris: "The Ben and Tara part still happen in the intro!"
- **Tax Papí is the only narrator.**

### Benj and Tara in scenarios
- They're real people (Chris's friends) and it's fun that they're in the game, but **their names come up too often.**
- **Not rare cameos.** Chris: "the frequency should be reduced." Lower how often they're picked for scenarios and moments. DRAFT: each one appears in at most about 1 in 12 named-character moments, and never in two scenarios back to back. Spread the rest across the other recurring characters and new generic ones.

### New lines: the voice bank process
- Chris's worry: the game is "starting to feel like AI and Claude written and is losing my essence and energy." Everything he didn't write himself feels AI.
- **Process for every new line in Update 2:**
  1. Chris provides a **voice bank** (`VOICE-BANK.md`): phrases, jokes, reactions and ideas in his own words.
  2. Claude drafts **every** new line for Update 2 into `SCRIPT-U2.md`, starting from the voice bank, grouped by feature and mode.
  3. **Chris reviews the script.** Nothing new goes into the game until he approves it.
- Lines Chris wrote himself go in word for word (existing rule).
- **Exact line, from Chris:** when the world notices fudging, Tax Papí says: **"Stashing for a rainy day. Refund Rick would love to talk."**

---

## 2. Mini-games

### Rules for every mini-game
- **Every mini-game is optional.** Never required to progress.
- **Skipping always costs something.** It never breaks the game, but you don't get the benefits as if you played. Chris: "It shouldn't be you skip and you get all the benefits as if you played them."
  - Chase skipped: the runner gets away and you eat the bill.
  - Shoebox skipped: missed deductions, or the preparer charges extra to sort it.
  - Rush skipped: staff handle it slowly, no tips bonus.
  - Brain Rot: the cost of skipping is small (one thumb, show on). Finance Bro: it costs more.
- **Playing well gives a small boost.** Capped, and it shrinks if a player grinds (existing money-pacing rule).
- **They only show up when they matter** (the Shoebox at tax time, the chase when someone runs). No menu of chores.
- **Practice round the first time** each mini-game is played: no money on the line, Tax Papí explains in one or two lines.
- Each mini-game has a Brain Rot, Normal and Finance Bro version (easier timing in Brain Rot, harder in Finance Bro).

### The lineup for Update 2

| Where | Mini-game |
|---|---|
| Every business | **Rush** (its signature game) |
| Every business | **Chase** on a DC street |
| Chapter 2 | **Job Interview** |
| Tax time | **The Shoebox** (swipe receipts) |
| Pizza and boutique | **Pop-up crowd calling** |
| Bar | **ID check** |
| E-commerce | **Pack the Boxes** (its rush) and **Load the Car** |
| Menu | **Game Room** to replay any unlocked mini-game |
| Later (not Update 2) | Red Tape |

### Rush: one family, different workspaces
- Every rush shares the same frame: **top** = customer tickets and a timer, **bottom** = the action buttons, **after** = the same results screen and scoring.
- Only the **middle** changes: the pizza board, the bar glass, the boutique's rack and mannequin, e-commerce's open box.
- Chris's notes: pizza and bar should match. The boutique is a different business, so it keeps its own workspace inside the shared frame. Nobody should have to relearn the game.
- Existing rule stays: making it is the fun part. Never remove it.

### Chase: rebuild it, keep the idea
- Chris: "chasing subway suffer game is laggy and slow." He likes the idea of a chase. The idea isn't too much for an AI-coded game; the lag came from how it was built. **Rebuild it lighter, then measure it.**
- 3 lanes, swipe left and right, tap to sprint. 10–15 seconds. Flat cartoon art, no heavy effects.
- **A DC street:** a **bike lane**, car lanes and a sidewalk.
  - **Obstacles:** rental scooters, a tourist family stopped dead with a map, a food truck line, a double-parked delivery van, potholes.
  - **Helpers that slow the runner** (Chris: "a puddle or etc"): a puddle they splash through, a crosswalk crowd, a red light, a dog walker with six leashes.
- **Each business gets its own runner:** a dine-and-dasher (pizza, bar), a shoplifter (boutique), a package thief (e-commerce).
- **Must run smoothly on a phone before it ships:** test in Playwright at 420×860 with 4x CPU throttling. Target a steady 60 fps (no frame over about 33 ms during a normal run). Record the numbers in the commit message.
- Keep the pure-function rules so `node tests/chase.js` can play it with bots.

### Red Tape comes out for now
- Chris: "The red tape game should not be in the game yet this kind of needs to come when I start adding more things for the player to influence the city."
- Hide it from the game. **Keep the code and any save data** (`S.prop`, `S.rates`) so it can come back with city influence.
- Its block-fitting engine gets reused for **Load the Car.**

### The Shoebox (new, tax time)
- Receipts pile up through the year. At tax time, swipe each one: **business** or **personal**. Finance Bro adds a third option: **split** (part business, part personal).
- Clean shoebox = lower bill. Messy or skipped = you overpay, or the preparer charges extra to sort it.
- Swiping a personal receipt as business is **fudging** (see Taxes). Tax Papí has something to say.
- Each wrong swipe can show a one-line lesson from the IRS facts (section 4). Brain Rot: short and silly. Normal: one plain line. Finance Bro: the real rule.
- Receipts must match the business type (rule 6). Examples are in section 4.

### Pop-up crowd calling (pizza and boutique)
- Chris loves "calling out to the crowd and trying to tap people who look like they're interested," but he doesn't like how AI characters look in the game. Until there's an artist, the crowd is **shadows**: plain, cute silhouettes in different shapes and outfits. No faces.
- People walk by; each shows a small icon: **heart** = wants to buy (tap them), **free sample** = just wants a freebie (skip them), **phone** = just browsing.
- **The characters are a swappable layer.** When Chris has an artist, the new characters drop in and the game doesn't change.
- Art is images from the Vercel pipeline, never drawn in code.

### ID check (bar)
- At the door: spot fake IDs, catch the guy who's already too drunk, wave through the VIP list.
- Miss an underage kid and the liquor board (parody name) fines you.
- ID photos: use shadows or the existing mini character art; ask Chris which (see Open questions).

### E-commerce mini-games
- **Pack the Boxes (its rush):** pack each order into the right box with the right items.
- **Load the Car:** fit the boxes into the car or mailbox before pickup. Reuses Red Tape's block-fitting engine, but it should feel different (odd-shaped boxes in a car, not paperwork).
- Chase: the package thief.

### Game Room
- A menu spot where players replay any mini-game they've unlocked, just for fun.
- **No money, no boosts** in the Game Room, so it can't be farmed.

### Job interviews
- **Interviews cost money.** DRAFT fee per interview (posting plus your time): Brain Rot $25, Normal $150, Finance Bro $300.
- **They happen during business hours, and no sales come in during the interview.** (Chris's rule.)
- Chapter 2 unlock stays.

---

## 3. Money and difficulty (the balance pass)

### The problem, in Chris's words
- His boyfriend played Finance Bro by the book and "owned 2 buildings plus investors by month 2."
- Chris: "I think the investors giving money as much and as easily and not taking a lot of equity is a flaw and being able to OWN multiple buildings without having debt and only equity is also a game play flaw because multiple locations I guess isn't my big issue because again the game is early people need things to do but it shouldn't be easy to just get all this money especially on finance bro."
- **So: expanding isn't the problem, easy money is.** Locations can keep coming at a fun pace. Every dollar that pays for them should come with strings.

### Investors (light version in Update 2)
Chris: due diligence, board meetings and relationships get added, "but it doesn't need to be as developed as I'd want but some guardrail need to be added." The deep version comes later.

- **What's wrong now** (`makeOffer` in `engine.js`): pre-money = the latest month's revenue × 12 × a multiplier. One good month of sales gets a big valuation, so investors take a tiny slice. Investors only need one closed month.
- **Valuation is based on profit, not one month of sales.** Use trailing earnings (what the business kept over the last several months, annualized) × an earnings multiple.
  - Research: owner-run restaurants and bars sell for about 1.5–3x a year of the owner's earnings (BizBuySell data: restaurants average about 2.15x, bars about 2.73x). Venture-backed startups usually sell about 20% in a seed round (Carta), but a single shop isn't a venture startup, so small-business multiples are the better model.
  - DRAFT multiple: Brain Rot 4x (generous), Normal 3x, Finance Bro 2x (realistic).
  - No profit means a low valuation and a big slice. Equity always = investment ÷ (valuation + investment).
- **DRAFT minimum equity per deal:** Brain Rot 10%, Normal 20%, Finance Bro 30%. Chris said he doesn't know enough about equity to confirm, so show him these numbers with the research before building.
- **DRAFT months open before anyone invests:** Brain Rot 2, Normal 6, Finance Bro 9 (closed months).
- **Due diligence, both ways:**
  - **They check you:** months open, clean books, liens, hidden fudges, missing taxes, employee misconduct. Problems found = worse terms or no deal. It's a check, not a mini-game.
  - **You check them:** pay a small fee to look into an investor before you sign. Some investors have red flags (dirty money, a history of forcing founders out). Skip the check and you might find out the hard way.
- **Board meetings:** a quarterly scenario card with one decision. Existing deals keep their terms.
- **Relationship:** happy or unhappy. Happy investors put in more money. Unhappy ones refuse follow-on money and can push a board vote.
- **Guardrail:** sell more than half and you're no longer in charge. The board can overrule you on board-meeting decisions.
- The existing pitch (`pitchQuestions`, `counter`) stays as the meeting.
- Wording: Brain Rot and Normal never say "valuation," "equity" or "pre-money." Say "what your shop is worth" and "how much of your shop they get" (existing rule: accounting words only in Finance Bro).

### Buildings: own with a mortgage, not cash
- Chris: "they could own the building with a mortgage not just they paid it in cash in year 1."
- **Owning is fine any time, with a mortgage, if the bank approves you.** What can't happen is paying cash for a building early.
- Buying costs a realistic DC-area amount and needs a **commercial mortgage**: a down payment, bank checks, and debt on the books.
- Leasing stays the normal way to open a second and third location. Rent every month is real pressure.
- **Finance Bro banks get stricter:** they want months of history, clean books and something to borrow against. Fraud is the shortcut, and it carries the risk below.

### Property tax (new)
- **Owning a building comes with property tax.** Assessed yearly at about 1–2% of the building's value. Reference: DC taxes commercial property at $1.65 per $100 of assessed value up to $5 million (DC Office of Tax and Revenue). The game's city isn't DC exactly, so keep it simple.
- **The player decides how to pay:** all at once, quarterly, monthly, or through the mortgage (escrow, automatic).
- **It has to be at $0 by the end of the year.** (Chris's rule.)
- **By mode:**
  - Brain Rot: auto-pays.
  - Normal: the player chooses how to pay. Not at $0 by year end = a penalty plus interest.
  - Finance Bro: the player chooses, and reassessments can raise the bill. Not at $0 by year end = a penalty, and if it's still unpaid a few months later, the city puts a **lien** on the building (can't sell or refinance until it's paid; ties into the existing `L.lien`).
- **On the books:** a monthly expense; **property tax payable** on the balance sheet, or **prepaid** if paid ahead. Add both to the balance tests. The balance sheet `check` must stay 0.

### Players who already own buildings or have investors (grandfathering)
Chris approved this.
- **Buildings they own stay theirs,** treated as bought with cash. No surprise mortgage.
- **Investor deals stay as signed.** Only new deals follow the new rules.
- **Property tax starts for everyone going forward,** prorated from the month they open the update. No back bill.
- On first load after the update, Tax Papí breaks the news that the city noticed they own property (line goes in the script for Chris's review).

### Pacing: steps between milestones
Chris worried the game will feel slow if a second location takes a long time, and that it loses the CEO stuff (the office, expanding). Math: at 1x a game month is about an hour of real time, so a game year is about 11 hours.

Fix it with more steps between now and the second location, not by making it come faster. DRAFT ladder (Chris hasn't confirmed it):
1. Upgrade the first shop (better oven, bar top, fitting room, patio, a renovation that boosts stars).
2. Hire your first manager (you can leave the shop, which makes pop-ups and private bookings possible).
3. Start a side channel (online orders, pop-ups or private bookings).
4. Get a real office (back room → coworking space → your own office). That's when it feels like you're the CEO.
5. Hit a statement milestone (first profitable quarter, first $100K year, a loan paid off). Tax Papí celebrates each one.
6. Open the second location.

Goal: a small win every session, a big one every few sessions, without needing mini-games to stay busy. Chris plays as a perfectionist (upgrades everything before expanding). The average player expands sooner on loans. Both paths must work, and neither should be easy.

---

## 4. Tax time

### Why it's changing
Chris's boyfriend on Finance Bro: he "just picked the expensive preparer and just paid them to do the taxes." Paying the best preparer solved everything, so there was nothing to decide. **No preparer can save you from a bad year, and each choice has a catch.**

### The preparers
| Preparer | Price | The catch |
|---|---|---|
| **Do it yourself** (parody tax app) | Cheap | You answer every question yourself. Easy to miss a deduction or make a mistake. |
| **The neighborhood preparer** | Fair | Good if your shoebox is clean. |
| **Tax Papí Chris** | **The most expensive** (Chris's call) | The best. Finds every deduction and judges every receipt out loud. Booked up if you wait until the last minute (then you pay for an extension or settle for whoever's left). |
| **Refund Rick** (uncredentialed) | Low fee, plus a cut of your refund | The risky option. See below. |

- Existing code has `Skip's Taxes & Vapes` and `Linda Okafor, CPA` (`PREP` in `engine.js`). DRAFT: Linda becomes the neighborhood preparer; Skip's becomes Refund Rick's storefront ("Refund Rick, in the back of Skip's Taxes & Vapes"). Ask Chris.
- DRAFT fees: DIY Brain Rot $20 / Normal $60 / Finance Bro $100; neighborhood $150 / $500 / $900; Tax Papí $300 / $1,500 / $3,000; Refund Rick $50 plus 15% of any refund.
- Preparers only work with what's in your Shoebox (garbage in, garbage out).

### Refund Rick (Chris wants the risk in the game)
Chris: "I do want the risk of having the non credentialed person being a risk and the player having an option to not pay their taxes, commit tax fraud etc."
- Promises a huge refund. He's a **"ghost preparer"**: he won't sign your return. The IRS warns about exactly this: a ghost preparer prepares a return but refuses to sign it or include a PTIN, and the taxpayer is legally responsible for what's on it.
- Sometimes it works great. Sometimes he makes mistakes, takes a big cut of your refund, or **vanishes** after filing and leaves you with the penalties, interest and audit (the IRS lists this as a real scam).
- Finance Bro players learn the real red flags: no signature, no PTIN, fees based on the size of the refund.

### The risky paths
- **Refund Rick.**
- **Fudging the Shoebox:** personal stuff swiped as business.
- **Skimming cash:** keep some cash sales off the books. Lower bill, but the books look wrong if anyone checks.
- **Not paying:** skip the bill entirely. Penalties and interest pile up every month until the IRS shows up. Finance Bro uses the real penalties (5% a month for not filing, up to 25%; 0.5% a month for not paying). Normal simplifies them. Brain Rot: the auto-filer still exists.

### The bill hits your cash
You have to actually have the money when it's due. Choices:
- **Pay in full.**
- **IRS payment plan:** interest, and it shows up on bank and investor checks (the existing `taxPlan` covers Finance Bro; extend a simpler version to Normal).
- **Skip it:** see "Not paying."

### By mode
- **Brain Rot:** the auto-filer stays. The Shoebox is an optional quick bonus. Bad picks are funny and cheap.
- **Normal:** one income tax bill a year, sales tax quarterly (Chris's existing rule), a preparer pick, the Shoebox, about 1 in 4 odds of getting caught each time you fudge.
- **Finance Bro:** quarterly estimated payments with an underpayment penalty (exists), real-ish effective rates, and preparers who ask questions mid-filing ("Did you use the van personally?"). Answering honestly vs. fudging is a choice every time.

### Getting caught
- **Normal:** about 1 in 4 each time you fudge (board-game odds).
- **Finance Bro:** starts rare but **every fudge leaves a trail.** Each new fudge raises the odds. More people look at your books: investor audits, bank loan checks, due diligence, an employee who saw something, a rival who snitches. When it hits, it hits hard. Chris approved this.
- **Brain Rot:** rarely caught, and it's funny and cheap when it is.
- **Consequences (no jail yet):** back taxes, penalties, a frozen bank account, a lien on equipment, and banks and investors who stop trusting you.

### Making fraud tempting beyond money
Chris: "It needs to be more tempting besides just the money because people like my bf don't need the money in their game so the money isn't enough incentive."
- **No reputation meter.** Chris said a meter is too many mechanics: players already juggle scenarios, mini-games and stars. **The game just remembers.**
- **What you do changes which scenarios show up.** Fudge your taxes a few times and Refund Rick finds you. Skim cash and a shady supplier shows up with a deal (cheaper or rare inventory). Vandalize a rival and someone offers you more "favors" (an inspector who doesn't see things).
- The dirty path gets **its own storyline, scenes and characters** (Refund Rick and his crowd) that clean players never see. That's the pull for players who don't need the money.
- **Playing clean is rewarded through systems that already exist:** bank rates improve with every month you stay open, and getting caught makes them worse.
- **How a new player knows:**
  - Tax Papí calls it out the first time it happens. For fudging: **"Stashing for a rainy day. Refund Rick would love to talk."** (Chris's exact line.)
  - Scenario cards say why they showed up, in one small line at the bottom: *"Because you skimmed cash last month."* Clean-play cards do too: *"Because you've stayed open 12 months."*
  - The monthly recap gets a **"Word on the street"** line: one sentence on what people are saying about you.

### Teaching: IRS facts for the tax game
Chris asked for real deduction rules from the IRS website so tax time teaches something. Use these in the Shoebox, the preparers' questions and Tax Papí's tips. The game never shows a real year, so leave years and exact dollar rates out of in-game text unless they're timeless. Simplified for a game: not tax advice.

| # | Rule (plain words) | Source |
|---|---|---|
| 1 | A business expense has to be **ordinary** (common in your kind of business) and **necessary** (helpful and appropriate). It doesn't have to be indispensable. | IRS Pub 334, Business Expenses |
| 2 | If something is part business, part personal, only the business part counts. | IRS Pub 334 |
| 3 | **Business meals are usually 50% deductible. Entertainment** (concert tickets, a club night with a client) **is not deductible.** | IRS Pub 463; Schedule C instructions |
| 4 | **Business gifts:** only $25 per person per year counts. | IRS Pub 463 |
| 5 | **Work clothes** count only if they're required AND not suitable for everyday wear. Your cute outfit from your own boutique rack doesn't count. | IRS Pub 529 (prior years), IRS Chief Counsel guidance on uniforms |
| 6 | **Fines and penalties** paid to the government because you broke the law (a health-code fine, an IRS penalty) are **not deductible.** Neither are **political contributions** or **lobbying** (very DC). | IRS Pub 334, "Expenses You Can't Deduct" |
| 7 | **Driving:** business trips count; your commute from home to your shop doesn't. The IRS sets a standard rate per business mile and updates it. | IRS Pub 334; IRS standard mileage rates page |
| 8 | **Paying employees** counts if the pay is reasonable and for real work. A sole owner's own withdrawals don't. | IRS Pub 334 |
| 9 | **Startup costs:** you can deduct up to $5,000 the first year; the rest is spread out. The $5,000 shrinks once startup costs pass $50,000. | IRS Pub 583 |
| 10 | **Equipment** is usually deducted over several years (depreciation). Section 179 lets you deduct it all at once, up to a limit. | IRS Pub 946; IRS depreciation FAQ |
| 11 | **Keep receipts** about 3 years in general, and 6 years if you left out more than 25% of your income. | IRS Topic 305, Recordkeeping |
| 12 | **Filing late:** 5% of the tax owed per month, up to 25%. **Paying late:** 0.5% per month. | IRS Topic 653 |
| 13 | **Estimated taxes:** small businesses pay as they go, quarterly. Paying at least 90% during the year usually avoids the penalty. | IRS "Pay as you go" guide; Pub 334 |
| 14 | **Ghost preparers** won't sign your return or give a PTIN, may promise big refunds or charge based on the refund, and may disappear. **You're responsible for your return no matter who prepares it.** | IRS Dirty Dozen; "What taxpayers should know when choosing a tax professional" |
| 15 | Bank fees, business licenses and regulatory fees, and interest on business debt are deductible. | IRS Pub 334 |

Source links:
- Pub 334: https://www.irs.gov/publications/p334
- Pub 463: https://www.irs.gov/publications/p463
- Schedule C instructions: https://www.irs.gov/instructions/i1040sc
- Pub 583: https://www.irs.gov/publications/p583
- Topic 305: https://www.irs.gov/taxtopics/tc305
- Topic 653: https://www.irs.gov/taxtopics/tc653
- Standard mileage rates: https://www.irs.gov/tax-professionals/standard-mileage-rates
- Depreciation FAQ: https://www.irs.gov/pub/irs-regs/depreciation_faqs_v2.pdf
- Ghost preparers: https://www.irs.gov/newsroom/be-informed-not-fooled-by-ghost-preparers-and-tax-credit-scams
- Choosing a tax pro: https://www.irs.gov/newsroom/what-taxpayers-should-know-when-choosing-a-tax-professional
- Pay as you go: https://www.irs.gov/payments/pay-as-you-go-so-you-wont-owe-a-guide-to-withholding-estimated-taxes-and-ways-to-avoid-the-estimated-tax-penalty
- Work clothes (prior Pub 529): https://www.irs.gov/pub/irs-prior/p529--2017.pdf
- DC property tax rates: https://otr.cfo.dc.gov/page/real-property-tax-rates

**Shoebox receipt examples (match the business type; every brand is a parody):**
- Pizza: flour and cheese order (business), delivery van gas (business), the health-code fine (not deductible, rule 6), your streaming subscription (personal), a weekend trip "for research" (personal).
- Bar: liquor order (business), a DJ for Friday (business), your own birthday tab (personal), a donation to a city council campaign (not deductible, rule 6), concert tickets with a vendor (entertainment, rule 3).
- Boutique: inventory dresses (business), hangers and bags (business), the outfit you wore to brunch from your own rack (personal, rule 5), a $90 gift basket for your landlord (only $25 counts, rule 4).
- E-commerce: packaging and shipping labels (business), ad spend (business), the phone case you kept for yourself (personal).

---

## 5. Rivals

- **All of these moves, and the player can do all of them back** (Chris: "ALL the above and can even vandalize your business and yes player should be able to fight back and do all the above back to them"):
  1. **Price war:** they undercut you; you choose whether to match.
  2. **Poaching:** they try to steal your best employee.
  3. **Opening next door:** a copycat moves onto your block.
  4. **Review bombing:** fake bad reviews you can report or answer.
  5. **Snitching:** tip off inspectors or the IRS. If your books are dirty, it hurts.
  6. **Stealing your bookings or pop-up spot.**
  7. **Vandalism.**
- The existing player moves (`SABOTAGE`: reviews, poach, tip, war) expand to the full list.
- **Feuds escalate:** hit them, they hit back harder.
- **Dirty moves carry risk** (getting caught, the police, retaliation) and feed "the world remembers" (section 4).
- **Rivals open, close and come back all the time.** Some stick around for good. **Doing well brings more of them.** Chris: "this is the first layer of the world being influenced by the player doing well."
- **The player can put a rival out of business.** A new one moves in eventually.
- **Rivals can put the player out of business** too (Normal and Finance Bro).
- **Brain Rot keeps its rule:** their sabotage backfires in a funny way and never works. Yours still works.

### Bankruptcy and the crowdfund
- Chris: "Player can lose everything and go bankrupt but they get like a group of regulars that crowd fund for a new business but they don't get a lot just enough to get them started but not like very new player like they should struggle."
- **Brain Rot: no bankruptcy.**
- Normal and Finance Bro: lose everything, then the regulars crowdfund a small restart in the same save slot. DRAFT: about 60% of a new game's starting cash, so the player must start smaller (cheaper lease, coworking, fewer upgrades).
- **The save is never wiped.** The bankruptcy stays in the player's history and banks remember it (higher rates, DRAFT: no loans for 6 game months).
- DRAFT trigger: can't cover rent, payroll or a tax bill for 14 game days with no way to borrow.

---

## 6. Employees, audits and inspections

### Audits and inspections always cost money
- Chris: "Why is finance bro mode going through audit or health inspections the player getting money!? NO!" **Audits and inspections never pay the player.**
- They always cost money, priced by mode. **Audits required by investors cost more,** because you sought them out.
- DRAFT costs:
  - City inspection fee: Brain Rot $50, Normal $250, Finance Bro $500, plus any fines for what they find.
  - IRS audit (your time and a professional to answer it): Brain Rot $100, Normal $1,000, Finance Bro $4,000, plus back taxes and penalties if they find something.
  - Investor-required yearly audit: Brain Rot $1,000, Normal $5,000, Finance Bro $12,000.

### Secret employee misconduct
- Employees can secretly do things that show up at an inspection or audit, **on each mode's odds.**
- DRAFT types (matched to the business): skimming the register (exists: `sk`), comping friends, drinking on shift (bar), serving without checking IDs (bar, ties to the ID check), taking stock home (boutique), faking hours, health-code shortcuts like reusing old toppings (pizza), giving unapproved discounts.
- Surfaces at: a health or city inspection (code problems), an audit (cash or inventory that doesn't add up), or a scenario.
- DRAFT odds per employee per month: Brain Rot 2% (and the cat cam catches most of it), Normal 6%, Finance Bro 4% but harder to spot.

---

## 7. New ways to make money

### Pop-ups at the park (pizza and boutique)
- **Comes with a fee.** DRAFT: Brain Rot $100, Normal $400, Finance Bro $800 per day.
- **You choose how much supplies or inventory to bring.** Unsold food is wasted. Unsold boutique stock comes back, some of it damaged.
- **The odds of making more than at the shop vary** by mode, weather, season and your stars.
- **If you don't have employees and/or a manager, the shop doesn't make money while you're away.** (Chris's rule.)
- Mini-game: crowd calling (section 2).

### Private bookings (bar)
- Chris loved this. A bachelorette party, a birthday or a lobbying firm's happy hour books the bar.
- **The money is guaranteed, but your regulars get turned away that night.** Book too often and your regulars leave.
- DRAFT: offered 1–2 times a month once the bar has 2 stars; pays about 1.5–2x a normal night's sales for that day; more than 2 bookings in a month lowers regular traffic for a week. Brain Rot regulars barely mind.
- Not "event nights" (Chris didn't like that idea).

### Online orders (pizza and boutique)
- **Its own Online tab**, separate from the rush, with a **"Taking orders: on/off"** switch. Chris: "it should be able to switch new orders on or off which is something that will make it different from the rush because the rush is the rush and customers can want remakes or request refunds."
- No one in front of you asking for a remake. Online problems come later: **late orders, bad reviews and returns.**
  - Leave it on when you can't keep up: orders run late and reviews tank.
  - Switch it off too often: the app pushes you down the list. Brain Rot barely punishes this; Finance Bro punishes it hard.
- **Costs:** an upfront setup cost (website plus joining a delivery or store app with parody names, e.g. "DoorDish," "Shopifly"), a monthly platform fee, and a cut of every order (delivery apps realistically take 15–30%).
- **Heavy cost, heavy sales, profit only after time passes** (Chris's rule). DRAFT time to profit: Brain Rot about 1 game month, Normal about 3, Finance Bro about 6, and it can fail if it's not managed.
- **Boutique:** returns (about 1 in 4 online clothing orders), and you pay the return shipping.
- **Pizza:** delivery distance and cold-pizza complaints.
- **Finance Bro:** a P&L split by in-store vs. online.

### "An online brand wants space in your store" (all three businesses)
Chris approved these for the boutique, pizza shop and bar (a hot sauce brand at the pizza counter, a canned cocktail brand at the bar).
1. **"An online brand wants to rent a corner of your store."** Rent every month, less floor space for your own stuff.
2. **"An online brand wants to sell their products in your store."** You keep a cut of each sale. Their stock isn't yours (Finance Bro lesson: consignment isn't your inventory, so your revenue is only your cut).
- **The catch:** the brand might flake, their stuff might not fit your vibe, or they might take more than their share. Normal: about 1 in 4 deals goes sideways.
- DRAFT: corner rent $300–$1,500 a month depending on the shop and mode; consignment cut 25–40%.

---

## 8. New business type: e-commerce

- **Products the player picks from:** candles, skincare, phone cases, t-shirts, hats and more. Each has its own margins and return rate (t-shirts get returned for fit; candles almost never come back).
- **Where it starts:** a **coworking space** (cheap, very little inventory storage), a **small warehouse space** (more rent, room to grow), or **the boutique's back room** for a boutique player. No apartment (Chris isn't ready to build one).
- **Inventory is paid for upfront.** Cash gets stuck in boxes on a shelf: the core tension of e-commerce.
- **Ad spend brings in shoppers.** Some buy, some return things.
- **Big holiday rush** (a parody of Black Friday).
- **By mode:** Brain Rot = ads run on autopilot; Normal = you set the ad budget; Finance Bro = customer acquisition cost, return on ad spend and inventory turnover.
- **Mini-games:** Pack the Boxes (its rush), Load the Car, the package thief chase.
- **Wording:** e-commerce never says "walk-ins," "tables" or "drinks" (rule 6). Add e-commerce to the wording sweep tests.
- Profit comes after time, like online orders.
- DRAFT rent: coworking $400–$900 a month; small warehouse $2,500–$5,000 a month.

---

## 9. Seasons (visual)

- Chris: "No the only feature of seasons was seasons like patio season but not like it's winter and there's little snow on the ground or the leaves changing colours." Seasons already exist as gameplay (patio season, holiday shopping); **Update 2 adds how they look.**
- **Snow on the ground and roofs, fall leaves, blossoms.**
- **No falling particles** (no precipitation, no blowing leaves): Chris says it's too large a risk of lag.
- **NO drawing in code** (Chris's rule). Every seasonal look is an image from the Vercel art pipeline (or another image tool), never canvas shapes.

---

## 10. Art list and budget

Art goes through the existing pipeline (Vercel AI Gateway, `bfl/flux-3.1-image`, about $0.0225 per image, cut into sprites). **Show Chris a small test batch of each new look before generating the rest. Tell Chris before spending money** (existing rule). Rough estimate, including retries: under $10 of the $20 credit.

| Set | About how many images |
|---|---|
| Seasonal versions of buildings and scenery (snow, fall, blossom) | 90–110 |
| Shadow crowd for pop-ups | 15–20 |
| DC street chase: lanes, obstacles, helpers, 4 runners | 20–25 |
| E-commerce: shop, warehouse, coworking, box rush art, products, car and mailbox | 40–50 |
| ID check: IDs, door, VIP list | 10–15 |

---

## 11. Not in Update 2 (deferred)

- **Tech business:** starts in a coworking space; can rent an office; buying a commercial office building costs a realistic amount.
- **Jail.** (The chase engine can be reused for jail breaks later.)
- **Developer Lite (Update 3):** an NPC unlocked by the Chapter 2 meeting who can make leases and shops cheaper or more expensive; tap an empty lot to work with him on future spots. Later, a full real estate developer path.
- **Red Tape** returns when the player can influence the city.
- **Investors, deep version:** a full relationship system and real board meetings.

---

## 12. Robot playtesters (pass/fail tests)

Add to `tests/` and run them in every phase. Each simulates players across modes, business types and seeds.

**Player types:** by-the-book, fraudster, mini-game grinder, skipper (never plays mini-games), perfectionist (upgrades everything before expanding).

**Must pass:**
- Books balance for every player type, mode and business type (balance sheet `check` = 0, cash flow ties).
- A by-the-book Finance Bro player **can't own a building outright in year 1** (a mortgage is fine).
- **No investor ever takes less than its mode's minimum** equity, and nobody gets investors before the mode's minimum months.
- **No player is debt-free with multiple locations early** without fraud or a big risk.
- A Finance Bro fraudster who isn't caught ends meaningfully ahead of a clean player (fraud is tempting), and one who is caught ends meaningfully behind.
- **Brain Rot never goes bankrupt.**
- The skipper still progresses (reaches the ladder steps, slower); the grinder is never more than a small amount faster from mini-games alone.
- Property tax is at $0 by every year end when paid, and penalties and liens apply on the right modes when it's not.
- Old saves (every fixture in `tests/saves/`) upgrade, keep their buildings and investor deals, start property tax going forward, and still balance.
- Pacing targets from `CLAUDE.md` still hold.

---

## 13. Draft numbers for Chris to approve

| Item | Brain Rot | Normal | Finance Bro |
|---|---|---|---|
| Earnings multiple for valuation | 4x | 3x | 2x |
| Minimum equity per investor deal | 10% | 20% | 30% |
| Closed months before investors | 2 | 6 | 9 |
| Interview fee | $25 | $150 | $300 |
| City inspection fee | $50 | $250 | $500 |
| IRS audit cost | $100 | $1,000 | $4,000 |
| Investor-required audit | $1,000 | $5,000 | $12,000 |
| Misconduct odds per employee per month | 2% | 6% | 4% (harder to spot) |
| Pop-up fee per day | $100 | $400 | $800 |
| Online orders: months to profit | ~1 | ~3 | ~6 |
| DIY / neighborhood / Tax Papí preparer | $20 / $150 / $300 | $60 / $500 / $1,500 | $100 / $900 / $3,000 |
| Refund Rick | $50 + 15% of refund | same | same |
| Crowdfund after bankruptcy | — (no bankruptcy) | ~60% of starting cash | ~60% of starting cash |
| No loans after bankruptcy | — | 6 game months | 6 game months |
| Benj and Tara frequency | at most ~1 in 12 named-character moments each, never back to back | same | same |

Also DRAFT and unconfirmed: the progression ladder (section 3), private-booking numbers, corner rent and consignment cut, e-commerce rent.

## 14. Open questions for Chris

1. Preparer names: does Linda Okafor become the neighborhood preparer, and does Skip's Taxes & Vapes become Refund Rick's storefront?
2. ID check photos: shadows, or the existing mini character art?
3. The progression ladder: keep, add or cut steps?
4. Finance Bro second-location pacing: keep the Normal rule (1–2 game years) as the guide and make Finance Bro "tight" through money rules only, or set a separate target?
5. Any DRAFT number above he wants changed.

---

## 15. Chris's answers (Dec 25). These win over anything above.

- **Linda Okafor** is the neighborhood preparer, **Skip's** is Refund Rick's storefront, and investor Linda Park gets renamed (proposed: Vivian Park).
- **ID check photos** use the existing characters. Chris: "it's just faces on IDs I think it's okay."
- **Many shops are fine, with real cost.** Chris: "it shouldn't be as easy for players to OWN the buildings without even being one game year in minimum." So nobody can buy a building before one full game year, mortgage or not. No separate second-shop target for Finance Bro.
- **Investors** can come early, but with "REAL equity takage and not a lot but a reasonable amount of cash especially for new businesses."
- **Chase:** jump and slide can stay or go. "Whatever makes it less laggy."
- **County votes are paused** along with Red Tape. "I don't think that whole part of the game is even ready."
- **Brain Rot** keeps the auto-filer. The preparers are an optional paid upgrade.

- **More shops:** no checklist to unlock one. Every new shop needs its own manager, plus the real buildout, rent and payroll. The "steps" in section 3 are just small wins along the way.
- **Buildings:** fine to buy, with "REAL mortgages and loans." DC/NoVA prices and realistic down payments.
- **Property tax goes up every year,** and how much depends on what the building is worth. There has to be a real reason to upgrade anyway.
- **"got that neckkk boiiiii"** = an employee gets caught. **Refund Rick** = the too-friendly uncle (R-A).
- **Claude decides the numbers** from the three modes. Don't ask him to approve them.

## 16. Numbers, decided (section 13 stands except where this changes it)

Finance Bro is the researched number. Normal is a fair mix. Brain Rot is easy and automatic.

| Item | Brain Rot | Normal | Finance Bro | Why |
|---|---|---|---|---|
| Building price | 95x monthly rent | 130x | 171x (a $7K rent = about $1.2M) | A 7% cap rate is what DC retail trades at (Matthews, Q3) |
| Down payment | 10% | 20% | 25% | Conventional commercial loans want 20-35%; SBA 504 asks 10-20% |
| Earliest purchase | 12 months open | 12 | 12 | Chris's rule |
| Income check | none | profit covers the payment 1.1x | 1.25x | Lenders want 1.20-1.35x |
| Mortgage | 6%, 25 years | 8%, 25 years | 7.5%, 25 years | Conventional rates run about 6.5-8.5% |
| Closing costs | none | 1% | 3% | Claude's estimate, not sourced |
| Property tax | 1%, auto-paid | 1.65% | 1.65% | DC's commercial rate under $5M |
| Yearly value increase | 2% | 3%, +1% in busy spots | 0-8% by location and how the shop does | Arlington's general commercial property rose 3.7% for 2026 |
| Upgrades added to the building's value | 50% | 50% | 60% | So upgrading raises the tax AND what you own |
| Second shop's manager | auto-hired | required | required | Chris's rule |
| Most an investor gives in year 1 | $75K | $40K | $50K | "Not a lot but a reasonable amount" |
| Crowdfund | none | 60% + cheap comeback space | same | 60% can't open a normal shop |

**What a shop should keep (Finance Bro):** pizza 5-9% of sales, bar 10-15%, boutique 5-10% (no good source for boutiques, so that one is an estimate). Before Update 2 the pacing bot kept about 14% (pizza) and 23% (bar). That's the main reason money felt easy. Fix it in Phase 2.

**Why upgrade if taxes go up:** every upgrade must earn back clearly more in sales than it adds in property tax, and it raises what the building is worth. The upgrade card shows both. A robot test enforces it.

**Sources:** [Matthews DC retail Q3](https://www.matthews.com/insights/washington-dc-retail-q3-2026) · [SBA 504, NerdWallet](https://www.nerdwallet.com/business/loans/learn/sba-504-loans) · [Commercial loans guide, Financer](https://financer.com/us/wiki/commercial-real-estate-loans/) · [DSCR 2026](https://commercialloandirect.com/2026-dscr-requirements-commercial-real-estate-loans) · [Arlington assessments](https://www.arlingtonva.us/About-Arlington/Newsroom/Articles/2026/Arlington-Property-Values-See-Overall-1.1-Increase-for-2026) · [Restaurant margins, Toast](https://pos.toasttab.com/blog/on-the-line/average-restaurant-profit-margin) · [Bar margins, Toast](https://pos.toasttab.com/blog/on-the-line/bar-profit-margin). Read as search summaries, not full reports.

**Still open:** Chris's review of `SCRIPT-U2.md`.
