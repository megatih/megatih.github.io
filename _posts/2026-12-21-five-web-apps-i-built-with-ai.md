---
layout: post
title: "Five web apps I built with AI: Recon Sensors, Nebula Strike, Mihrab, Dicebound and Arcana"
short-title: "Five web apps I built with AI"
subtitle: "Live object detection, a neon space shooter, prayer times, 3D dice and a tarot table"
blurb: "Live object detection, a neon space shooter, prayer times, 3D dice and a tarot table. All five run in your browser."
description: "Meet five free browser apps I built with the help of AI: the Recon Sensors object detector, Nebula Strike, Mihrab prayer times, the Dicebound 3D dice roller and the Arcana tarot table. What each one does and what makes it stand out."
section: apps
world: sky
cover-img: /assets/img/web-apps/share.jpg
share-img: /assets/img/web-apps/share.jpg
poster: /assets/img/posters/web-apps.webp
thumb: /assets/img/posters/web-apps-thumb.webp
framed: true
cta: read and try them
tags: [AI, Web Apps, Game Development, JavaScript, Three.js, Prayer Times, Tarot, Tabletop Games]
---

Not every idea needs to be an App Store app. Some of my favourite projects this year started as "I wonder if a browser can do that?", and with AI helping me write the code, each one became a finished app in days rather than months. Here are five of them. They're all free, they run in a web browser, and none of them asks you to sign up.

<p class="text-center">
  <a class="btn btn-outline-primary" href="#recon-sensors">Recon Sensors</a>
  <a class="btn btn-outline-primary" href="#nebula-strike">Nebula Strike</a>
  <a class="btn btn-outline-primary" href="#mihrab--my-prayer-times">Mihrab</a>
  <a class="btn btn-outline-primary" href="#dicebound">Dicebound</a>
  <a class="btn btn-outline-primary" href="#arcana">Arcana</a>
</p>

## Recon Sensors

**Recon Sensors** points your phone's camera at the world and names what it sees, live. Version 2.1 started out as a spy-film tactical display and has grown into a real instrument panel: boxes and labels appear around objects as you move, with a compass, a tilt gauge, a sound meter, your position and the local weather alongside. All the recognition happens on your own device, so your video never leaves it.

<figure>
  <img src="{{ '/assets/img/web-apps/recon-sensors.webp' | relative_url }}" width="1440" height="810" alt="Recon Sensors 2.1 playing its sample clip: a cat is boxed and labelled CAT 91% under a reticle, beside compass, gyro and audio panels, a detection readout of 30 FPS, and Eco, Balanced and Advanced mode buttons." loading="lazy" decoding="async">
  <figcaption>The built-in sample clip, running on a computer. The Balanced model spots the cat with 91% confidence, about seven times a second.</figcaption>
</figure>

**What makes it stand out**

- **Real object detection in the browser.** Pick how hard it looks: **Eco** knows 80 kinds of everyday object, **Balanced** knows 365 and **Advanced** knows 601. Each model is downloaded once, from 16 to 26 MB, then runs on your phone in the background so the camera stays smooth. A readout shows frames per second, scans per second and how long each scan takes, with a list of what's in view and how sure it is.
- **Instruments that measure.** The compass shows which way the camera faces, with its accuracy and a **Realign** button. The gyro panel draws an artificial horizon with pitch, roll and g-force, and the audio panel draws the microphone's waveform with a true level in dBFS. The status bar shows GPS coordinates, altitude and battery, and a **Scene** reading tracks how bright the picture is.
- **Live outdoor conditions.** If you allow it, it fetches the temperature, humidity, air pressure, air quality (US AQI) and PM2.5 for your area from Open-Meteo. It rounds your position to about a kilometre first, and labels the readings when they get old.
- **Night and thermal looks.** **Night FX** and **Thermal FX** restyle the view, and the app says plainly that they're visual effects. Detection always works on the original picture.
- **Honest about privacy.** Video, microphone audio and your exact location stay on your phone, and nothing is recorded. Each sensor has its own switch, and each permission is asked for only when you tap.

