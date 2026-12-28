---
layout: post
title: "From a gameplay clip to Ashen Vow with Codex and GPT‑6.3 Astra"
share-title: "Building Ashen Vow, a Browser Shooter, with Codex"
subtitle: "What I learned by building a twin-stick shooter and asking one more question"
description: "Play Ashen Vow, a twin-stick shooter I made with Codex from a gameplay clip. See the prompts I used and how much of my Plus allowance it took."
cover-img: /assets/img/ashen-vow/cover.jpg
thumbnail-img: /assets/img/ashen-vow/cover.jpg
share-img: /assets/img/ashen-vow/cover.jpg
tags: [Codex, GPT-6.3 Astra, Game Development, AI]
short-title: "From a gameplay clip to Ashen Vow"
blurb: "What I learned by building a twin-stick shooter and asking one more question."
section: games
world: pink
poster: /assets/img/posters/ashen.webp
thumb: /assets/img/posters/ashen-thumb.webp
framed: true
poster-pos: "40% 50%"
cta: read and play
---

I started with an empty folder and an X clip of *KILL KNIGHT*. I wanted to see how far I could get with the new GPT‑6.3 Astra model in Codex if I gave it something I could point at, then tried the result like a player. The result was **Ashen Vow**, an original browser shooter with a knight in a red cloak, five waves of enemies, and an arena that gets much less welcoming once the pillars start throwing beams.

<figure style="margin: 1.5rem 0 2rem;">
  <img src="{{ '/assets/img/ashen-vow/arena.jpg' | relative_url }}" width="1366" height="768" alt="Ashen Vow in mid-combat, with a red-cloaked knight, a purple Tyrant and sweeping red beams over a stone arena." style="width: 100%; height: auto; border-radius: .45rem;">
  <figcaption style="margin-top: .55rem; font-size: .9rem;">A mid-wave capture from Ashen Vow. A Tyrant closes in while beams sweep across the engraved stone floor.</figcaption>
</figure>

## Play Ashen Vow

Click **Begin** inside the game. Move with **WASD**, aim and hold **left click** to fire, press **Space** to dash, **right-click** to slash, or press **Q** when Wrath is ready. If you’re using a DualSense, press **✕** to start, move and fire with the two sticks, and use **L2** to dash, **R2** to slash and **△** for Wrath. **Options** opens the pause menu. On touchscreens, drag on the left to move and on the right to fire.

<p><a href="{{ '/assets/games/ashen-vow/' | relative_url }}" target="_blank" rel="noopener"><strong>Open the full-size game in a new tab ↗</strong></a> · The full-size view gives you more room and is a good place to start with a controller.</p>
<iframe title="Play Ashen Vow" src="{{ '/assets/games/ashen-vow/' | relative_url }}" loading="lazy" allow="gamepad; fullscreen; autoplay" allowfullscreen style="display: block; width: 100%; height: clamp(350px, 54vw, 650px); border: 0; border-radius: .45rem; background: #0c0c15;"></iframe>

## What I actually asked Codex

The first prompt was one line.

> Make something like this: https://x.com/BaekMaddison/status/1846241789025583253?a=Rk_2rnRUNXn7ojmDvB4&s=20

Codex couldn’t access the X video directly, so I supplied a local MP4 when it asked for the clip. Once it could inspect the footage, the conversation got more specific. The tilted camera, the way the player moves and aims independently, and the pressure of rotating hazards became concrete ideas to work with. Codex built its own arena and generated its own character sprites from small 3D models it made in code. The game itself uses Canvas 2D and Web Audio, and I could open it locally by opening `index.html`.

Next I asked:

> Tell me how to play the game locally

The answer gave me a command and a set of controls. Then I asked for the thing I actually wanted to use with the game:

> Make the game work fully support my PS5 game controller

That follow-up touched more of the game than I expected. I got PlayStation button prompts, analog sticks, and controller navigation from the title screen through the results screen. A disconnect pauses the run. The game also requests vibration when the browser exposes it. Codex checked those input paths with simulated controller data, including a clear of all five waves. I’d treat pairing and the feel of the sticks and vibration on a physical controller as a separate playtest.

