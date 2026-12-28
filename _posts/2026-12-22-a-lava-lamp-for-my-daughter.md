---
layout: post
title: "A Lava Lamp for My Daughter, Made with Claude Opus 5.6"
share-title: "A 3D Lava Lamp for My Daughter, Built with Claude Code"
short-title: "A lava lamp for my daughter"
subtitle: "We could never find a real one, so I asked Claude Code to build one that runs in the browser"
blurb: "We could never find a real one, so I asked AI to build one. Stir it, heat it, or switch off gravity."
description: "See how a two-sentence prompt became an interactive 3D lava lamp. Try stirring the wax, changing the heat or switching off gravity."
section: games
world: orchid
cover-img: /assets/img/lavalamp/share.jpg
share-img: /assets/img/lavalamp/share.jpg
poster: /assets/img/posters/lavalamp.webp
thumb: /assets/img/posters/lavalamp-thumb.webp
framed: true
cta: read and play
tags: [claude, claude-code, ai, webgl, 3d, physics, simulation, projects]
---

My eldest daughter has always wanted a lava lamp, but they have always been difficult to find where we live. So I wanted to see if I could create one for her instead, using Claude Opus 5.6, the latest Opus model from Anthropic.

It runs in a web browser and fills the whole window. The wax melts, rises, cools and sinks for as long as you leave it on.

<div class="cb-btns">
  <a class="btn btn-primary btn-lg" href="https://megatih.synology.me/lavalamp/" target="_blank" rel="noopener">Switch on the lava lamp ↗</a>
  <a class="btn btn-outline-primary btn-lg" href="#how-to-use-it">How to use it</a>
</div>

## The prompt

I used Claude Code in the terminal, with Claude Opus 5.6 at medium effort. This is everything I asked for:

<blockquote class="cb-prompt">
<p>Create a hyper realistic 3d simulation (with real world physics) of a colorful lava lamp. It should run in the entire full window continuously with lots of options for the user to play around with.</p>
</blockquote>

The result is five small files, about 1,100 lines and 88 KB in total. There are no image files, no 3D models and no libraries. The wood grain, the marble and the brushed metal are all calculated as you watch.

## How it works

**The liquid** is a proper fluid simulation. The bottle is divided into a 3D grid, and each cell keeps track of how fast the liquid is moving and how warm it is. Warm liquid rises, cool liquid sinks, and the flow swirls around the wax.

**The wax** is about 620 particles that pull on each other, which gives it surface tension. Each one has its own temperature. Near the coil it warms up, expands slightly and becomes lighter than the liquid, so it floats. Near the top it cools and sinks again. That small change in density is what drives a real lava lamp too.

**The picture** is ray-traced on your graphics chip. Light bends as it passes through the glass, the bulb glows up through the wax, and the lamp lights the table and the wall behind it.

## Getting the blobs right

The most interesting part was watching Claude work out why the lamp didn't behave like one. It ran the physics without any graphics, measured what the wax was doing and corrected it.

<ol class="cb-steps">
  <li><strong>The wax moved as one big lump.</strong> It all floated up together, then all sank together. Heating it mainly at the centre, as a real coil does, got columns of wax rising instead.</li>
  <li><strong>The liquid kept going cold.</strong> This was a bug: the edges of the grid were being reset to 0 °C at every step, as if the lamp were standing in ice.</li>
  <li><strong>Blobs joined the moment they touched.</strong> In a real lamp, a thin film of liquid keeps two blobs apart until it drains away, so they bump and slide first. Adding that film is what made it start to look like a lava lamp.</li>
  <li><strong>Extreme settings made it explode.</strong> Claude tried 34 combinations of extreme settings and fixed the ones that failed.</li>
</ol>

One thing is deliberately unrealistic. A real lava lamp can take an hour or more to warm up. This one gets going in well under a minute.

## How to use it

Open <a href="https://megatih.synology.me/lavalamp/" target="_blank" rel="noopener">the lava lamp</a> and it starts already warm. **Drag** to look around it, and **scroll or pinch** to zoom. Everything else is in the panel on the right. On a phone, tap **Show controls** first.

<figure class="cb-fig">
  <img src="{{ '/assets/img/lavalamp/controls.webp' | relative_url }}" width="1440" height="900" alt="The lava lamp on a wooden table with the control panel open on the right, showing eight colour themes, colour pickers, sliders and the Look, Stir and Heat buttons." loading="lazy" decoding="async">
  <figcaption>The Sunset theme with the controls open. Scroll the panel for the physics, lamp and view settings.</figcaption>
</figure>

### Change the colours

Pick one of eight themes, choose your own colours, or press **Surprise me** for a random lamp. **Wax colouring** has four modes: one colour, two waxes that never mix, wax that changes colour with heat, and a rainbow.

<div class="cb-pair">
  <figure class="cb-fig">
    <img src="{{ '/assets/img/lavalamp/orchid.webp' | relative_url }}" width="900" height="1100" alt="A brass rocket-shaped lava lamp on a marble table, with separate pink and orange blobs in purple liquid." loading="lazy" decoding="async">
    <figcaption><strong>Orchid</strong>, with two waxes in a brass Rocket lamp on marble.</figcaption>
  </figure>
  <figure class="cb-fig">
    <img src="{{ '/assets/img/lavalamp/prism.webp' | relative_url }}" width="900" height="1100" alt="An hourglass-shaped lava lamp with wax running from yellow-green at the bottom through blue to pink at the top." loading="lazy" decoding="async">
    <figcaption><strong>Prism</strong>, the rainbow theme, in an Hourglass bottle.</figcaption>
  </figure>
</div>

### Play with the wax

- **Stir:** drag across the bottle to push the wax and liquid around.
- **Heat:** press and hold on the bottle to warm the wax in that spot.
- **Shake:** break everything up and watch it settle.
- **Start cold:** begin with a solid lump at the bottom and watch it melt.

### Experiment with the physics

There are sliders for bulb power, time speed, wax amount, surface tension, gravity and more. Here are some to try first:

<table class="cb-table">
  <tbody>
    <tr><td>Lots of small blobs</td><td>Turn <strong>Surface tension</strong> down</td></tr>
    <tr><td>Blobs that bump but rarely join</td><td>Turn <strong>Blob bounciness</strong> up</td></tr>
    <tr><td>A lava lamp in space</td><td>Set <strong>Gravity</strong> to zero, then press <strong>Shake</strong></td></tr>
    <tr><td>See the heat moving</td><td>Turn on <strong>Thermal camera</strong></td></tr>
    <tr><td>Impatient?</td><td>Turn <strong>Time speed</strong> up, to as much as 6×</td></tr>
  </tbody>
</table>

You can also change the bottle, the metal, the table and the room light. **Reset all** puts everything back.

### Leave it running

Press **F** for full screen and **H** to hide the controls, and it becomes a lamp for a spare screen. **Space** pauses it and **S** gives it a shake. Your settings are saved in your browser, so your lamp will be the same next time.

It needs a browser with WebGL 2, which current versions of Chrome, Safari, Edge and Firefox all have. It ran at 60 frames per second in Chrome on my Mac. If it feels slow on your device, set **Quality** to Low.

<p><a class="btn btn-primary" href="https://megatih.synology.me/lavalamp/" target="_blank" rel="noopener">Switch on the lava lamp ↗</a></p>

It isn't quite the same as having one glowing on a bedside table. But this one comes in any colour she likes, and it never gets too hot to touch.