The new look is a calm dark-blue dashboard with cyan highlights in place of the old green-on-black. It works upright or sideways, and in landscape the instruments move into a side column. No camera handy? **Play sample** runs detection on a short clip, and **Open video** runs it on a video from your own device, both with the sensors off. On a computer it works with a webcam too, though the motion instruments need a phone. The app is open source under the AGPL-3.0 licence.

<p><a class="btn btn-primary" href="https://megatih.synology.me/reconsensors/" target="_blank" rel="noopener">Open Recon Sensors ↗</a></p>

## Nebula Strike

**Nebula Strike** is a neon 3D arcade shooter. You fly through a starfield full of glowing nebulae, blast waves of enemies, chain kills for big combos and face a boss every fifth wave. Everything on screen and every sound effect is generated by code. There isn't a single image or audio file in the game.

<figure>
  <img src="{{ '/assets/img/web-apps/nebula-strike.webp' | relative_url }}" width="1440" height="900" alt="A ship with a green shield flies through a purple and teal nebula while neon shockwave rings expand around it. The score reads 1,460 with a combo of times 1.2 on wave 2." loading="lazy" decoding="async">
  <figcaption>Wave 2, with a shield up and a combo building. The rings are explosions.</figcaption>
</figure>

**What makes it stand out**

- **Three kinds of enemy and a two-phase boss.** Drones, fighters that shoot back and mines arrive in growing waves. Every fifth wave brings the **Void Maw**, which fires fans, rings and bursts of bullets and starts charging at you once it's below half health.
- **Combos worth chasing.** Kill again within three seconds to raise your multiplier, all the way to ×5.0 at a 40-kill streak. Clearing a wave adds a bonus.
- **Four power-ups.** Spread Shot, Rapid Fire, an extra Shield (up to three) and the Nova Bomb, which wipes the screen and hits the boss hard.
- **Boost when you dare.** Hold the right mouse button or **Shift** to speed up, widen the view and turn the engines magenta.
- **Made entirely in code.** Three.js draws the 3D scene with a bloom glow, the nebulae are painted on the fly, and the sound effects come from Web Audio.
- **Your best score is saved**, and the game pauses itself when you switch tabs.

Steer with the mouse or **WASD**, hold the mouse button or **Space** to fire, **Esc** pauses and **M** mutes. On a touch screen, it steers towards your finger and fires while you hold.

<p><a class="btn btn-primary" href="https://megatih.synology.me/nebulastrike/" target="_blank" rel="noopener">Play Nebula Strike ↗</a></p>

## Mihrab · My Prayer Times

**Mihrab** shows daily Muslim prayer times for where you are, the direction of the Qibla and a Hijri calendar. What sets it apart is that it doesn't hide the maths. Every time is calculated on your own device, and a built-in guide shows the formulas with your actual numbers in them. If you have an iPhone or iPad, my [My Prayer Times app]({{ '/my-prayer-times/' | relative_url }}) does the same job natively.

<figure>
  <img src="{{ '/assets/img/web-apps/mihrab.webp' | relative_url }}" width="1440" height="900" alt="Mihrab showing Maghrib as the next prayer at 7:10 PM with a countdown, the day's six prayer times in English and Arabic, and a Qibla compass pointing 292.5 degrees west-northwest, 6,974 km to Makkah." loading="lazy" decoding="async">
  <figcaption>Kuala Lumpur with Malaysia's JAKIM convention. The countdown runs to the next prayer.</figcaption>
</figure>

**What makes it stand out**

- **22 regional conventions.** These include Malaysia (JAKIM), Singapore (MUIS), Indonesia (Kemenag), the Muslim World League, Umm al-Qura, ISNA and more, plus custom angles. On **Auto**, it picks the right one for your country.
- **Standard or Hanafi Asr**, chosen for you by country or set by hand.
- **More than the five prayers.** Imsak, sunrise, Duha, midnight and the last third of the night, with minute-by-minute adjustments, elevation and rules for high latitudes and polar regions.
- **A Qibla finder** that gives the bearing and distance to the Kaaba and turns into a live compass on a phone.
- **A Hijri calendar** you can adjust by a day or two to match your local moon sighting. You can download each month as a spreadsheet.
- **Private by design.** The city list is built in, and the app says it plainly: "No coordinates are sent to a lookup service by the app."
- **Install it like an app.** Add it to your home screen and it opens in its own window, without the browser around it.

