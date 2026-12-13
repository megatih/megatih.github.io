---
layout: post
title: "Building Dead Shift with Codex and GPT-6.3 Astra"
subtitle: "Two prompts, an abandoned subway, and a reason to try gyro aiming"
cover-img: /assets/img/dead-shift/cover.webp
thumbnail-img: /assets/img/dead-shift/cover.webp
share-img: /assets/img/dead-shift/cover.webp
tags: [Codex, GPT-6.3 Astra, Game Development, AI]
description: "I built Dead Shift, a playable browser rail shooter, with Codex CLI and GPT-6.3 Astra. Here are the two prompts, the settings, and what the weekly usage meter showed."
---

I opened Codex in an empty folder with a small question in mind. Could I describe the feel of an old arcade game in one sentence and get something worth playing in a browser? I ended up with **Dead Shift**, an original horror shooter that takes you through a subway platform, a stalled train, and a service tunnel. Once the first version worked, I had a better question. Could I aim by turning a controller in my hands?

The inspiration was SEGA’s 1998 arcade light-gun game *The House of the Dead 2*. I wanted that rhythm of moving automatically, sizing up a new scene, and squeezing in a reload before the next attack. Dead Shift has its own setting, characters, artwork, and sound. [SEGA’s arcade catalog](https://am.sega.jp/wp-content/uploads/common_161130.pdf#page=7) · [Original release background](https://www.microids.com/the-house-of-the-dead-2-remake-is-now-available-on-nintendo-switch-in-its-infectedition/)

## Play Dead Shift

Choose **Start Game**. Click or tap to shoot. Right-click, press **R**, or tap the ammo display to reload. **Esc** pauses. If you’re trying gyro, open the game in its own tab in desktop Chrome or Edge, then choose **Settings → Gyro aiming → Connect controller**. Put the controller down while it calibrates. The preview lets you check aim before the first encounter.

<p><a href="{{ '/assets/games/dead-shift/index.html' | relative_url }}" target="_blank" rel="noopener"><strong>Open the full game in a new tab ↗</strong></a></p>
<iframe title="Play Dead Shift" src="{{ '/assets/games/dead-shift/index.html' | relative_url }}" loading="lazy" allow="fullscreen; autoplay; hid" allowfullscreen style="display:block;width:100%;height:clamp(350px,54vw,620px);border:0;border-radius:.5rem;background:#080b0d;"></iframe>

## What I actually typed

Here’s the first prompt, exactly as I sent it.

> Create an on-rail shooter game similar to 'House Of The Dead 2'

That gave Codex room to pick the setting and implementation. It made a self-contained HTML game with 13 encounters, survivor rescues, and a boss called the Conductor. Codex used ImageGen for the painted environments and sprites. The trick I’d borrow for another project is how the scenery works. The floor, ceiling, and walls are projected at different depths, so the view moves down the platform even though the scenery starts as a painting. There’s enough motion to sell the trip between fights, and the game can still travel as one HTML file.

<figure style="margin:1.5rem 0 2rem">
  <img src="{{ '/assets/img/dead-shift/rescue.webp' | relative_url }}" width="1200" height="675" alt="Two zombies approach on a subway platform while a survivor stands beneath a green Protect marker." loading="lazy" style="width:100%;height:auto;border-radius:.5rem">
  <figcaption style="margin-top:.55rem;font-size:.9rem">A rescue on the platform. The survivor is in blue under the green marker, and the red progress bars track the route through the stage.</figcaption>
</figure>

I followed up with a feature that made me want to pick up the game again.

> Make the game fully support gyro aiming (also known as motion aiming or motion sensor aiming) available with PS5 game controllers, PS4 game controllers and Nintendo Switch Pro Controller.

This was the part I’d never have thought to try in a weekend browser game. Codex looked up the controller report formats and used WebHID to read motion on the DualSense, DualShock 4, and Switch Pro. Calibration measures drift while the controller is still. I can set the sensitivity, invert an axis, switch between turn and roll for horizontal aim, or hold **L2 / ZL** to activate motion. **R2 / ZR** fires and **L1 / L** recenters. [Chrome’s WebHID guide](https://developer.chrome.com/docs/capabilities/hid)

<figure style="margin:1.5rem 0 2rem">
  <img src="{{ '/assets/img/dead-shift/gyro.webp' | relative_url }}" width="1280" height="720" alt="The gyro setup screen shows a DualSense connected, a crosshair preview, and controls for sensitivity, activation, horizontal motion and inversion." loading="lazy" style="width:100%;height:auto;border-radius:.5rem">
  <figcaption style="margin-top:.55rem;font-size:.9rem">The gyro preview receiving simulated DualSense reports. The crosshair is off center because the test turned and tilted the controller in software.</figcaption>
</figure>

The project passed 19 automated checks. They covered the campaign on all three difficulties and synthetic USB and Bluetooth reports for each controller family. A browser run driven by simulated DualSense input also finished the campaign. I still owe the feature a pass with each physical controller in hand. If you try it, the quickest check is whether the preview follows your movement and turns red when you squeeze the trigger.

## Try the same experiment

The session recorded **Codex CLI 0.177.1** at launch, with **GPT‑6.3 Astra**, **Extra High** reasoning (`xhigh`), and workspace-write sandboxing for both build turns. From a fresh project folder, this is the equivalent model and sandbox setup. OpenAI lists 0.177.1 as the minimum Codex CLI version for GPT‑6.3 Astra when signed in with ChatGPT. [Model availability](https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex) · [Codex CLI command reference](https://developers.openai.com/codex/cli/slash-commands)

```bash
codex --version
codex --model gpt-6.3-astra --sandbox workspace-write \
  -c 'model_reasoning_effort="xhigh"'
```

1. **Start with one mechanic you can describe.** Pick an arcade rhythm you remember, paste the first prompt, and see how the agent interprets it. Swap in your own setting if you already have one in mind. An empty project folder makes the result easy to inspect.
2. **Open the result before writing a bigger brief.** Ask for a playable build and take it for a spin. The gyro idea is the kind of follow-up I’d rather discover after seeing the basic game than try to predict in the first prompt.
3. **Give the second prompt something you can verify.** Asking for three specific controllers gave Codex a finite set of formats to research and test. A preview screen made calibration and aiming observable before playing a round.
4. **Keep a small budget log.** Note the model and reasoning setting, save a before-and-after reading from `/status`, and record what you got for it. If you want to compare settings, try the same prompt in separate fresh folders at Medium and Extra High and grade the playable results against the same checklist.

<figure style="margin:1.5rem 0 2rem">
  <img src="{{ '/assets/img/dead-shift/carriage.webp' | relative_url }}" width="1240" height="720" alt="A zombie lunges in a subway carriage, with a red attack warning arc around its head." loading="lazy" style="width:100%;height:auto;border-radius:.5rem">
  <figcaption style="margin-top:.55rem;font-size:.9rem">Inside the train. When the red ring starts to close, you have a moment to stop the lunge.</figcaption>
</figure>

## What it took from my Plus allowance

I checked the Codex session log for the Plus weekly usage meter. These are the readings around the two development turns.

<table class="dead-shift-usage">
  <thead>
    <tr><th scope="col">Checkpoint</th><th scope="col">Weekly allowance used</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">First reading as the game build started</th><td>19%</td></tr>
    <tr><th scope="row">After the first playable build</th><td>23%</td></tr>
    <tr><th scope="row">After adding and testing gyro</th><td>27%</td></tr>
  </tbody>
</table>

That’s an **8 percentage-point rise** on the displayed weekly meter, with four points observed during each phase. The account meter is rounded and can include other activity, so I’d use this as a budget estimate. The project work fit within my included Plus allowance in this run, and the log showed no purchased credit balance at those checkpoints. This was one build at Extra High, without a controlled comparison to another model or effort level. [How Codex usage varies by task](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan)

For me, the best measure of the spend is what I could try by the end. The first pass was already a three-stage game I could open locally. The second added a genuinely different way to play and a test screen to check it. I’d happily start another experiment with a short prompt like this, then save the detailed follow-up for the feature that makes me want to play one more round.

<style>
  .intro-header.big-img .post-heading {
    background-color: rgba(16, 17, 26, .76);
    border-radius: .5rem;
    padding: clamp(1rem, 4vw, 2.5rem);
  }
  .blog-post pre.highlight {
    background: #191b25;
    color: #f8f8f2;
    border: 1px solid #62677d;
    border-radius: .5rem;
    padding: 1rem;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .blog-post pre.highlight code,
  .blog-post pre.highlight code span {
    color: inherit;
    background: transparent;
  }
  .blog-post :not(pre) > code {
    background: #1d202b;
    color: #f9dfa6;
  }
  .blog-post .dead-shift-usage {
    display: table;
    width: 100%;
    margin: 1.25rem 0;
    border-collapse: collapse;
  }
  .blog-post .dead-shift-usage th,
  .blog-post .dead-shift-usage td {
    background: #222430;
    color: #f8f8f2;
    border: 1px solid #62677d;
    padding: .6rem .75rem;
  }
  .blog-post .dead-shift-usage thead th {
    background: #35394c;
  }
  .blog-post .dead-shift-usage tbody tr:nth-child(even) > * {
    background: #2d3040;
  }
  .blog-post .dead-shift-usage tbody th {
    font-weight: normal;
  }
  .blog-post .dead-shift-usage tr > :last-child {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .blog-post blockquote {
    color: #f8f8f2;
    background: #222430;
    border-left-color: #8ca8e5;
  }
  .blog-post figcaption {
    color: #d6d9e5;
  }
  .blog-post a {
    text-decoration: underline;
  }
</style>
