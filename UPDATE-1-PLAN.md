# Update 1 — "Anyone can pick it up"

The biggest update so far. It's built from friends' feedback (needs a tutorial, a customizable character, everything matching your business type) and Chris's plans (taxes, fraud, rivals, Chapter 2).

**Build order.** Saturday is gameplay first. Sunday is everything else, then test and ship. If Saturday runs out, Sunday picks up where it stopped. Nothing ships until it's tested.

## Saturday (gameplay)

1. **Save upgrades + multiple save slots.** Old saves upgrade in place. Players can keep several saves (for example, a Brain Rot city and a Finance Bro city). Modes stay locked per save; to switch modes, start a new save. Add a save picker.
2. **Balance pass.** On Normal, a second shop takes 1–2 game years without loans. Loan rates depend on history (see Loans). Simulate players who skip mini-games, play some, and play all of them, in every mode, and tune to these targets.
3. **Shop upgrades, seasons, daily challenges.**
   - Shop upgrades: decor, a better sign, outdoor seating, new menu items, cocktails or clothing lines. Each one costs a little and visibly raises stars and customers.
   - Seasons and holidays per business type: summer patio season for bars, holiday shopping for boutiques, "The Big Game Sunday" for pizza (parody name, no real brands). Busy weeks to prepare for, slow weeks to survive.
   - Tax Mamí's daily challenge: one small goal per day for a small reward (for example, "20 walk-ins with no walkouts," "a rush with zero wrong orders").
4. **Rivals for every business type**, plus sabotage (see Rivals).
5. **Taxes, fraud and skimming**, with filing at the county building (see sections below).
6. **Mini-games: Job Interview and Red Tape** (see Mini-games).
7. **Chapters 1 and 2 + buying your building** (see Story).

## Sunday (the rest)

1. The mini (character creator) and the returning-player update flow.
2. Tax Mamí Chris: pre-setup intro, first-day tutorial, drip tips, the always-visible "?" button.
3. Wording sweep (nothing says "pizza" at a bar or boutique) and parody brand names.
4. Backup code, Home Screen reminder, feedback button.
5. Full test on copies of old saves, then ship. Bump the `sw.js` cache name.

## Existing players and continuity

- Same link, same save key. Saves upgrade in place: cash, shops, employees, loans and books stay.
- **Taxes start the moment they open the updated game.** No back-tax bill for anyone.
- **Only returning players** see the update flow. New players never see a "What's new." They just get the game.
- Returning-player flow:
  1. Tax Mamí Chris pops up: *"Girl! You look a mess… let's get you fixed up."*
  2. The mini creator opens (starting from a messy default look).
  3. After saving: *"Now that you got your lace laid down, here's the tea you missed ☕"*
  4. Recap: *"Hey girl hey! Here's the tea on Update 1"* covering taxes (with the Uncle Sam line), rivals, fraud and skimming, upgrades, seasons, daily challenges, Chapter 2, the "?" button.
  5. Back to their city with their mini standing outside their shop.

## The mini (character creator)

- Cartoon isometric style that matches the city.
- Everything customizable: skin tone, hairstyle, hair color, body type, outfit, accessories (glasses, earrings, hats, chains).
- Shows up in the top bar, on event cards, and standing outside the player's shop on the map.
- New players make it during setup; returning players get it in the update flow.

## Tax Mamí Chris (narrator)

He/him. A gay FinanceTok influencer, also "Finance for Clicks Chris." Base his cartoon look on Chris's photo (Chris will provide it). Same tips in Story and Sandbox.

**Pre-setup intro (new players):** *"Hey! Welcome to FinanceTok with Tax Papí Chris!"* He explains Story vs. Sandbox on that screen, then each difficulty on the next screen, then the player makes their mini.

**Story opening cutscene:** the player is scrolling FinanceTok, sees influencer after influencer cashing in, Tax Mamí Chris pops up, and the player decides their business idea beats posting content.

