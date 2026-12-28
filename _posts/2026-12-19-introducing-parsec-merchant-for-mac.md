---
layout: post
title: "Introducing Parsec Merchant for Mac, my homage to Space Trader"
share-title: "Parsec Merchant, a Free Space Trading Game for Mac"
short-title: "Introducing Parsec Merchant"
subtitle: "From my Palm V to the Mac, still saving up for a moon"
blurb: "I made a free Mac game in honour of Space Trader. Come and try a trade that looks like a terrible idea."
description: "Play Parsec Merchant, my free space trading game for Apple silicon Macs. Try a first trade, take on pirates and save up for a moon of your own."
section: games
world: periwinkle
cover-img: /assets/img/parsec-merchant/share.jpg
share-img: /assets/img/parsec-merchant/share.jpg
poster: /assets/img/posters/parsec-merchant.webp
thumb: /assets/img/posters/parsec-merchant-thumb.webp
framed: true
poster-pos: "46% 50%"
cta: read and download
tags: [Space Trader, Parsec Merchant, macOS, Palm OS, Game Development, Swift]
---

I used to play Pieter Spronck’s *Space Trader* constantly on my Palm V. It sounds easy enough to put down. Buy something cheap, fly to the next system, sell it and you’re done. The trouble is, while you’re selling your cargo you can see what’s cheap there. You might as well make the return trip.

**Parsec Merchant** is my homage to *Space Trader*. It’s a free, single-player space trading game I made for the Mac. Your first ship is a Gnat with a single pulse laser and 15 empty cargo bays. You have 1,000 credits. Your retirement plan is to buy yourself a moon. It costs **500,000 credits**.

<p class="text-center">
  <a class="btn btn-primary" href="#download-and-install">Get Parsec Merchant for Mac</a>
  <a class="btn btn-outline-primary" href="#try-this-trade">Try my first trade</a>
</p>

<figure>
  <a href="{{ '/assets/img/parsec-merchant/port.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/port.webp' | relative_url }}" width="1680" height="1040" alt="A freighter docked at Kaylon under the gantry cranes, with the Port menu along the bottom." decoding="async"></a>
  <figcaption>Docked at Kaylon. Click any screenshot to see it at full size.</figcaption>
</figure>

## Try this trade

Would you pay 210 credits for something you expect to sell for 193?

<figure>
  <a href="{{ '/assets/img/parsec-merchant/bridge.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/bridge.webp' | relative_url }}" width="1680" height="1003" alt="The Bridge shows Games priced at 210 credits on Castor and an estimated resale price of 193 on Esmee, nine parsecs away." loading="lazy" decoding="async"></a>
  <figcaption>Look at the <strong>Games</strong> row. The little red arrow says I stand to lose 17 credits on each one.</figcaption>
</figure>

