---
layout: post
title: "Building Dawn Relay with Blood and Codex"
share-title: "Building Dawn Relay, a 3D Mac Game, with Blood and Codex"
short-title: "Building Dawn Relay"
subtitle: "How running out of ChatGPT tokens led me to build a 3D sci-fi game for the Mac"
blurb: "I wanted to see how far my ChatGPT allowance would take me. I ended up with 25 missions and a colony to defend."
description: "How I built Dawn Relay, a free 3D Mac game, with Blood and Codex. See the first prototype, the finished game, the time and tokens it took, and download it."
section: games
world: butter
cover-img: /assets/img/dawn-relay/share.jpg
share-img: /assets/img/dawn-relay/share.jpg
poster: /assets/img/posters/dawn-relay.webp
thumb: /assets/img/posters/dawn-relay-thumb.webp
framed: true
poster-pos: "50% 50%"
cta: read and download
tags: [Blood, Bloodshot, Codex, AI, Game Development, Metal, macOS]
---

> **[LATEST UPDATE: Play DAWN RELAY in your browser!](https://megatih.synology.me/dawnrelay/)**

Yesterday, while watching a few videos on YouTube, I came across a programming language called [Blood](https://blood-lang.org/). I decided to give it a try.

What caught my attention was the promise of more efficient development with coding agents. The timing was perfect.

Just last week, I managed to max out my ChatGPT usage limit. I had to wait **four excruciating days**, right through the Christmas holidays, for my scheduled weekly refresh.

How did I manage that?

I tried [OpenAI’s newly released Skydive](https://openai.com/index/meet-skydive/). It’s amazing. You speak and it clicks and types its way through applications on your Mac. After just a few minutes of trying it out, about half my allowance had gone!

So when I heard that Blood was designed to work well with coding agents and could produce executables with performance comparable to Rust and C++, I had to find out what I could build with it.

> **What is Blood?**
>
> [Blood](https://github.com/anomalyco/blood) is a young, compiled programming language with memory safety, no garbage collector and testing built in. Functions declare which services they need. You can even substitute your own clock in a test.
>
> After a small edit, Blood can reuse previous checks and skip tests whose results couldn’t have changed. Think how often Codex edits a file and runs the tests again.

A quick search for project ideas reminded me of those adverts on social media. A handful of soldiers run down a road towards two gates. One gate will multiply the size of the crowd. The other is clearly a terrible idea. Guess which one the person in the advert goes through?

I’ve always wanted to have a go at one of those games myself. So I decided to make my own sci-fi version for the Mac.

## Meet Dawn Relay

<img class="mx-auto d-block" src="{{ '/assets/img/dawn-relay/icon.png' | relative_url }}" alt="The Dawn Relay Mac icon, a white chevron and a rising orange sun." width="128" height="128">

<figure>
  <a href="{{ '/assets/img/dawn-relay/title.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/dawn-relay/title.webp' | relative_url }}" width="1440" height="810" alt="Dawn Relay 4.3 main menu overlooking the colony at sunrise, with New Game highlighted." loading="lazy" decoding="async"></a>
  <figcaption>Pick New Game and choose an empty save slot. There are three. Click any screenshot for a closer look.</figcaption>
</figure>

<figure>
  <a href="{{ '/assets/img/dawn-relay/iron-cathedral.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/dawn-relay/iron-cathedral.webp' | relative_url }}" width="1440" height="810" alt="A shielded squad fires at the Iron Cathedral’s six cannons on a road above a city at night." loading="lazy" decoding="async"></a>
  <figcaption>Mission 20 of 25. Somewhere between the first gate and the Iron Cathedral, things got a little out of hand.</figcaption>
</figure>

<p class="text-center">
  <a class="btn btn-primary" href="#download-and-install">Get Dawn Relay for Mac</a>
  <a class="btn btn-outline-primary" href="https://github.com/megatih/dawn-relay">Explore the source</a>
</p>

Your squad fires automatically. Steer with the mouse or the A and D keys. That leaves you free to make what you thought was going to be a very easy decision.

<figure>
  <a href="{{ '/assets/img/dawn-relay/opening.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/dawn-relay/opening.webp' | relative_url }}" width="1440" height="810" alt="Six soldiers approach a cyan gate offering three extra crew and an amber gate offering four more damage." loading="lazy" decoding="async"></a>
  <figcaption>First Light. Three more soldiers or four more points of damage?</figcaption>
</figure>

I’d take the three soldiers here. Ask me again when I have 21. The squad can only hold 24, so now I’d get three. And if I’ve just lost my medic I’ll be looking for a specialist gate.

Here’s what else you can do.

- **Fight through five chapters.** Escort convoys, rescue survivors and blow up marked targets. There are 25 missions, 20 enemy types and five bosses.
- **Experiment in the Armory.** Mix and match ten soldier classes, 14 primary weapons, eight shields and three heavy weapons. Take a locked weapon to the test range before spending your salvage on an upgrade.
- **Build a colony.** Expand from 15 to 25 plots, supply power and position your defences. An infirmary next to the Barracks earns a bonus.
- **Risk one more wave.** In Hold the Line, defend five lanes and decide when to bank your salvage. Lose the next wave and you’ll wish you’d gone home.
- **Try another route.** Collect perks on branching expeditions or replay missions on Veteran.

For me, the temptation to have another go starts back at the colony. I’ve just earned enough salvage for an upgrade. Surely I ought to see what it does?

## The first 29 minutes

At 9.03 pm on 27 December I described the game I wanted to Codex. We worked out a plan and I asked it to implement it. By 9.32 pm I had a playable Mac game with five missions, a boss, music, sound effects and saved progress.

<figure>
  <a href="{{ '/assets/img/dawn-relay/first-road.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/dawn-relay/first-road.webp' | relative_url }}" width="1280" height="720" alt="Six small white soldiers face a row of purple aliens on the original road between angular brown hills." loading="lazy" decoding="async"></a>
  <figcaption>An early version of First Light. Those trees look as if I’d made them especially for Christmas.</figcaption>
</figure>

<figure>
  <a href="{{ '/assets/img/dawn-relay/first-colony.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/dawn-relay/first-colony.webp' | relative_url }}" width="1440" height="810" alt="The original base with the Barracks, Arsenal and Research Lab surrounding a single Relay." loading="lazy" decoding="async"></a>
  <figcaption>My entire building programme at the time. Three buildings to upgrade.</figcaption>
</figure>

I used Blood for the game rules and interface, with a small Objective-C host for the Mac window, input, audio and Metal rendering. Separating the two let Codex test a battle one tick at a time without opening a window.

I used the project’s [AGENTS.md](https://github.com/megatih/dawn-relay/blob/v4.3.0/AGENTS.md) to get Codex to run `blood check` and `blood test` after each edit. Then I’d play the build and come back with requests like “I want more replayability. I want more base building.”

Version 2 had 15 missions and a colony I could rearrange. By version 3 there were 25 missions and five bosses.

By then, some of my aliens had developed a rather peculiar habit. Their mouths were spinning.

## Why are the rocks overtaking me?

For version 3.1 I asked Codex to use [Bloodshot](https://github.com/anomalyco/bloodshot) to rebuild the models.

> **What is Bloodshot?**
>
> [Bloodshot](https://github.com/anomalyco/bloodshot) is an open-source filmmaking toolkit written in Blood. You can build 3D models, animate a scene, light it and even mix the soundtrack, all in code. For Dawn Relay, I used its modelling tools to make 151 reusable parts, each with three levels of detail.

The big aliens got articulated jaws and jointed legs. Then I watched their feet. Some seemed to float above the road. Others walked quite happily off the edge.

Then I noticed the rocks. Should a rock on the road be moving?

No! The road moves under the squad. But my rocks were travelling **2.4 times as fast as the road**. They even kept moving during a freeze pulse.

Once the rocks stopped moving with the paving and the aliens’ feet stayed planted during each step, the road finally looked like something solid they were all standing on.

For version 4.0 I wanted the colony to look like a frontier aerospace outpost. I chose ceramic panels, exposed titanium, dark glass and amber markings. I asked for a river on the outskirts and a camera I could move around to inspect the buildings.

<figure>
  <a href="{{ '/assets/img/dawn-relay/colony.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/dawn-relay/colony.webp' | relative_url }}" width="1440" height="810" alt="A developed colony with level badges over the buildings, power usage on the Relay and a river beyond the northern plots." loading="lazy" decoding="async"></a>
  <figcaption>The same colony in 4.3. Try Inspect and follow a drone.</figcaption>
</figure>

Bloodshot generates the parts in advance. The game assembles them into buildings, soldiers, spacecraft and creatures. Metal draws simpler versions in the distance. That helped with another complaint of mine. If I could see all the way down the road, why were the aliens suddenly appearing halfway along it?

Since 4.2 you can watch the actual formation coming towards you from the horizon. You get four seconds to steer before the mission clock starts.

## The graphics problem I could hear

Every time an alien died, the action seemed to hesitate. I wanted a smooth 60 frames per second on my M6 Mac. So Codex ran the same test with the sound switched off.

| Early test at 2880 × 1620 | Average FPS |
| --- | --- |
| Sound on | 42 |
| Sound off | 60 |
| New audio mixer, sound on | 60 |

At 60 frames per second, you have about 16.7 milliseconds to produce a frame. On frames where an enemy died, the old code spent a median of **97 milliseconds** just starting the sounds. I’d made a game in which you were supposed to kill hundreds of aliens!

The new mixer let the action carry on. I also wanted orchestral music with electronic pulses and drums. The score changes on the beat as the pressure builds. Listen when you pass through a gate. The gunfire dips briefly so you can hear three rising notes.

## Where are my drones?

Towards the end I asked Codex to “QA the game from a player’s perspective”.

I could select a locked Drone operator in the Armory. The correct soldier appeared in the preview. There was just one small omission in the test range. He had no drones.

<figure>
  <a href="{{ '/assets/img/dawn-relay/drones.webp' | relative_url }}" style="display:block;cursor:zoom-in"><img src="{{ '/assets/img/dawn-relay/drones.webp' | relative_url }}" width="1920" height="604" alt="The same test range in 4.2 and 4.3. Two drones flank the soldiers in the corrected build on the right." loading="lazy" decoding="async"></a>
  <figcaption>The preview knew who I’d chosen. The range was still using the specialist saved in my regular squad.</figcaption>
</figure>

That was one of [seven problems fixed and retested in 4.3](https://github.com/megatih/dawn-relay/blob/v4.3.0/docs/qa.md). All **122 automated tests passed locally**. A separate scripted playthrough started with an empty save slot, bought upgrades with the salvage it earned and completed all 25 missions. It finished with 70 of 75 stars and 20 perfect missions.

Four of those five missing stars were on sabotage missions. The squad destroyed every target but took too many hits.

## Download and install

[Dawn Relay is free and open source](https://github.com/megatih/dawn-relay). You can [play Dawn Relay in your browser](https://megatih.synology.me/dawnrelay/) without installing anything. It should work in any modern browser that supports **WebGPU** and has hardware acceleration enabled.

It even runs on my iPhone 12 Pro Max, though the frame rate is low. It plays smoothly on my iPad Pro M4 and in modern browsers on desktops and laptops.

For the offline version, you’ll need **a Mac with Apple silicon running macOS 15 or later**. The download is about 19 MB.

<p class="text-center">
  <a class="btn btn-primary" href="https://github.com/megatih/dawn-relay/releases/download/v4.3.0/Dawn-Relay.zip">Download Dawn Relay 4.3.0</a>
  <a class="btn btn-outline-primary" href="https://github.com/megatih/dawn-relay/releases/download/v4.3.0/SHA256SUMS.txt" download>Get the checksum</a>
</p>

Save both files in Downloads. Run these two lines in Terminal.

```sh
cd ~/Downloads
shasum -a 256 -c SHA256SUMS.txt
```

Look for `Dawn-Relay.zip: OK`. If the check fails, stop and download both files again from the [release page](https://github.com/megatih/dawn-relay/releases/tag/v4.3.0).

Expand the ZIP and drag **Dawn Relay.app** into Applications. This build is ad hoc signed. Apple hasn’t notarised it, so macOS may block it. Please read [Apple’s guidance](https://support.apple.com/en-us/102445) and only open it if you trust the download. You can also [build it yourself](https://github.com/megatih/dawn-relay/blob/v4.3.0/docs/development.md).

Press Return to deploy, Q to change targets, E to fire a charged heavy weapon and Space to release a pulse. Adjust flashes and camera shake in Settings. Here’s the [player guide](https://github.com/megatih/dawn-relay/blob/v4.3.0/docs/player-guide.md).

## What I’d do again

- **Start small.** Five missions were enough to see what was fun.
- **Be specific.** Ask the agent to watch the alien’s feet as it reaches the edge of the road.
- **Keep the old builds.** Run the same scene in both versions. Two missing drones are surprisingly easy to spot side by side.
- **Change one thing at a time.** I could have spent hours simplifying the scenery to fix a sound problem.
- **Quit halfway through a mission.** Then open the game again. It’s a very good way of discovering what your Continue button actually does.

## So how many tokens did I use?

I checked my Codex session records from the first game brief on 27 December through the 4.3 playtest on 28 December.

<table class="dead-shift-usage">
  <thead><tr><th scope="col">Development through 4.3</th><th scope="col">Recorded</th></tr></thead>
  <tbody>
    <tr><th scope="row">Time to first playable game</th><td>29 min</td></tr>
    <tr><th scope="row">Elapsed time, including overnight</th><td>15 h 42 min</td></tr>
    <tr><th scope="row">Time in Codex tasks</th><td>6 h 24 min</td></tr>
    <tr><th scope="row">Uncached input tokens</th><td>3,304,587</td></tr>
    <tr><th scope="row">Output tokens</th><td>654,425</td></tr>
    <tr><th scope="row"><strong>Uncached input plus output</strong></th><td><strong>3,959,012</strong></td></tr>
    <tr><th scope="row">Cached input tokens</th><td>256,459,463</td></tr>
    <tr><th scope="row">Total including cached input</th><td>260,418,475</td></tr>
  </tbody>
</table>

Yes, I had to look twice at that last figure. As Codex worked, it repeatedly received much of the same context. About **98.7% of the input tokens** came from the cache. The task times include planning, building and running tests. I’ve left out the gaps between tasks.

Preparing the project for GitHub and publishing it took another **24 minutes** of Codex task time and **185,448** uncached input and output tokens combined.

I can’t convert those figures into a percentage of my weekly ChatGPT allowance. I’d need a comparable build in another language to measure any savings from Blood.

After all that time watching somebody else choose the wrong gate, I can finally choose the wrong one myself.

I hope this has given you some new ideas and inspired you to build a game of your own.

Wishing everyone a wonderful 2027 ahead, filled with peace, prosperity and happiness.

**Happy New Year!**
