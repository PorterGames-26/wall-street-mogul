/* Wall Street Mogul: the little things that happen between rushes. Chris approves these lines, so keep them easy to read and edit.
   VOICE: Chris talks in disbelief. Short. Caps on the ONE word that matters. Rhetorical questions. Money references (Birkin, Pay in 4, your 401k).
   No pet names as filler: "babe" only where Chris wrote it himself.
   {n} a customer, {e} an employee, {shop} your place, {me} the founder, {They}/{they}/{them}/{their} the founder's pronouns, {boss} a rival owner
   A choice is [button, what happens, effects, shady?, gamble?]. A gamble is [chance, what happens instead, effects].
   effects: c cash (share of a normal weekday), r stars, a how many people know you, b [crowd size, days, why], m crew mood,
            em that person's mood, w raise in $/hr, sk skill, quit they leave, rv rival strength, later [days, chance, what happens, effects]
   t limits it to one kind of business. emp: 1 means it only happens if you have employees. */
(function (root) {
'use strict';
const NAMES = ['Edda', 'Erica', 'Giselle', 'Tara', 'Benj', 'Monique', 'Deacon', 'Marcus', 'Sunny', 'Kiki', 'Paloma', 'Reggie', 'Tiffany with two Fs', 'Dre', 'Yolanda', 'Preston', 'Imani', 'Big Mike', 'Carol from HR', 'Javi', 'Nadia', 'Wes', 'Bianca', 'Omar'];
const DRAMA = [
  /* ---- bar ---- */
  { t: 'bar', h: 'She needs an exit', x: '{n} is on a first date and he’s been explaining crypto for FORTY minutes. {n} mouths “help me” over his shoulder.', o: [
    ['Yell that her car is getting towed', 'She ran. She came back an hour later with six friends and told everybody you’re a safe place. That’s marketing you can’t buy.', { c: .3, b: [1.15, 5, 'Girls’ night word of mouth'], r: 3 }],
    ['Not my business', 'She put it in the review. Not him. YOU.', { r: -4 }],
    ['Upsell him the $28 whiskey', 'He bought three to look rich. Card went through on the second try.', { c: .25 }, 0, [.35, 'He bought three to look rich, then disputed the charge. Of course he did.', { c: -.2, r: -1 }]]] },
  { t: 'bar', h: 'The ID says 34. The braces say 16.', x: '{n} hands you an ID from Hawaii. {n} is wearing a Fairfax High lanyard. Like, currently.', o: [
    ['Take the ID', 'You kept your license, which costs more than this child’s entire future. Correct.', { r: 2 }],
    ['Serve them. It’s one drink', 'It was fine. This time. You’re going to think about it all week though.', { c: .1, later: [6, .5, 'Remember the kid from Hawaii? The liquor board does. They have PHOTOS.', { c: -1.6, r: -7, b: [.85, 7, 'Liquor board notice in your window'] }] }, 1]] },
  { t: 'bar', h: 'Fourteen bridesmaids', x: 'A bachelorette party of fourteen just walked in. Matching sashes. One is already crying. They want the whole back section.', o: [
    ['Give them the back section', 'Regulars got pushed out and three of them were MAD. But the bar tab? Phenomenal.', { c: .9, r: -2, a: 4 }],
    ['Charge a $400 minimum', 'They paid it without blinking. Weddings make people forget what money is.', { c: .7 }, 0, [.3, 'They walked. Fourteen people. To your competition. In a LINE.', { rv: .1, a: -2 }]],
    ['We’re full', 'You had eleven empty stools. The bride posted that too.', { r: -3, m: 3 }]] },
  { t: 'bar', h: 'The DJ wants a residency', x: 'A DJ named {n} will play every Friday for a month. $600 now. {n} also says “trust me” twice in one sentence.', o: [
    ['Pay for the month', 'The line went around the corner. You’re the Friday spot now.', { c: -.7, b: [1.3, 14, 'Friday DJ'], a: 5 }, 0, [.35, 'He played his own podcast. For two hours. People paid their tabs just to leave.', { c: -.7, r: -4 }]],
    ['One night, see how it goes', 'Decent. Not life changing. Neither is he.', { c: -.15, b: [1.12, 3, 'Try-out DJ'] }],
    ['No', 'He’s at your rival’s place now, and I can hear the bass from here.', { rv: .15 }]] },
  { t: 'bar', h: 'An open tab and no owner', x: 'Someone left without closing out. $340. The card on file says “Bands with Benj LLC.” I can’t.', o: [
    ['Run the card', 'It went through. On the FOURTH try, but it went through.', { c: .4 }, 0, [.45, 'Declined. Declined. Declined. He says it’s “a cash flow thing.” It is not a cash flow thing.', { c: -.2 }]],
    ['Post the receipt online', 'TARAble duetted it. You’re booked all weekend.', { a: 8, b: [1.2, 4, 'The Benj receipt'], c: -.2 }]] },
  { t: 'bar', h: 'Somebody’s getting swung on', x: 'Two men are about to fight over a parking spot neither of them has.', o: [
    ['Step in between them', 'You got them both water and a mirror. They hugged. Men are SO strange.', { r: 3 }, 0, [.3, 'You caught an elbow. Urgent care doesn’t take Pay in 4 either.', { c: -.5 }]],
    ['Call the cops', 'Handled. But a squad car out front on a busy night? People drove right past.', { b: [.85, 2, 'Police car out front'] }],
    ['Sell tickets', 'Everybody filmed. Two chairs died. Your insurance has questions.', { a: 6, c: -.3, r: -3 }, 1]] },
  /* ---- pizza ---- */
  { t: 'pizza', h: 'Forty pizzas. One hour.', x: 'A Hill staffer needs forty pizzas in ONE hour. “It’s for a vote. Or a breakup. I legally can’t say.”', o: [
    ['Say yes and pray', 'You did it. Your wrists are gone. They want you every Thursday now.', { c: 1.1, later: [7, 1, 'The Hill office called back. Same order, every Thursday, for a month. You’re basically a government contractor.', { c: .8, b: [1.12, 10, 'Capitol Hill standing order'] }] }, 0, [.35, 'Nineteen pizzas. You made nineteen. Somebody in Congress is hungry and knows your name.', { c: .3, r: -4 }]],
    ['Rush fee. Double price', 'They paid it. It’s not their money. It’s OUR money.', { c: 1.3, r: -1 }],
    ['No', 'A calm evening. A broke one, but calm.', {}]] },
  { t: 'pizza', h: 'A coupon from 2009', x: '{n} has a coupon. It’s from 2009. It’s for a DIFFERENT restaurant. {n} is not moving.', o: [
    ['Honor it', '{n} runs the group chat for the entire church. They came after service. ALL of them.', { c: -.05, b: [1.18, 5, 'The church group chat'], a: 4 }],
    ['Absolutely not', 'Two paragraphs on Yowl. The word “appalled” appears three times.', { r: -4 }],
    ['Trade it for a photo', 'It’s framed on the wall. People ask about it. It’s a whole thing now.', { r: 2, a: 2 }]] },
  { t: 'pizza', h: 'The health inspector is a customer', x: 'You just realized the woman on her third slice is Inspector Gloria. She hasn’t said anything. She’s looking at your ceiling.', o: [
    ['Act normal', 'She tipped 20% and left. You aged nine years.', { r: 2 }, 0, [.35, 'The ceiling tile. It was the CEILING TILE.', { c: -.8, r: -3 }]],
    ['Clean everything, right now, loudly', 'She laughed. You passed. The place has honestly never looked better.', { r: 4, m: -3 }],
    ['Comp her meal', 'That’s called a bribe and she explained that to you in detail.', { c: -1, r: -4 }, 1]] },
  { t: 'pizza', h: 'Somebody wants the recipe', x: 'A man in a very nice suit offers cash for your sauce recipe. $2,000. He won’t say who he works for. His pen says Big Slice.', o: [
    ['Sell it', 'Cash in hand. Now your competition tastes like you.', { c: 1.4, rv: .25 }, 1],
    ['Sell him a FAKE one', 'It was ketchup, cinnamon and spite. They launched it. They LAUNCHED it.', { c: 1.4, rv: -.3, a: 3 }, 1, [.3, 'He tasted it in front of you. He wants his money back, and he told everybody.', { r: -5 }]],
    ['Show him the door', 'Your regulars saw it happen. Standing ovation.', { r: 5 }]] },
  { t: 'pizza', h: 'The oven is smoking', x: 'There’s smoke. It’s not the good kind. It’s 6 o’clock and there’s a line.', o: [
    ['Shut it down and fix it', 'You lost the dinner crowd. You kept the building.', { c: -.6 }],
    ['Open a window', 'It cleared up. That was luck, not leadership.', { r: 0 }, 0, [.5, 'Fire department. Full lights. Somebody’s birthday got evacuated.', { c: -1.3, r: -5, b: [.8, 5, 'Everybody saw the fire truck'] }]]] },
  { t: 'pizza', h: 'Little cousin, big order', x: '{n} wants to pay in game coins. {n} is nine. The mom is on a call and nodded, but not at you.', o: [
    ['Make the pizza', 'The mom was mortified and overpaid. She’s also PTA president. You’re the school pizza now.', { c: .3, b: [1.15, 7, 'School pizza nights'] }],
    ['Wait for the mom', 'Forty-five minutes. She never got off the call. Never.', { r: -1 }]] },
  /* ---- boutique ---- */
  { t: 'boutique', h: 'It does not look good', x: '{n} steps out of the fitting room. It does NOT look good. {n} is glowing. {n} is asking you directly.', o: [
    ['Tell the truth and find a better one', 'You put {n} in the green one and the whole store gasped. Bought two. Cried a little.', { c: .5, r: 4 }, 0, [.25, '“Wow. Okay.” And then the door closed.', { r: -2 }]],
    ['“Stunning.”', 'Sold! It came back Thursday with a photo and a note.', { c: .3, later: [3, .7, 'The dress came back. There was a note. The note was fair.', { c: -.35, r: -3 }] }]] },
  { t: 'boutique', h: 'One gown. Two women.', x: 'Two women have the last sequin gown by one strap each. Nobody has blinked in four minutes.', o: [
    ['Auction it', 'It went for DOUBLE. The loser bought shoes out of rage. Best day of the month.', { c: 1.1 }, 0, [.3, 'It ripped. Down the middle. Like a cartoon.', { c: -.8, r: -2 }]],
    ['Order a second one overnight', 'You paid for shipping and got two customers for life.', { c: .5, r: 4 }]] },
  { t: 'boutique', h: 'She wore it. She WORE it.', x: '{n} is returning a dress. There’s a wine stain, and a wedding program in the pocket. “Never worn.”', o: [
    ['Refund it', 'You ate it. She told every bridesmaid she knows that you’re “so easy.” They heard “cheap.” They came anyway.', { c: -.4, b: [1.12, 6, 'Bridesmaids talking'] }],
    ['Read the wedding program out loud', 'She left. With the dress. The line behind her APPLAUDED.', { r: 2, m: 6 }, 0, [.35, 'She’s a lawyer. It’s a letter now.', { c: -.9 }]]] },
  { t: 'boutique', h: 'A stylist with a senator', x: '{n} dresses senators’ wives and wants to “borrow” six looks for a gala. Borrow. No deposit.', o: [
    ['Lend them', 'Front page. YOUR dress. The senator was being indicted, but the dress was perfect.', { a: 10, b: [1.3, 8, 'Front page dress'] }, 0, [.35, 'You will never see those six looks again. One of them is online. For more than you charged.', { c: -1.4 }]],
    ['Rent them, card on file', 'Six rentals, one torn hem, and you already charged for it.', { c: .8 }]] },
  { t: 'boutique', h: 'Fake or real?', x: 'A man out back has forty designer bags at $20 each. “They’re real.” The logo has an extra letter.', o: [
    ['Buy them all', 'They sold out by Saturday. Nobody counted the letters. Yet.', { c: 1.2, later: [8, .55, 'Somebody counted the letters. Then she posted a side-by-side. Then the brand’s lawyer called.', { c: -2.4, r: -8 }] }, 1],
    ['Walk away', 'You slept great. That’s worth something. Not $1,200, but something.', { r: 1 }],
    ['Report him', 'He had been selling to your rival all month. Oops.', { rv: -.25 }]] },
  { t: 'boutique', h: 'Five boyfriends, one couch', x: 'Five boyfriends have been on the couch since noon. One is snoring. One has his shoes off. SHOES OFF.', o: [
    ['Sell them something', 'Pure panic. They bought whatever you pointed at.', { c: .7 }],
    ['Turn it into a lounge', 'You put out snacks. Women are leaving their men here like daycare and shopping for hours.', { c: -.2, b: [1.15, 7, 'The boyfriend lounge'] }]] },
  /* ---- anywhere ---- */
  { h: 'Your ex just walked in', x: 'With somebody. Somebody TALL. They’re looking right at you.', o: [
    ['Look unbothered', 'You were flawless. Guilt is a very generous tipper.', { c: .35, r: 1 }],
    ['Charge them double', 'They noticed. They paid it. Closure.', { c: .5 }, 1, [.4, 'The tall one is a food blogger. Why would the tall one be a food blogger??', { r: -5 }]],
    ['Need to spin the block one more time for good measure', 'You talked for two hours. It was nice. It was a mistake. It was NICE.', { c: .15, m: -3, later: [4, .6, 'You spun the block. Now they’re at the counter asking for the “family discount.” There is no family.', { c: -.3, r: -1 }] }],
    ['Hide in the back', 'You reorganized the entire supply closet and found $180 behind a shelf.', { c: .1 }]] },
  { h: 'Tara wants to film here', x: 'TARAble: “It’s a story time. It’s about Benj. I just need good lighting and somewhere to cry.”', o: [
    ['Let her film', 'Two million views and your sign is in every single shot.', { a: 10, b: [1.25, 6, 'TARAble’s video'] }, 0, [.25, 'She cried so hard people thought someone DIED here. In your business. On camera.', { a: 6, r: -4 }]],
    ['$300 location fee', 'She paid it with Benj’s card. It cleared. Nobody knows how.', { c: .35, a: 2 }],
    ['Not today', 'She filmed outside. “They wouldn’t even let me IN.” Cute.', { r: -3 }]] },
  { h: 'Benj has an opportunity', x: 'Bands with Benj wants to put a Kitty Coin machine in your lobby. “It’s passive income. For me. But also vibes. For you.”', o: [
    ['Rent him the corner', 'He paid the first month in cash. It smelled like a car.', { c: .7, later: [12, .6, 'People came looking for Benj. Angry people. With printouts.', { r: -4, b: [.88, 4, 'Kitty Coin protest outside'] }] }],
    ['Buy some Kitty Coin', 'It’s up 400%!!! You SOLD. I’m so proud of you I could cry.', { c: 1.2 }, 0, [.7, 'It’s up 400%! It’s down 100%. That was the same afternoon.', { c: -.8 }]],
    ['No', 'The healthiest decision you’ve made since the breakup.', { r: 1 }]] },
  { h: 'One star. For parking.', x: '{n} left one star because “parking was in front of a different store.” That’s it. That’s the review.', o: [
    ['Clap back', '“Sorry the street confused you.” 40,000 likes. People drove here just to park.', { a: 8, b: [1.15, 4, 'The parking review'] }, 0, [.35, '{n} has a blog. {n} has a PODCAST. {n} has so much free time.', { r: -5 }]],
    ['Offer a free visit', 'Changed to four stars and called you “professional.” Boring. Effective.', { c: -.1, r: 3 }],
    ['Leave it up', 'It’s the first thing people see now. Every time.', { r: -3 }]] },
  { h: 'The card got declined', x: '{n}’s card declined. So did the backup. So did the backup’s backup. There’s a line.', o: [
    ['Let it go this time', 'Came back Friday, paid it all, and brought the whole office.', { b: [1.1, 5, 'Good karma'], r: 2, c: -.1 }, 0, [.35, 'Never seen again. Has a new car, though.', { c: -.25 }]],
    ['Card or it stays here', 'They found another card REAL quick. Funny how that works.', { c: .1, r: -2 }]] },
  { h: 'A celebrity. Maybe.', x: 'Giant sunglasses. Wants a private corner. Nobody can figure out who it is and everybody is whispering.', o: [
    ['Red carpet. Everything free', 'It was a weatherman. LOCAL. But he said your name at 6 and at 11.', { c: -.3, a: 9, b: [1.18, 5, 'The weatherman shoutout'] }, 0, [.3, 'It was just a man. In sunglasses. He ate for free and left.', { c: -.5 }]],
    ['Treat them like anybody else', '“Finally. Somebody normal.” $400 tip. FOUR HUNDRED.', { c: .6 }]] },
  { h: 'The block is losing power', x: 'The lights are flickering and the electric company says “sometime between now and Thursday.”', o: [
    ['Rent a generator', 'You were the ONLY lights on for three blocks. Everybody came to you.', { c: -.5, b: [1.35, 2, 'Only place with power'] }],
    ['Light some candles', 'People thought it was a concept. Someone got engaged.', { r: 4 }, 0, [.45, 'Dark. Hot. Refunds. All of the refunds.', { c: -.7, r: -2 }]]] } ];
DRAMA.push(
  { t: 'ecom', h: 'Where is my order', x: '{n} has sent eleven messages since breakfast. The order was placed at breakfast.', o: [
    ['Answer every one', '{n} apologized, ordered again and told their group chat you’re a real person.', { r: 3, b: [1.1, 4, 'The group chat'] }], ['Mute it', '{n} made a video. You’re in it. Your logo is, anyway.', { r: -4, a: 5 }]] },
  { t: 'ecom', h: 'Somebody big wants one free', x: 'An influencer with 600K followers wants free stuff “for exposure.” She spelled your name wrong.', o: [
    ['Send it', 'She opened it on camera and SCREAMED. The good kind.', { c: -.1, a: 12, b: [1.4, 5, 'The unboxing video'] }, 0, [.45, 'She opened it, said “cute,” and moved on to a blender.', { c: -.1, a: 2 }]], ['“Exposure doesn’t ship”', 'She posted the message. People took YOUR side.', { a: 5, r: 2 }]] },
  { t: 'ecom', h: 'Wrong label, wrong state', x: 'Forty orders went to Nebraska. None of them are for Nebraska.', o: [
    ['Resend them all today', 'Expensive. But nobody yelled, and one lady in Nebraska wants to keep hers. She paid.', { c: -.5, r: 3 }], ['Tell them it’s “delayed”', 'It’s not delayed. It’s in Nebraska.', { r: -5, later: [5, .6, 'Forty people figured out about Nebraska.', { c: -.6, r: -3 }] }]] },
  { t: 'ecom', h: 'A copycat', x: 'Somebody’s selling your exact thing for four dollars less. With YOUR photos. Your hand is in the photo.', o: [
    ['Report them', 'They’re gone by dinner. Your hand is free.', { r: 1, rv: -.1 }, 0, [.35, 'The site said it “isn’t clear whose hand it is.”', { b: [.9, 6, 'Copycat listing'] }]], ['Drop your price to match', 'You sold more and kept less. Your hand is famous.', { c: .25, b: [1.12, 5, 'Price drop'], r: -1 }]] });
const STAFF = [
  { on: 1, h: '{e} got another offer', x: '{boss} offered {e} more money. {e} is telling you before saying yes, which, honestly? Respect.', o: [
    ['Match it. $2 more an hour', '{e} stays, and now works like somebody who got chosen.', { w: 2, em: 22 }],
    ['“Good luck over there”', '{e} read their reviews and stayed. This time.', { em: -8 }, 0, [.55, '{e} is gone. {e} took the good pen.', { quit: 1, rv: .1 }]]] },
  { on: 1, h: '{e} is 40 minutes late', x: '{e} says a goose blocked the car. A GOOSE. For forty minutes.', o: [
    ['Believe it', 'There was a photo. There was really a goose. {e} trusts you now.', { em: 14 }],
    ['Dock the pay', 'Fair. But the goose was real, and now the whole crew is on the goose’s side.', { c: .1, em: -16, m: -6 }]] },
  { h: '{e} wants Saturday off', x: '{e}: “It’s my cousin’s baby’s gender reveal’s rehearsal.” So it’s a rehearsal. For a party. About a baby.', o: [
    ['Take it', 'You worked the shift. You remembered why you hire people. {e} owes you one.', { em: 20, c: -.25 }],
    ['It’s SATURDAY', '{e} came in. {e} sighed for nine hours. Customers noticed.', { em: -18, r: -2 }, 0, [.25, '{e} quit. By text. With a balloon emoji.', { quit: 1 }]]] },
  { on: 1, h: 'The group chat leaked', x: 'You saw the crew’s group chat. There’s a poll about you. Your nickname is “Spreadsheet.”', o: [
    ['Put it on a T-shirt', 'They lost it. You can’t buy that kind of loyalty. It was $90, but still.', { m: 14, c: -.1 }],
    ['Bring it up in a meeting', 'The new group chat doesn’t have you in it. At all.', { m: -12, r: 1 }]] },
  { h: '{e} has an idea', x: '{e} wants to run a theme night. {e} has a POSTER. The poster has glitter.', o: [
    ['Let {e} run it', 'Nobody understood the theme. Everybody came. {e} might be management.', { c: .5, b: [1.15, 3, 'Theme night'], em: 16, sk: 1 }, 0, [.3, 'Three people came. One was {e}’s mom.', { c: -.35, em: -4 }]],
    ['Maybe next quarter', '{e} knows exactly what that means.', { em: -12 }]] },
  { h: 'A crush on the clock', x: '{e} is in love with a customer and has given away FOUR free things since noon.', o: [
    ['Play matchmaker', 'They’re going out Friday. {e} is glowing and moving at double speed.', { em: 22, r: 2, c: -.1 }],
    ['“This isn’t a dating app”', '{e} stopped. {e} also stopped smiling. At everyone.', { em: -14, r: -2, c: .1 }]] },
  { h: 'The tip jar is short', x: 'Sixty dollars short. The crew is doing that thing where nobody makes eye contact.', o: [
    ['Cover it yourself', 'Problem gone. Question still there.', { c: -.12, m: 8, later: [6, .4, 'The tip jar is short again. You covered it once, so somebody figured you’d cover it twice.', { c: -.3, m: -8 }] }],
    ['Check the camera', 'It was under the register. It was ALWAYS under the register. Everybody apologized to everybody.', { m: 6 }, 0, [.35, 'You found out. You wish you hadn’t. {e} is off the schedule.', { quit: 1, m: -6 }]]] },
  { on: 1, h: '{e} wants to be trained', x: '{e} found a weekend course. It’s $500. {e} is asking you to invest in {e}, which is a very good sentence.', o: [
    ['Pay for it', '{e} came back faster than everybody. Including you.', { c: -.5, sk: 1, em: 15 }],
    ['“The internet is free”', 'It is. {e} watched one video and then a different video about quitting.', { em: -12 }]] },
  { on: 1, h: '{e} is crying by the mop', x: 'It’s about a show. But it is NOT about the show.', o: [
    ['Sit down and listen', 'An hour. On the floor. You both needed it.', { em: 24, c: -.1 }],
    ['Hand over a tissue and a task', 'Efficient! Cold! {e} did the task!', { em: -8, c: .08 }]] },
  { h: '{e} went viral at work', x: '{e}’s video is at a million views. You’re in the background eating over the sink.', o: [
    ['Lean into it', '“Sink boss” is a costume now. People are asking for the sink.', { a: 9, b: [1.2, 5, 'Sink boss'], em: 10 }],
    ['Make {e} take it down', 'It’s down. Everybody already saw it. Now they’ve seen it AND you’re mean.', { em: -14, r: -3 }]] } ];
// tap within a few seconds: x label, y you got it, fx, no you missed it, nf
const TAPS = [
  { x: 'Spill by the door!', y: 'Mopped. Nobody slipped, nobody sued.', fx: { r: 1.5 }, no: 'Somebody slid six feet. They know a lawyer.', nf: { c: -.2, r: -1.5 } },
  { x: 'VIP at the counter!', y: 'You remembered their name AND the dog’s name.', fx: { c: .25, r: 1 }, no: 'The VIP waited, sighed, and went to your competition.', nf: { rv: .05 } },
  { x: 'Photo op out front!', y: 'Your sign is all over Instaglam.', fx: { a: 4 }, no: 'They took the photo in front of the bank. The BANK.', nf: {} },
  { x: 'The line is out the door!', y: 'You jumped on the register and cleared it.', fx: { c: .3 }, no: 'You watched money walk away. In a line.', nf: { r: -1.5 } },
  { x: 'Somebody dropped a wallet!', y: 'You ran it down the block. They came back with the whole family.', fx: { c: .15, r: 1.5 }, no: 'Somebody else returned it and got the credit.', nf: {} },
  { x: 'The music just stopped!', y: 'You hit play. YOUR playlist. The whole mood changed.', fx: { r: 1.5 }, no: 'Six minutes of silence. You could hear a divorce.', nf: { r: -1 } },
  { x: 'Lost kid by the window!', y: 'Found the mom. She bought everything within reach out of guilt.', fx: { c: .2, r: 1 }, no: 'The mom found the kid first. And the look she gave you.', nf: { r: -1 } },
  { x: 'Free sample moment!', y: 'You handed out six. Four of them bought. That’s MATH.', fx: { c: .2, a: 1.5 }, no: 'They walked by. Hungry. For anything.', nf: {} },
  { t: 'bar', x: 'Two guys squaring up!', y: 'You handed them both a water. They’re best friends now.', fx: { r: 2 }, no: 'One stool didn’t make it.', nf: { c: -.25 } },
  { t: 'bar', x: 'Someone’s buying a ROUND!', y: 'You poured before they could check their account.', fx: { c: .5 }, no: 'They checked their account.', nf: {} },
  { t: 'pizza', x: 'Something’s burning!', y: 'Saved it. Slightly crispy. We call that artisanal.', fx: { r: 1.5 }, no: 'Smoke alarm. Evacuation. Somebody’s birthday.', nf: { c: -.3, r: -1 } },
  { t: 'pizza', x: 'The kids’ soccer team just won!', y: 'Twenty-two tiny customers. Zero indoor voices. GREAT money.', fx: { c: .45 }, no: 'They went next door. You can hear them from here.', nf: { rv: .05 } },
  { t: 'boutique', x: 'Zipper emergency, room two!', y: 'You freed her. She bought it in two colors.', fx: { c: .3, r: 1 }, no: 'She’s out. The dress isn’t okay.', nf: { c: -.2 } },
  { t: 'boutique', x: 'She’s staring at the window!', y: 'You waved her in. She left dressed like the mannequin.', fx: { c: .4 }, no: 'She kept walking. The mannequin is hurt.', nf: {} } ];
// texts and posts: w who, k 'post' if public, o replies
TAPS.push(
  { t: 'ecom', x: 'The label printer jammed!', y: 'You hit it. It worked. Technology.', fx: { c: .15, r: 1 }, no: 'It printed forty of the same label.', nf: { c: -.15 } },
  { t: 'ecom', x: 'Somebody’s about to abandon their cart!', y: 'You sent a coupon in four seconds. They bought two.', fx: { c: .3 }, no: 'They closed the tab. They’ll think about you at 2 AM.', nf: {} },
  { t: 'ecom', x: 'The pickup driver is leaving!', y: 'You ran out in socks. He waited. He respects you now.', fx: { c: .2, r: 1 }, no: 'He waved. He drove off waving.', nf: { r: -1 } });
const PEOPLE = { benj: ['Bands with Benj', 'BB', '#6d3bd6'], tara: ['TARAble', 'TT', '#d9483b'], erica: ['Erica Martini', 'EM', '#8b2f6b'], giselle: ['Giselle Couture', 'GC', '#c2577a'], edda: ['Edda Vogue', 'EV', '#a3354f'], mom: ['Mom', 'M', '#2f855a'], ex: ['Your ex (do not answer)', 'X', '#4b5563'], tm: ['Tax Papí Chris', 'TP', '#ff7ab0'], sal: ['Sal the landlord', 'SB', '#6b7d4a'], dc: ['DC Tea Daily', 'DT', '#0f766e'] };
const PHONE = [
  { on: 1, w: 'benj', x: 'yo can I hold 500 till Tuesday. Kitty Coin is ABOUT to pop', o: [['No', '“wow ok. remember this when I’m on a yacht.” He’s in his mom’s car.', {}], ['chyy I’m down to my last dabloons but I’ll spare for you', 'It’s Tuesday. He bought a hat.', { c: -.35 }, 0, [.2, 'HE PAID IT BACK?? WITH INTEREST??', { c: .7 }]]] },
  { w: 'benj', k: 'post', x: 'Woke up at 4AM. Cold shower. Now I’m at {shop} manifesting. No I did not order anything', o: [['“Order something or leave”', 'He ordered. People came to see if it was real.', { a: 4, b: [1.08, 3, 'Benj sighting'] }], ['Repost it', 'You reposted BENJ. People have questions about you now.', { a: 5, r: -2 }]] },
  { on: 1, w: 'tara', x: 'Benj is telling people he INVESTED in {shop}. Do you want me to handle it. I have nothing going on today', o: [['Handle it', 'Nine parts. You’re the hero in seven of them.', { a: 8, b: [1.15, 5, 'TARAble’s nine-part series'] }], ['Let him have this', 'Somebody asked for the “Benj discount.” You charged them extra.', { c: .15 }]] },
  { w: 'tara', k: 'post', x: 'Story time: I went to {shop} to cry and accidentally had the best night of my life', o: [['Repost it', 'Now people come here to cry. They tip REALLY well.', { c: .3, r: 1, a: 3 }], ['“Come cry anytime”', 'She framed it. She actually framed it.', { r: 3 }]] },
  { w: 'erica', x: 'I’m outside. I have tequila. I had a DAY. Open the door', o: [['Open the door', 'You closed at 2. You two closed at 5. She told everybody at brunch where she was.', { c: -.12, b: [1.15, 4, 'Erica told brunch'], a: 3 }], ['“I’m working”', '“So am I. This is networking.” She came in anyway and ran up a tab. A PAID tab.', { c: .3 }]] },
  { w: 'erica', k: 'post', x: 'Somebody out here is copying my drink menu. I’m not mad. I’m TAKING NOTES', o: [['“Wasn’t me”', 'She believes you. She’s going after Tanner now. God help Tanner.', { rv: -.12, r: 1 }], ['“And what about it”', 'Oh, you wanted smoke. The comments are packed and so are you. For now.', { a: 8, b: [1.15, 3, 'Beef with Erica'], later: [4, .8, 'Erica said she was taking notes. She threw a free drink night on YOUR busiest night. She does not play about her money.', { c: -.6, b: [.8, 4, 'Erica’s free drink night'] }] }]] },
  { w: 'giselle', x: 'Your front window made me feel something. It was pity. Call me 💅', o: [['“Pity doesn’t pay rent, Giselle”', 'She bought something out of spite. Full price.', { c: .3 }], ['Actually ask for help', 'One tip. It hurt her to say it. It was RIGHT.', { r: 5 }]] },
  { w: 'giselle', k: 'post', x: 'Stopped by {shop}. The founder was in last season. Brave of {them}.', o: [['“Last season paid my rent”', 'Screenshotted by thousands. You’re a quote now.', { a: 7, r: 1 }], ['Post her 2014 prom photo', 'She took hers down. Then she called your landlord.', { a: 5, later: [5, .5, 'Your landlord got an “anonymous” call about your trash cans. It was a very well-dressed anonymous call.', { c: -.4 }] }]] },
  { on: 1, w: 'edda', x: 'Back from Paris. I have a trunk of samples and no patience. Do you want first pick or should I call Giselle', o: [['First pick, please', 'She dressed you and your front window. People stopped walking to LOOK.', { c: -.3, b: [1.2, 6, 'Edda’s Paris window'], a: 3 }, 0, [.25, 'It’s avant-garde. It’s a hat made of forks. Nobody understands the window.', { c: -.3, r: -2 }]], ['“Call Giselle”', 'She called Giselle. Giselle posted about it. Eleven times.', { rv: .08 }]] },
  { w: 'edda', k: 'post', x: 'In Paris nobody rushes. In this city I walked into {shop} and was greeted in four seconds. Très efficient', o: [['Repost it in French', 'You spelled it wrong. She found it charming. So did 9,000 people.', { a: 6, r: 2 }], ['“Come back, bring the Paris people”', 'She did. They wore black and bought everything.', { c: .4 }]] },
  { on: 1, w: 'mom', x: 'Are you eating? Also your aunt wants to know if you’re “still doing the store.”', o: [['“Tell her I’m the CEO”', 'Mom told the entire salon. Eleven new customers, one haircut.', { b: [1.12, 5, 'Mom’s salon'], a: 3 }], ['“Yes I’m eating”', 'She knows. Soup is on the way.', { r: 1 }]] },
  { w: 'mom', x: 'I left you 5 stars under a fake name. It says Not {me}’s Mom', o: [['“MOM.”', 'It’s your most helpful review. I hate it here.', { r: 3 }], ['“Do two more”', 'She did nine.', { r: 6, later: [5, .4, 'Yowl flagged nine reviews. They were all written in the same salon.', { r: -8 }] }, 1]] },
  { w: 'ex', x: 'saw your place. proud of you. u up?', o: [['Delete', 'Your skin cleared up immediately.', { r: 1 }], ['“We open tomorrow. Bring money.”', 'They came. They brought money. Growth!', { c: .25 }]] },
  { on: 1, w: 'ex', x: 'so are you like rich now', o: [['“Richer than when I was feeding you”', 'Put the phone down. Stood up straighter. Sold more, somehow.', { b: [1.08, 3, 'Main character energy'] }], ['No reply', 'Peace is free.', {}]] },
  { w: 'sal', t: 'pizza', x: 'Upstairs says your place smells “too good” and it’s “a problem.”', o: [['Send food up', 'Loudest fan you have now. They yell it off the balcony.', { c: -.08, b: [1.08, 6, 'The upstairs hype man'] }], ['“Sounds like a them problem”', 'Sal agrees. Sal is also raising the trash fee.', { c: -.25 }]] },
  { w: 'sal', t: 'bar', x: 'Neighbors say the bass is shaking their fish tank.', o: [['Turn it down', 'The fish are fine. The dance floor is not.', { r: -1.5 }], ['Invite the neighbors', 'They were the loudest ones there.', { c: .3, r: 1 }, 0, [.3, 'They came with a decibel meter. Who OWNS a decibel meter?', { c: -.6 }]]] },
  { w: 'sal', t: 'boutique', x: 'A lady called me crying that you sold out of her size. She has my number. WHY does she have my number', o: [['Stock more sizes', 'Turns out every body is a customer. Sales went UP. Shocking to no one.', { c: -.3, b: [1.18, 10, 'Every size in stock'] }], ['Apologize to Sal', 'Sal just wants to watch his shows. She’s still out there.', { r: -2 }]] },
  { w: 'dc', k: 'post', x: 'Overheard on the Metro: “I’d leave my husband for {shop}.”', o: [['Print it on the window', 'Two husbands came in to read it. One wife followed.', { a: 6, c: .15 }], ['“We accept husbands too”', 'The replies wrote themselves.', { a: 5, r: 1 }]] },
  { w: 'dc', k: 'post', x: 'RANKED: the 10 most chaotic new founders in the DMV. {me} is number four. {They} should be higher', o: [['Demand a recount', 'You’re three. You’re also trending.', { a: 7, b: [1.1, 3, 'Trending in the DMV'] }], ['Accept it with grace', 'An actual investor liked your comment. Interesting.', { r: 3 }]] },
  { w: 'tm', x: 'I drove by. Lights on, line moving. I almost cried. Then I remembered quarterly taxes.', o: [['“I’m on it”', 'He believes you. Don’t make him look stupid.', { r: .5 }], ['“What’s a quarterly”', 'He had to pull over.', { a: 1 }]] },
  { on: 1, w: 'tm', x: 'Reminder: a sale isn’t money until it’s in the bank and nobody can take it back.', o: [['Write that down', 'On a napkin. Frame the napkin.', { r: .5 }], ['“Put it on a mug”', 'He’s designing the mug. You get 10%.', { c: .1 }]] },
  { on: 1, w: 'benj', k: 'post', x: 'Turned $40 into $4,000 with Kitty Coin. Turned $4,000 into $11. The point is MINDSET', o: [['🙄', 'That one emoji got more likes than his post.', { a: 5 }], ['“What’s the $11 doing now”', 'It’s $6. He’s asking for a table for one.', { c: .1, r: 1 }]] },
  { w: 'tara', x: 'I just bought a $900 purse for my dog. She doesn’t even like it', o: [['chy you can come spend some money here!', 'She came. The dog came. The dog has better taste than all of us.', { c: .45 }], ['“Return it”', 'She named the purse. It’s too late.', { r: .5 }]] } ];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? v[k] : m);
// Edda only shops for clothes and Erica only goes out for drinks
const guests = (type, skip) => NAMES.filter(n => !(skip || []).includes(n) && !(n === 'Edda' && type !== 'boutique') && !(n === 'Erica' && type !== 'bar'));
// The dine and dash: c is the bill, as a share of a normal weekday
const DASH = {
  ecom: { h: 'Your porch camera just went off.', x: 'He took {c} of orders right off the loading dock. With the camera looking right at him. He WAVED.' },
  bar: { h: 'They looked at the bill. Then at the door.', x: 'A man in a suit ordered for the whole bar, looked at the {c} tab, and RAN. Holding two of your cocktails. The GLASSES, too.' },
  pizza: { h: 'They looked at the bill. Then at the door.', x: 'He ate like it was his last day on earth, looked at the {c} bill, and RAN. He took a whole pizza for the road.' },
  boutique: { h: 'They looked at the bill. Then at the door.', x: 'She tried on everything, heard {c}, and RAN. In heels. With SIX bags. In your leopard coat.' }
};
root.MOMENTS = { guests, DASH, NAMES, DRAMA, STAFF, TAPS, PHONE, PEOPLE, fill };
})(typeof window !== 'undefined' ? window : globalThis);