**First-day tutorial** (arrows, one tap per step, skippable):
- Pick a FOR LEASE spot, then choose a business type.
- Signing: *"Phew! In this economy the landlord wants rent AND tenant improvements in one check… we gotta get this hustle on."*
- Pricing: *"Babe… you're fueling the economy. Know your worth."*
- Rush: *"If money's tight, play the rush! You get extra tips. If not, that's okay, the work continues."* Make clear that mini-games are optional.
- Office (first visit): *"Being a CEO starts with: what do we do next, and where does the money go?"*
- Ends with a "How to win" card. The "?" button is always visible and replays the tour or explains the current screen.

**Drip tips** (each shows once, the first time it happens):
- First walkout: *"Service sucks! Either pay for help, upgrade your life, or get it together STAT."*
- First month close, profit: *"BIRKIN BAGS OTW! But we have to make it last first."*
- First month close, loss: *"Every rose has its thorn. Either we get it together or ask ChadGPT if we can pay employees and bills with MasterCharge."*
- First hire: *"Your first employee! Pay them right, treat them right, and check those timecards… for reasons."*
- First investor meeting: *"It's a dog-eat-dog world. Know the numbers, or know how to improv your way through."*
- First cash-negative day: *"Girl, your account is NEGATIVE. Profit on paper doesn't pay rent. Cash is queen. Cut costs, run a rush, or call the bank."*
- First skimming hint: *"The register's short again 👀 Money doesn't just walk out the door… unless somebody's walking it out."*
- First quarter (taxes): *"Uncle Sam got me! I owe him 10K in taxes and they don't take Pay in 4! I'm letting you know TODAY, you gotta start thinking about your taxes."* ("Pay in 4" is generic wording, not a brand.)
- County building, first tap: *"Welcome to the county. We collect the taxes, handle the permits and build out for new residents."*
- Finance Bro, start of each year: *"New year, new tax strategy! Cheap preparer or fancy CPA? Pay quarterly or one big bill at year end? Choose wisely."*
- He also explains each optional feature the first time it appears: rushes, marketing, team, Plan, investors, taxes, controls, upgrades, seasons, daily challenges.
- Home Screen reminder for new players, with steps for iPhone (Safari → Share → Add to Home Screen) and Android (Chrome ⋮ → Add to Home screen): *"Add me to your Home Screen, babe, or Safari might delete your empire."*

**More of Chris's own lines** (word for word, from his voice notes):
- Customer acting up, and the start of the chase: *"GIRL! You acting a fool in MY place of business on THIS DAY"*
- The choice to chase: *"GET UR MONEY GURL!"*
- Employee quits: *"girl bye🤣"*
- Friend asks for money: *"chyy I'm down to my last dabloons but I'll spare for you"*
- Ex walks in: *"Need to spin the block one more time for good measure"*
- Huge sales day: *"YASSS"*
- Being broke: *"We have to lock IN"*
- Somebody brags about crypto: *"🙄"*
- Bad review: *"Every rose has its thorn. How are we going to keep reviews good forward"*
- Taxes due: *"Uncle Sam acts like im big daddy!"*
- Friend buys something dumb: *"chy you can come spend some money here!"*

## The chase
A customer sees the bill and runs. Let them leave and eat the cost, or chase them: three lanes, swipe to switch, jump and slide. VERY hard but always winnable (`node tests/chase.js` proves it). Jail breaks in Update 2 reuse it (`CHASE.start`).

## Startup money has a cost
New games start with savings, a 401(k) and Grandma's money. Cashing out costs $9K (Brain Rot), $17K (Normal) or $24K (Finance Bro), billed after the first December. Older saves never owe it.

## Taxes

You pay at the **county building** on the map (tap the dome). The Office shows the status too.

**Filing screen:** shows what you owe, plus a **slider**. Green means you paid everything or more. Red means you're fudging. The correct amount is always shown, so fudging is a deliberate choice.

- **Brain Rot:** an auto-filer pays by default. Fudging is optional. About a 1 in 4 chance of getting caught, and it's comedy: an IRS agent takes what you shaved plus a 25% "snack fee," with a line that matches the business:
  - Pizza: *"An IRS agent pulled up, ate a slice, and took $X. Honestly? Fair."*
  - Bar: *"An IRS agent sat at your bar, took a shot on the house, and took $X on the way out."*
  - Boutique: *"An IRS agent tried on a blazer, kept the blazer, and took $X."*
  - Every future business type gets its own version.