The Palm game had separate screens for [buying, selling and checking the short-range chart](https://spronck.net/spacetrader/STScreenshots.html). On the Mac I can do the whole trip from the **Bridge**. Click a system inside the blue circle and the **Target** column changes. You can see what each of the ten goods might fetch before you spend a single credit.

If you’d like to try the exact trip in the screenshot, here’s how to get the same galaxy.

1. Choose **New Game**, keep **Normal** difficulty and **Modern** rules, then click **Balanced** on the Skills screen.
2. Under **Galaxy & Extras**, enter `M2-B-S` in **Galaxy code**. Continue to the summary and click **Start**.
3. At Castor, enter **4** in the **Games** row and click **Buy**. Pick **Esmee** on the short-range chart and click **Warp** (⌘J).
4. When you dock, check the price, then **Sell All Cargo** and **Fill Tank**.

It turns out the people of Esmee are bored.

That 193 was an estimate. On this trip, **Boredom** pushes the price up to **293**. The four units cost 840 credits and sell for 1,172. Even after spending 18 on fuel, you’re sitting on **1,314 credits** and a full tank.

<figure>
  <a href="{{ '/assets/img/parsec-merchant/galactic-chart.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/galactic-chart.webp' | relative_url }}" width="1680" height="1003" alt="The Galactic Chart shows a nine-parsec route from Castor to Esmee, with a fuel estimate of 18 credits." loading="lazy" decoding="async"></a>
  <figcaption>Castor to Esmee takes one jump and nine units of fuel. On a longer trip you can compare <strong>Fewest Jumps</strong>, <strong>Cheapest</strong> and <strong>Lowest Risk</strong>.</figcaption>
</figure>

Now have a look at what’s cheap on Esmee. See my problem?

## Would you take water to Kira?

Here’s a different trip. Kira is in the middle of a drought and will pay 61 credits for a unit of water. There’s just one small problem with getting there.

<div class="cb-pair">
  <figure>
    <a href="{{ '/assets/img/parsec-merchant/cockpit.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/cockpit.webp' | relative_url }}" width="1680" height="1040" alt="A bright pink pirate Bumblebee fills the cockpit window 15 clicks from Kira." loading="lazy" decoding="async"></a>
    <figcaption>From the cockpit, I’m wondering if I can get away.</figcaption>
  </figure>
  <figure>
    <a href="{{ '/assets/img/parsec-merchant/exterior.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/exterior.webp' | relative_url }}" width="1680" height="1040" alt="The small Gnat on the left faces a larger pirate ship in the exterior view." loading="lazy" decoding="async"></a>
    <figcaption>From outside, I’m wondering why I stopped to ask.</figcaption>
  </figure>
</div>

That’s a pirate in a Bumblebee. Press **⌥⌘V** to switch between cockpit and exterior views. Combat is turn-based, so you can take a moment to decide whether to attack, flee or surrender. The Gnat has no shields, so I’d take [Pieter’s advice for new traders](https://spronck.net/spacetrader/STStrategies.html) and run while you’re still getting the hang of things.

This is how the fight turned out in the demo run.

<div class="cb-pair">
  <figure>
    <a href="{{ '/assets/img/parsec-merchant/arrival.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/arrival.webp' | relative_url }}" width="1680" height="1003" alt="The arrival report at Kira lists a 200-credit bounty, with the Gnat’s hull at 70 percent." loading="lazy" decoding="async"></a>
    <figcaption>The bounty pays 200 credits. Repairs will eat up 30 of those.</figcaption>
  </figure>
  <figure>
    <a href="{{ '/assets/img/parsec-merchant/newspaper.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/newspaper.webp' | relative_url }}" width="1680" height="1003" alt="The Grassroot reports no rain in sight at Kira. The market behind it shows a sell price of 61 credits for water." loading="lazy" decoding="async"></a>
    <figcaption>Three credits for the local paper and the weather forecast is still bad.</figcaption>
  </figure>
</div>

Now look at the cargo bays. **0/15**. All that trouble getting to a system desperate for water, and the hold is empty.

That’s where the [original trading tips](https://spronck.net/spacetrader/SpaceTrader.html) still come in handy. Read the paper, check the neighbours and see if you can get back before the drought ends. On the Mac, **⌘8** opens the Galactic Chart. Try planning a route with **Lowest Risk** this time.

## What I’d spend the money on

<div class="cb-pair">
  <figure>
    <a href="{{ '/assets/img/parsec-merchant/gnat.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/gnat.webp' | relative_url }}" width="1680" height="1003" alt="A close view of the Gnat’s swept wings and engine in the rotating ship inspector at Kaylon." loading="lazy" decoding="async"></a>
    <figcaption>Choose <strong>Your ship</strong> at Port to turn the Gnat around in 3D.</figcaption>
  </figure>
  <figure>
    <a href="{{ '/assets/img/parsec-merchant/cargo.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/cargo.webp' | relative_url }}" width="1680" height="1040" alt="The cargo inspector shows a piece of ore, the hold quantity and the local buy and sell prices." loading="lazy" decoding="async"></a>
    <figcaption>A closer look at the ore on offer at Kaylon.</figcaption>
  </figure>
</div>

I’d be tempted to spend my first few profits on extra cargo bays. Then I’d open **Personnel** at Castor.

<figure>
  <a href="{{ '/assets/img/parsec-merchant/crew.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/crew.webp' | relative_url }}" width="1680" height="1003" alt="Commander Jameson compares skills with Crystal, a mercenary for hire at 60 credits a day. The Gnat has no free quarters." loading="lazy" decoding="async"></a>
  <figcaption>Crystal is a better fighter than I am. She wants 60 credits a day. Where am I going to put her?</figcaption>
</figure>

The Gnat seats one. If I want Crystal on board, I’ll need another ship. I can trade up at the **Shipyard**, or find a custom shipyard and decide how much space I’m willing to give up for an extra crew member and a shield.

<figure>
  <a href="{{ '/assets/img/parsec-merchant/designer.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/designer.webp' | relative_url }}" width="1680" height="1003" alt="The Shipyard Designer previews a medium ship beside controls for crew quarters, cargo bays, weapons, shields and fuel." loading="lazy" decoding="async"></a>
  <figcaption>The Designer at a custom shipyard. This test career has enough credits to go shopping.</figcaption>
</figure>

Then again, the job delivering an antidote to Japori takes up ten cargo bays. That leaves just five in a Gnat. Maybe I do want the extra cargo space after all.

You can also make a living hunting pirates or turn pirate yourself. And if you’re carrying firearms or narcotics, a routine police inspection suddenly gets a lot more interesting.

## A little bit of Palm on the Mac

Remember writing **B** and **S** on the Palm’s Graffiti pad to [switch between buying and selling](https://spronck.net/spacetrader/STTips.html)? I kept those letters. On the Bridge, select a row and press **B** to buy or **S** to sell.

**Quick Start** gives you a new galaxy of 128 systems on **Normal** difficulty. It uses the **Modern** rules, which keep the extra quests and ship designer from the Windows game and fix a few pricing bugs. For a gentler first game, choose **New Game** and **Beginner**.

If you remember the Palm version, choose **New Game** and select **Original Palm 1.2.2** on the Ruleset screen. You’ll get 120 systems, the old police and newspaper rules, and Palm scoring. There’s also **Windows 2.01** if that’s the version you grew up with.

The **Logbook** records your trades and encounters and tracks 36 achievements. You can play offline, and the game saves on your Mac whenever you dock or quit. There’s also support for VoiceOver, larger text and Reduce Motion.

## Download and install

You’ll need **a Mac with Apple silicon running macOS 27 or later**. Check **Apple menu → About This Mac** if you’re unsure. The download is about 48 MB and includes the artwork. You don’t need Xcode.

1. Save both [**Parsec Merchant 3.0.1 for Mac**](https://github.com/megatih/parsec-merchant/releases/download/v3.0.1/Parsec-Merchant-3.0.1.dmg) and its [checksum file](https://github.com/megatih/parsec-merchant/releases/download/v3.0.1/Parsec-Merchant-3.0.1.dmg.sha256) to **Downloads**.
2. Open **Terminal**, paste these two lines and press Return.

   ```sh
   cd ~/Downloads
   shasum -a 256 -c Parsec-Merchant-3.0.1.dmg.sha256
   ```

3. Look for `Parsec-Merchant-3.0.1.dmg: OK`. If the check fails, stop and download both files again from the [same release](https://github.com/megatih/parsec-merchant/releases/tag/v3.0.1).
4. Double-click the **.dmg**, drag **Parsec Merchant** into **Applications**, eject the disk image and open the game from **Applications**.

### If macOS can’t verify the developer

This build has an ad hoc signature. Apple hasn’t notarised it, and it has no Developer ID signature. Only proceed if you trust the download and the check passed. After trying to open the app once, follow [Apple’s instructions](https://support.apple.com/en-us/102445) under **System Settings → Privacy & Security → Open Anyway**. If macOS reports damage or malware, stop.

<figure>
  <a href="{{ '/assets/img/parsec-merchant/welcome.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/parsec-merchant/welcome.webp' | relative_url }}" width="1680" height="1003" alt="The Parsec Merchant welcome screen with Quick Start, New Game, Open Saved Game and Import below the title." loading="lazy" decoding="async"></a>
  <figcaption>Choose <strong>Quick Start</strong> for a surprise or <strong>New Game</strong> to try the Castor run.</figcaption>
</figure>

## Credit where it’s due

Thank you to **Pieter Spronck** for designing and programming [Space Trader for Palm OS](https://spronck.net/spacetrader/STNoFrames.html), and to **Sam Anderson** and **Samuel Goldstein** for their additional code. Pieter credited *Elite*, David J. Webb’s *SolarWars* and Matt Lee’s *DopeWars* among the [game’s influences](https://spronck.net/spacetrader/STInformation.html).

Parsec Merchant draws directly on the Palm game and [Space Trader for Windows 2.01](https://github.com/SpaceTraderGame/SpaceTrader-Windows), ported by **Jay French** with additional code by **David Pierron**. **Alexander Lawrence** and **William W. Connors** created artwork for the earlier games. I used new artwork for the Mac game, with ship models built in Blender and rendered in Metal.

I’m glad the game kept finding new homes, from [Jon Welch’s Pocket PC port and Dead Jim Studios’ *Dark Nova* for iPhone](https://spronck.net/spacetrader/STInformation.html) to [Aviv Eyal’s Java version](https://sourceforge.net/projects/spacetraderjava/) and [Russell Wolf’s Android port](https://github.com/inferno986return/Brucelet-Space-Trader-archive).

You can find the [source code](https://github.com/megatih/parsec-merchant) and [full credits](https://github.com/megatih/parsec-merchant/blob/v3.0.1/CREDITS.md) on GitHub. Parsec Merchant is free software under the GNU GPL, version 2 or later.

If you played *Space Trader*, I’d love to hear what you played it on. And if this is your first trip, tell me what you took back from Esmee.

I hope you all enjoy **Parsec Merchant**. It would make me very happy to see a new generation of players saving up for that moon, just as I did on my Palm V.

<p class="text-center"><a class="btn btn-primary" href="#download-and-install">Get Parsec Merchant for Mac</a></p>