<figure style="margin: 1.5rem 0 2rem;">
  <img src="{{ '/assets/img/ashen-vow/dualsense.jpg' | relative_url }}" width="1366" height="768" alt="Ashen Vow's start screen showing the PlayStation Cross, Circle and Triangle symbols, and L2 and R2 hints." loading="lazy" style="width: 100%; height: auto; border-radius: .45rem;">
  <figcaption style="margin-top: .55rem; font-size: .9rem;">The game switches to PlayStation prompts when a DualSense-style controller takes over. This capture used simulated input.</figcaption>
</figure>

## Try the experiment yourself

I used **GPT‑6.3 Astra** with **Extra High** reasoning effort (`xhigh`) in the local Codex session. The session log records Codex **0.177.3**. I used the same model and effort for the first build, the local-play question and the controller follow-up. This was one run at one setting. I didn’t measure how much time or usage a lower effort would have saved. [OpenAI’s GPT‑6.3 Astra announcement](https://openai.com/index/introducing-gpt-6-3-astra/)

If I were starting again, I’d hand Codex a short clip I could share directly and tell it what I wanted to feel in the first playable build. Here’s a prompt you can adapt. It’s a suggested starting point for your own experiment.

> Use this clip as a reference for the pacing, camera and independent move-and-aim controls. Build an original twin-stick browser game that runs locally by opening index.html. Make one arena with one playable wave first. Show me a gameplay screenshot and tell me how to try it. Use original art, characters, levels and audio.

Open the first build and give Codex one thing you noticed. For example, “I lose track of the knight behind the pillars. Keep the knight visible while preserving the foreground depth.” For a controller pass, give it a task you can test from the couch: “I want to start, pause, resume and restart using only my DualSense. Show me the button labels and check what happens if I disconnect during a run.”

The most satisfying part for me was going from a reference I liked to something I could steer and poke at. A short prompt got the experiment moving. Opening the game gave me better follow-up questions than I could have written at the start.

## What it used on my Plus plan

The original session recorded the percentage used in the same **weekly allowance window** at each checkpoint.

| Checkpoint | Weekly allowance used | Elapsed turn time |
| --- | ---: | ---: |
| First available reading, after the initial request began | 6% | — |
| First playable build delivered | 11% | About 28 min |
| Local-play instructions delivered | 11% | About 7 sec |
| DualSense changes delivered | 13% | About 9 min |

That’s a **7 percentage-point increase on the weekly meter** across the observed period. I don’t have a reading from before the first model request. These are rounded readings from a shared allowance, so any other activity in that window could affect the difference. The times are wall-clock time, including tool work and the brief wait for the reference clip. I kept the blog work outside these figures.

For me, the useful affordability question was what that amount of headroom got me. I could play a complete five-wave build locally, then add a control scheme I cared about, while the meter still showed 87% remaining at the last checkpoint. The result tells me what the subscription made room for on this particular afternoon. An exact per-project cost or a speed comparison with another model would need a separate measurement.

If you’re trying this yourself, take a reading **before** you send the first prompt and again when you have a playable result. Record the model, reasoning effort, elapsed time and something you can actually check, such as a second wave starting or a controller being able to restart the run. Try the same small brief at two effort settings if you want to compare what you got for the usage. [OpenAI’s Codex usage and pricing guide](https://chatgpt.com/codex/pricing/)

<figure style="margin: 1.5rem 0 2rem;">
  <img src="{{ '/assets/img/ashen-vow/results.jpg' | relative_url }}" width="1366" height="768" alt="The Ashen Vow victory screen showing a rank, score and the total of 179 defeated enemies across five waves." loading="lazy" style="width: 100%; height: auto; border-radius: .45rem;">
  <figcaption style="margin-top: .55rem; font-size: .9rem;">A simulated run cleared all five waves and 179 enemies. Reaching this screen tested more than whether the game could draw its opening scene.</figcaption>
</figure>

## Credit where it’s due

*Ashen Vow* is an independent experiment inspired by **KILL KNIGHT**, the arcade action shooter developed and published by **PlaySide**. The original game deserves the credit for getting me curious about the pace and pressure of this kind of arena shooter. [KILL KNIGHT on Steam](https://store.steampowered.com/app/2694420/KILL_KNIGHT/) · [The clip that started the experiment](https://x.com/BaekMaddison/status/1846241789025583253)