Prayer reminders play a gentle chime, but only while the page is open. Use your phone's Clock app for an alarm you can rely on, as the app itself suggests.

<p><a class="btn btn-primary" href="https://megatih.synology.me/myprayertimes/" target="_blank" rel="noopener">Open Mihrab ↗</a></p>

## Dicebound

**Dicebound** is a 3D dice roller for tabletop games. Build a pool from a full polyhedral set, flick it across the table and watch the dice tumble, bounce and settle. The result comes from whichever face actually lands on top.

<figure>
  <img src="{{ '/assets/img/web-apps/dicebound.webp' | relative_url }}" width="1440" height="900" alt="Seven teal and gold dice, from a d4 to a d20, on a dark blue star-map table. Below them is a tray of dice buttons, a modifier and a gold Roll Dice button." loading="lazy" decoding="async">
  <figcaption>The High Fantasy table with its full set of dice.</figcaption>
</figure>

**What makes it stand out**

- **Real physics, written from scratch.** The dice are simulated as solid bodies 180 times a second, with no physics library. A die that lands on its edge or on top of another is thrown again automatically.
- **Fair rolls.** Each throw starts from the browser's cryptographic random number generator.
- **Dice notation that players know.** Type `2d6 + 1d8 − 3`, roll with advantage using `2d20kh1`, or roll stats with `4d6kh3`. Dropped dice still show in the breakdown.
- **Ten settings**, each with its own dice, table and quick rolls: High Fantasy, Dark Fantasy, Science Fiction, Cyberpunk, Cosmic Horror, Steampunk, Post-Apocalyptic, Superheroes, Wild West and Urban Fantasy. Quick rolls include "Fireball 8d6" and "Sanity check 1d100".
- **Everything you need at the table.** Up to 24 dice per throw, modifiers, your last 100 rolls, saved rolls with names and clattering dice sounds.

<p><a class="btn btn-primary" href="https://megatih.synology.me/dicebound/" target="_blank" rel="noopener">Roll with Dicebound ↗</a></p>

## Arcana

**Arcana** is a tarot table you can use in your browser. Shuffle and cut the classic 78-card Rider–Waite–Smith deck, deal it into a spread, turn the cards over and read what they mean. Then keep your reading, with your own notes, in a private journal.

<figure>
  <img src="{{ '/assets/img/web-apps/arcana.webp' | relative_url }}" width="1440" height="900" alt="A Three-Card Spread on purple velvet showing The Moon for the past, The Sun for the present and The Star for the future, above a fanned deck. Candles and amethyst crystals sit at the edges." loading="lazy" decoding="async">
  <figcaption>A Three-Card Spread, with the rest of the deck fanned out below.</figcaption>
</figure>

**What makes it stand out**

- **Handle the deck like real cards.** Shuffle three ways (riffle, wash or overhand), cut where you like, fan or stack, deal face up or from the bottom, and turn cards sideways. Reversed cards are optional.
- **12 spreads,** from a single Daily Card to the Celtic Cross, Horseshoe, Moon Cycle and Year Ahead, plus a Free Table. Every position has a prompt to guide you.
- **A full card library.** Each card has upright and reversed keywords and meanings, a description of its imagery and a question to reflect on. You can search by name or meaning and filter by suit.
- **Interpret** puts your spread together into a written reading from the app's built-in meanings. Your cards are never sent to an AI service or anywhere else.
- **A private journal.** Entries stay in your browser, and you can save a reading as a text file.
- **Make the table yours.** Choose from four velvets and four card backs, change the viewing angle and card size, undo and redo, and go full screen.

<p><a class="btn btn-primary" href="https://megatih.synology.me/arcana/" target="_blank" rel="noopener">Open Arcana ↗</a></p>

## Try them and tell me what you think

All five live on my own server and work best in an up-to-date Chrome, Edge, Safari or Firefox. You'll also find them under **play, install, explore** on the [home page]({{ '/#projects' | relative_url }}). If one of them breaks on your device, or you'd like to see a feature added, leave a comment below.
