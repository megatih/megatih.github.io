---
layout: post
title: "One Prompt, One City Block"
subtitle: "Discovering new ways to use Claude Code by asking for something a little too ambitious"
cover-img: /assets/img/cityblock/overview.jpg
thumbnail-img: /assets/img/cityblock/thumb.jpg
share-img: /assets/img/cityblock/overview.jpg
tags: [claude, claude-code, ai, threejs, webgl, 3d, projects]
description: "Can Claude Code with Opus 5.5 recreate a living 3D city block from a prompt in a Matthew Berman video? Here are the exact prompt and settings, what happened, and tips so you can experiment too."
comments: true
---

<style>
  .cb-lead { font-size: 1.35rem; line-height: 1.5; font-weight: 500; margin: 0.5rem 0 1.5rem; }
  .cb-card { border: 1px solid rgba(127,127,127,.35); border-radius: 12px; padding: 1rem 1.25rem; margin: 1.25rem 0; background: rgba(127,127,127,.06); }
  .cb-card p:last-child { margin-bottom: 0; }
  table.cb-table { width: 100%; border: 0; border-collapse: collapse; margin: 1.25rem 0; font-size: .95rem; }
  table.cb-table, table.cb-table tr, table.cb-table th, table.cb-table td { background: transparent !important; color: inherit !important; }
  .cb-table th, .cb-table td { padding: .6rem .75rem; text-align: left; vertical-align: top; border: 0; border-bottom: 1px solid rgba(127,127,127,.3); }
  .cb-table td:first-child { font-weight: 600; width: 30%; }
  .cb-steps { counter-reset: step; list-style: none; padding: 0; margin: 1.25rem 0; }
  .cb-steps li { counter-increment: step; position: relative; padding: .9rem 1rem .9rem 3.6rem; margin-bottom: .75rem; border: 1px solid rgba(127,127,127,.35); border-radius: 12px; background: rgba(127,127,127,.06); }
  .cb-steps li::before { content: counter(step); position: absolute; left: 1rem; top: .85rem; width: 1.9rem; height: 1.9rem; border-radius: 50%; background: #c2620e; color: #fff; font-weight: 700; text-align: center; line-height: 1.9rem; }
  figure.cb-fig { margin: 1.75rem 0; text-align: center; }
  figure.cb-fig img { display: block; width: 100%; height: auto; border-radius: 10px; box-shadow: 0 4px 18px rgba(0,0,0,.3); }
  figure.cb-fig figcaption { font-size: .9rem; opacity: .8; margin-top: .6rem; line-height: 1.45; }
  .cb-pair { display: flex; align-items: flex-start; gap: 1rem; }
  .cb-pair figure.cb-fig { flex: 1 1 0; min-width: 0; margin-top: .5rem; }
  @media (max-width: 640px) { .cb-pair { flex-direction: column; gap: 0; } .cb-pair figure.cb-fig { width: 100%; } }
  .cb-btns { text-align: center; margin: 1.5rem 0; }
  .cb-btns a { margin: .25rem; }
  .blog-post pre.highlight, .blog-post pre { background: #1b1d27 !important; border: 1px solid rgba(127,127,127,.35); border-radius: 10px; padding: 1rem; white-space: pre-wrap; }
  .blog-post pre code, .blog-post pre code span { color: #f8f8f2 !important; background: transparent !important; }
  .blog-post div.highlighter-rouge { margin-bottom: .9rem; }
  blockquote.cb-prompt p { color: inherit; opacity: 1; font-style: normal; margin: 0; }
  blockquote.cb-prompt { border-left: 5px solid #c2620e; border-radius: 0 12px 12px 0; background: rgba(127,127,127,.08); padding: 1rem 1.25rem; font-size: 1.1rem; color: inherit; font-style: normal; }
</style>

<p class="cb-lead">The prompt behind this project came directly from <strong>Matthew Berman's</strong> YouTube video, <a href="https://youtu.be/TcFllBLc8F0">"OpenAI Is So Back"</a>. I wanted to find out if I could recreate it using Claude Code with Opus 5.5.</p>

<p>About an hour and a half after giving Claude Code that prompt, I had a rainy city block at night, sliced open to show a working subway station underneath. I did not write a line of code. This post is about what I learned, and how you can try the same thing.</p>

<div class="cb-btns">
  <a class="btn btn-primary btn-lg" href="/cityblock/">Explore the live demo</a>
  <a class="btn btn-outline-primary btn-lg" href="#the-prompt">Jump to the prompt</a>
</div>

<figure class="cb-fig">
  <img src="/assets/img/cityblock/overview.jpg" alt="A floating, cut-away city block at night: lit apartment and office buildings, a wet street with cars and pedestrians, and a subway station visible below the ground.">
  <figcaption>Linden Av, an invented city block. The street, the buildings, the soil and the station below are all one live 3D scene running in your browser.</figcaption>
</figure>

## Why I tried this

Seeing a prompt in a video is one thing. Running it yourself is where the discovery happens: what Claude Code does without being asked, where it struggles, and which settings are worth changing. It is easy to use an AI coding tool only for small, safe jobs, and this one needs design taste, graphics, physics and a lot of patience, all at once.

So the goal of this post is not "look how clever this is". It is an invitation to **play**. Some of the most useful things I discovered were about *how* to work with Claude Code, and they apply whether you are building a diorama or a spreadsheet tool.

## My setup

Nothing exotic. Here is exactly what I used for the build:

<table class="cb-table">
  <tbody>
    <tr><td>Tool</td><td>Claude Code 2.1.346, running in the terminal (fullscreen view) on macOS</td></tr>
    <tr><td>Model</td><td>Claude Opus 5.5</td></tr>
    <tr><td>Effort level</td><td><code>xhigh</code>: deeper reasoning, just below the maximum</td></tr>
    <tr><td>Permission mode</td><td><em>Auto</em>: Claude gets on with routine actions without asking me each time</td></tr>
    <tr><td>Extras it used</td><td>Claude's artifacts feature, to publish the finished page privately. It also tried the Claude in Chrome extension, which was not connected (more on that below).</td></tr>
    <tr><td>My computer</td><td>A Mac with a 2018-era Radeon Pro 560X graphics chip, so nothing heroic</td></tr>
  </tbody>
</table>

In the terminal, that looked like this:

```bash
mkdir cityblock && cd cityblock
claude
```

Then inside Claude Code:

```text
/effort          # pick xhigh (it is saved as your default)
Shift+Tab        # cycle permission modes until it says "auto mode"
```

## The prompt

Here it is, exactly as I gave it to Claude Code. Credit for it goes to Matthew Berman's <a href="https://youtu.be/TcFllBLc8F0">video</a>:

<blockquote class="cb-prompt">
<p>Build a cinematic, photorealistic 3D diorama of a city block cut open to show the subway station beneath it at night, shown as a floating cutaway block from a three-quarter overhead view on a dark background. Make it an interactive 3D scene 1 can rotate and zoom in on, with the subway train, cars, and pedestrians actually moving. Make it look as photorealistic as possible, while keeping everything interactive and moving. Make the physics accurate.</p>
</blockquote>

That was the whole brief. No framework, no file structure, no list of features. (The "scene 1 can rotate" in there should read "scene I can rotate". Claude worked it out.)

<div class="cb-card">
<p><strong>Why it works:</strong> the prompt is short, but every sentence does a job. It sets the <em>picture</em> (cutaway, night, three-quarter view, dark background), the <em>interaction</em> (rotate and zoom), the <em>life</em> (trains, cars, people), and the <em>quality bar</em> (realistic, accurate physics). It describes what you want to see, not how to build it.</p>
</div>

## What Claude did on its own

This was the part I enjoyed most. It did not just write files and stop:

<ol class="cb-steps">
  <li><strong>Planned the scene</strong>: a street, four camera views, two subway tracks, a signalled crosswalk, and soil layers under the block.</li>
  <li><strong>Wrote the code</strong>: 25 files and about 4,600 lines, using three.js loaded from a CDN. There are no image files at all. Every brick, tile and paving stone is painted by code when the page loads.</li>
  <li><strong>Tried to look at its work.</strong> The browser extension was not connected, so it started a headless Chrome and wrote its own small tool to take screenshots and measure frame rate.</li>
  <li><strong>Looked at those screenshots</strong>, criticised them, fixed things, and looked again. Over and over.</li>
  <li><strong>Carried on through long sessions.</strong> The conversation ran out of room twice. Claude Code summarised it and kept going without me.</li>
  <li><strong>Published it</strong> as a private page, and told me what it had tested, what it had not, and where it fell short.</li>
</ol>

Along the way it ran 108 shell commands, wrote 28 files and read 32. My contribution was mostly curiosity.

## Take a tour

All of these are screenshots of the live scene, not mock-ups.

<figure class="cb-fig">
  <img src="/assets/img/cityblock/street.jpg" alt="Street level view in the rain: a bus, a yellow taxi and other cars, pedestrians with umbrellas, glowing street lamps, red traffic lights and lit shop windows.">
  <figcaption>Street view. Cars queue at the red light, people cross with umbrellas, and the wet road reflects the lamps and shop windows.</figcaption>
</figure>

<figure class="cb-fig">
  <img src="/assets/img/cityblock/section.jpg" alt="Cutaway view showing the street above, a layer of soil and concrete, and the subway station with platforms, columns, benches and a train.">
  <figcaption>The section view: street, road base, concrete roof, station, tracks and bedrock in one glance.</figcaption>
</figure>

<figure class="cb-fig">
  <img src="/assets/img/cityblock/platform.jpg" alt="Inside the subway station: a tiled platform with a yellow edge strip, green steel columns, benches, people walking and a train with its doors open.">
  <figcaption>Down on the platform as a train waits. People get off before others get on.</figcaption>
</figure>

<figure class="cb-fig">
  <img src="/assets/img/cityblock/train.jpg" alt="Close view of the cut end of the station showing the inside of a subway car, with blue seats and handrails, next to the empty second track.">
  <figcaption>The block is cut right through the train, so you can see the seats and handrails inside.</figcaption>
</figure>

<figure class="cb-fig">
  <img src="/assets/img/cityblock/controls.jpg" alt="The full interface: title, view buttons, rain, auto-orbit, slow motion and sound toggles, quality settings, and a small status panel showing train and crosswalk state.">
  <figcaption>The finished interface. The panel in the corner reports what the trains and the crosswalk are doing right now.</figcaption>
</figure>

## The bugs it caught by looking

My favourite discovery: **if Claude can see its own output, it gets much better.** Here is a real before-and-after from the build. Tall columns of light were rising above the street lamps. The cause was that the two ends of each raindrop streak were given different random starting points, so every drop stretched into a long line.

<div class="cb-pair">
  <figure class="cb-fig">
    <img src="/assets/img/cityblock/rain-before.jpg" alt="Before the fix: tall vertical beams of light rising into the sky above the street lamps.">
    <figcaption><strong>Before:</strong> giant light columns. Pretty, but that is not rain.</figcaption>
  </figure>
  <figure class="cb-fig">
    <img src="/assets/img/cityblock/rain-after.jpg" alt="After the fix: the sky is clear and the rain appears as short streaks near the lamps.">
    <figcaption><strong>After:</strong> short streaks, each the distance a drop falls in a twentieth of a second.</figcaption>
  </figure>
</div>

Other ones it tracked down:

- **Riders falling out of the world.** When people boarded a train, their street position was mistaken for a position inside the carriage, and they ended up under the block.
- **A shader that behaved differently on Mac graphics.** A common smoothing function was being called in a way that has no guaranteed result, and Apple's graphics layer did something odd with it.
- **Slowness.** The first version managed about 14 frames per second. By drawing repeated objects (people, cars) in batches it reached about 23 on High and about 40 on Balanced.

## "Make the physics accurate"

Four words at the end of the prompt did a surprising amount of work:

<table class="cb-table">
  <tbody>
    <tr><td>Trains</td><td>Brake at up to 1.2 m/s² and ease the braking in and out, so there is no jolt. They accelerate with less pull at higher speed, plus rolling and air resistance.</td></tr>
    <tr><td>Cars</td><td>Each driver keeps a safe gap using a standard traffic model, and only stops on yellow if it can do so comfortably. Bodies dip when braking.</td></tr>
    <tr><td>People</td><td>Step rhythm matches stride length, so feet don't slide. They wait for the walk signal, use the stairs and turnstiles, and sway when the train moves off.</td></tr>
    <tr><td>Rain and steam</td><td>Raindrops fall at the real top speed for their size. Steam rises, slows, swirls, and gets pushed aside by passing cars.</td></tr>
  </tbody>
</table>

## My tips for discovering things yourself

1. **Ask for something slightly too big.** You learn the most at the edge of what you think is possible.
2. **Describe the experience, not the code.** "A night scene I can rotate, where things move" beats a list of classes.
3. **Give it a quality bar.** Words like *cinematic* and *accurate* change what Claude checks for.
4. **Turn up the effort for creative builds.** Try `/effort` and compare. For quick fixes you don't need it.
5. **Let it see its work.** A browser connection, screenshots, or a test command turns guessing into checking. You can also paste in your own screenshot and say what bothers you.
6. **Read the "what I tested" part.** Claude told me it had not checked the published page in its own viewer, and that people and cars still look like models up close. Trust, but verify.
7. **Start in a clean folder.** Auto mode is lovely for an experiment like this. For work you care about, start in plan mode (Shift+Tab) and read the plan first.
8. **Iterate in small, specific steps** once the first version exists. "The platform looks washed out" gets better results than "make it nicer".

## Try it yourself

<ol class="cb-steps">
  <li><strong>Install Claude Code</strong> (see <a href="https://claude.com/claude-code">claude.com/claude-code</a>) and sign in.</li>
  <li><strong>Make an empty folder</strong> and run <code>claude</code> inside it.</li>
  <li><strong>Set your effort level</strong> with <code>/effort</code>, and pick a permission mode with Shift+Tab.</li>
  <li><strong>Paste the prompt above</strong>, or one of the remixes below, and watch.</li>
  <li><strong>Run it locally.</strong> For a browser project like this one, run <code>python3 -m http.server</code> in the folder and open <code>http://localhost:8000</code>. Opening <code>index.html</code> straight from disk will not work.</li>
</ol>

Some remixes to start from. I have not run these, so tell me what you get:

```text
Build the same kind of cutaway block during a heavy snowfall at dusk. Snow should settle on roofs and cars, and tyre tracks should form on the road.
```

```text
Show a cutaway of a harbour at sunrise, with a ferry, a fish market and the seabed underneath. Make the water and the boat motion physically believable.
```

```text
Take the city block and add an elevated railway above the street. Add a rush-hour slider that changes how many people and cars there are.
```

```text
Look at your own screenshots from four angles, list the five things that look least realistic, then fix them one at a time and show me before and after.
```

## Bonus: Claude Code wrote this post too

I wanted to practise what I preach, so I asked Claude Code to help write this. Here is that prompt:

<blockquote class="cb-prompt">
<p>Create a new blog post about how Claude was used to create this project. My personal blog address is: https://megatih.github.io . Use can use my locally install 'gh' github cli terminal command which I have authorised with my login credentials. The blog post should be about discovery and finding out new ways on how to use Claude Code. It should highlight the prompts and settings used so that readers of the blog post can follow along and experiment on their own. Make the blog post tone friendly, personable and providing personal tips and guidance to discovery. Include beautiful screenshots with captions. Show me a preview for my comments and approval before posting.</p>
</blockquote>

This time it worked in **plan mode**: it read my blog's existing posts, asked me two questions (where to host the demo, and how I wanted the preview), and wrote a plan. I added one request, to clean up all temporary files once the post was live, and then approved it. The planning ran on Opus 5.5 and the writing on Sonnet 5.5.

Notice the last sentence of the prompt. **Asking to see a preview before anything goes public** is a tiny habit that I recommend to everyone.

## The honest bits

- It is *cinematic*, but not truly photorealistic. People and cars are built from simple shapes.
- It takes around 10 seconds to load on my Mac, mostly while it paints its textures.
- Smoothness depends on your graphics chip. There are High, Balanced and Low settings, and it adjusts resolution if things slow down.
- Rain is subtle in screenshots. It looks better moving.

## Go and have a play

<div class="cb-btns">
  <a class="btn btn-primary btn-lg" href="/cityblock/">Explore the live demo</a>
</div>

Drag to rotate, scroll to zoom, right-drag to pan, and press keys 1 to 4 to jump between views. Try turning on sound, and slow motion while a train is braking.

If you try your own version, I would love to hear about it in the comments: what you asked for, what surprised you, and what went gloriously wrong. That last one is usually where the discovery is.

*Built with [Claude Code](https://claude.com/claude-code) and [three.js](https://threejs.org). Linden Av and its shops are invented.*