- **Normal:** sales tax every quarter, one income tax bill at year end (flat effective rate). About a 1 in 4 chance of getting caught. If caught: back taxes, penalties and interest, plus a news story that hurts reputation and business: *"Uncle Sam called. He wants his money and he put you on blast. Reputation and business took a hit, and he wants his money."*
- **Finance Bro:**
  - Sales tax every quarter, always. That money was collected from customers; it was never yours.
  - Income, state and city taxes: the player chooses **quarterly or yearly** at the start of each year.
    - Quarterly: smaller bills, no underpayment penalty, but higher prep fees and four filings (four chances to get caught if fudging).
    - Yearly: keep the cash all year and pay one fee, but face an underpayment penalty plus interest and a big bill that can wipe out cash. If unpaid: an IRS payment plan with interest; miss it and you get a lien.
  - Choose a **tax preparer** (cheap, riskier, will fudge for you) or a **CPA** (expensive, finds deductions, lower audit risk). The CPA refuses to fudge: *"I respect the gamble, but my license is not worth an extra few bucks. File at the courthouse or find a cheaper preparer who can take the risk."*
  - Odds of getting caught: **rare but brutal**, about 1 in 10 per fudged filing, higher for bigger fudges.
  - If caught: an audit letter (*"An audit letter just hit your desk. Babe… sit down. And maybe call a lawyer."*), then back taxes, a 20–75% penalty, a scandal, and an **IRS lien**: no loans or new locations until it's paid (*"There's a lien on your business. No loans, no new locations, no nothing until you pay Uncle Sam. He's a petty king."*).
  - **No jail in Update 1.** Jail comes in Update 2 (a skilled manager can keep the shops running while you're inside).
- Random events: your preparer filed late (late fee), your CPA found a deduction (+$800), Virginia audits your sales tax, and a fake IRS scam call demanding gift cards (*"Girl, the IRS does NOT call you demanding gift cards. Hang up!"* / if you fall for it: *"...and that's how you lost $1,200 to a man named 'Agent Steve.'"*).

## Fraud and skimming

**Employee skimming** (every mode, on that mode's odds). Some hires secretly have sticky fingers. You find out through the numbers, not their profile: the register is short at close, costs creep up on certain shifts, sales are low when one person works.
- **Brain Rot:** the cat cam catches them automatically, the money comes back, and they're always arrested. *"Cat cam caught Brayden red-pawed 😾 Arrested, fired, money's back."*
- **Normal:** news tips (*"Register's short again on Kayleigh's shifts 👀"*). Buy a camera, confront them or fire them. There's a chance to get the money back. Pressing charges is optional. *"Caught them! Press charges or just let them go? You might see that money again… might."*
- **Finance Bro:** a cash over/short report by shift, pour cost vs. target (bars), and who counts the cash vs. who deposits it (when the same person does both, a manager can skim big). Controls you can buy: POS system, cameras, two-person close, surprise counts, background checks. If caught, the money is gone, but you can press charges. *"Caught them, but that money's gone. Press charges to scare off the next one, or skip the court fees."*

**Wage shaving** (player fraud; every mode): a toggle in Office → Team, "Round timecards down." It saves money until morale drops and, on that mode's odds, a Department of Labor claim hits: back pay, penalties, a headline.
- When they get caught (Chris, Update 2: never warn them first, it's odds): *"Rounding timecards down? Bold. Your crew isn't dumb, and the Department of Labor definitely isn't."*
- Claim: *"Your cook filed a wage claim. Pay back every penny, plus penalties. Turns out stealing from employees is still stealing."*
- Event: a cook asks why their paycheck is short.

**Cut:** running personal expenses through the business (doesn't fit a tycoon game).

## Rivals and sabotage

- Every business type gets rivals (rival pizza chain, rival bar, fast-fashion boutique). They grow on their own, opening locations and taking customers within a few blocks.
  - Brain Rot: rivals keep failing.
  - Normal: board-game odds.
  - Finance Bro: a real competitor with the same odds as you, as realistic as possible.
- Sabotage the player can do: fake bad reviews, poaching their best employee, a "tip" to the health inspector, a price war.
- Sabotage rivals can do: the same list.
  - Brain Rot: theirs never works, and they never start it.
  - Normal: board-game odds; they sometimes start it.
  - Finance Bro: realistic odds; they start it when it makes business sense.
- The player can get caught sabotaging (lawsuits, reputation hit), on each mode's odds.

## Mini-games (all optional)

- **Existing rushes:** pizza = build the pizza (drawn toppings), bar = mix the drink from a recipe, boutique = style the look.
- **Job Interview** (unlocks in Chapter 2): read a candidate's answers and spot red flags. A good interview lowers the chance that hire turns out to be a skimmer.
- **Red Tape** (county building): when the county proposes a tax rate hike or a permit fee increase, clear stacks of paperwork in our own block puzzle (based on Jelly Drop; no Block Blast branding). Score high enough and the increase is voted down; skip it and it probably passes, on each mode's odds.
- No grinding: bonuses shrink with repeated play.

## Loans

- No credit history means a higher interest rate. The rate drops for every month the business stays open.
- Seasonal surges happen regardless of history. Busy months help you qualify, but the bank still checks your books.
- Loans can shortcut the 1–2 year wait for a second shop, with real risk if payments are missed.

## Story

**Opening:** the scrolling-FinanceTok cutscene (above).

**Chapter 1: Getting Started**
1. Open your first business
2. Make 300 sales
3. Get a shop to 3★
4. Finish your first month (profit not required)

Reward: if you made a profit, an investor who's been watching your shop gives you a **$2,000 cashier's check** as a tip. If not, a customer leaves a **$500 tip**.

Unlock after Chapter 1: **buy your building** at standard terms (down payment plus mortgage; no more rent). On Finance Bro the building is an asset, the mortgage a liability, and the building depreciates.

**Chapter 2: Getting Established** (the world reacts to you)
1. Survive a rival: one opens nearby and you're still standing a month later
2. Finish a month with a profit
3. Build a team: 3+ employees, or a manager
4. Lock in a budget and close that month

Reward, based on how you did:
- Crushed it (beat your budget, strong profit): a meeting with an investor
- Solid: you meet the **real estate developer**, who offers better mortgage terms for buying your building
- Scraped by: a cash prize

**Later chapters** (not in Update 1): Franchise Era, then Wall Street Era. The dream ending is an IPO or a big high-value exit. City projects also belong in a later chapter: paying at the county building for a park, a Metro stop or new housing, so the player shapes the city. Further out: new cities, and better odds on bribes and lobbying as you grow. Founder backstory: they kept watching influencers make their own money, decided their business idea would beat posting content, and now have to put in the time.

## Other Update 1 items

- **Backup code** in Settings: copy and paste to restore a game on any phone.
- **Feedback button** in Settings: auto-includes mode, game day and cash.
- **Mode picker in plain words** on setup ("Never played these? Brain Rot. Want a challenge? Finance Bro."). Normal is the default. Brain Rot hides Plan and Investors until the player wants them.
- **Wording sweep:** bar and boutique events, rush results and news use their own words (a friend caught "pizzas tossed" at a bar).

## Not in Update 1

- Update 2: the tech business (dating app: users, subscriptions, churn, server costs), jail, more fraud depth.
- Later: new cities, more chapters, monetization (itch.io pay-what-you-want and a cosmetic supporter pack first).

## Saved for Update 2
- **Seasons you can see** (Chris: "for the next BIG update"): fall, winter, spring and summer change how the city looks. Leaves and pumpkins, snow and holiday lights, cherry blossoms, summer patios. Seasonal menus, looks and rushes for bar, pizza and boutique, in all three modes. Update 1 stays about gameplay.
- Jail, and city projects in a later chapter (see above).
