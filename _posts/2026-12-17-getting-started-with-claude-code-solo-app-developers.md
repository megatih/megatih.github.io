---
layout: post
title: "Getting Started with Claude Code: A Guide for Solo App Developers"
subtitle: "Set it up once, learn one daily loop, and remember ten commands"
cover-img: /assets/img/claude-code-start/cover.jpg
thumbnail-img: /assets/img/claude-code-start/thumb.jpg
share-img: /assets/img/claude-code-start/share.jpg
tags: [claude, claude-code, ai, tutorial, productivity]
description: "A beginner's Claude Code tutorial for solo app developers: install it, run the first setup commands, ship a small feature with a simple daily loop, and learn the ten commands worth remembering."
comments: true
---

<p class="cs-lead">Claude Code has more than a hundred commands. You need about ten of them. This guide takes you from installing it to finishing your first small feature, with a routine you can repeat every day.</p>

[Claude Code](https://code.claude.com/docs/en/overview) is an AI coding assistant that works inside your project folder. You describe what you want in plain English. It reads your code, edits files, runs commands and shows you what it did.

When you build apps alone, nobody reviews your code, tests your changes or questions your plan. That is the gap this routine is designed to fill.

**By the end, you will have:**

- Claude Code installed and set up for one project
- one small feature planned, built, tested, reviewed and committed
- a short list of commands to keep beside your keyboard

**You need:**

- macOS 13 or later, Windows 10 (version 1809) or later, or a recent Linux
- [Git](https://git-scm.com/downloads), so you can always undo
- a paid Claude plan or an Anthropic Console account. The free Claude plan does [not include Claude Code](https://code.claude.com/docs/en/setup); see the [current plans](https://claude.com/pricing)
- enough terminal knowledge to open one and move to a folder

Each command ends with a **Pro Tip** box: how experienced users work with it, a hidden gem, and a gotcha to avoid. Skip the boxes on your first read and come back once the basics feel natural.

In a hurry? Jump to the [daily loop](#the-daily-loop), the [top ten commands](#the-top-ten-commands) or the [cheat sheet](#cheat-sheet).

## Step 1: Install it

On **macOS, Linux or WSL**:

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

On **Windows**, in PowerShell:

```powershell
irm https://claude.ai/install.ps1 | iex
```

Then check that it worked:

```bash
claude --version
```

<div class="cs-card cs-see" markdown="1">
**You should see** a version number followed by `(Claude Code)`. If you get "command not found", close the terminal, open a new one and try again.
</div>

## Step 2: Open a project

Claude Code works on the folder you start it in, so always move into your project first.

**If you have an app already**, commit any unfinished work, then run:

```bash
cd path/to/your-app
claude
```

**If you would rather practise first**, make an empty project:

```bash
mkdir habit-tracker && cd habit-tracker
git init
claude
```

The first time, Claude Code opens your browser so you can sign in. Then give it this prompt:

```text
Build a small habit tracker as a web page with plain HTML, CSS and
JavaScript, and no build step. I can add a habit, tick it off for today,
and delete it. Save everything in the browser so it survives a refresh.
When it works, commit it.
```

Open the page in your browser and play with it. This is the app we will improve below. If you are using your own app, swap in a small feature of your own.

<div class="cs-card cs-warn" markdown="1">
**Who approves what?** In current versions, terminal sessions normally start in *auto mode*: Claude gets on with routine work without asking you each time. To approve changes yourself, press **Shift+Tab** to cycle through the [permission modes](https://code.claude.com/docs/en/permission-modes) until you reach *Manual*. That is a good choice while you are learning.
</div>

## Step 3: First setup commands

You type these inside Claude Code, not in your normal shell. A command must be at the start of your message.

### Do these now

**1. `/init` teaches Claude about your project.** It reads your code and writes a `CLAUDE.md` file, which Claude loads at the start of every session. Open the file and edit it. Keep it [under 200 lines](https://code.claude.com/docs/en/memory), and concentrate on things Claude could not work out from the code:

```markdown
- Run the tests with `npm test`. Run one file with `npm test -- habits`.
- Support Safari 17 and later. Do not use newer APIs without asking.
- Dates are stored in UTC and shown in local time.
```

Those are examples, so write your own. A good rule: when you correct Claude about the same thing twice, add it to this file. Commit the file along with your code.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/init</code></p>

- **In the wild:** the Claude Code team [adds a line to `CLAUDE.md`](https://support.claude.com/en/articles/14554000-claude-code-power-user-tips) whenever Claude gets something wrong. You can hand over that job too: end a correction with "Update your CLAUDE.md so you don't make that mistake again."
- **Hidden gem:** put private notes in `CLAUDE.local.md` and add it to `.gitignore`. Use `@docs/api.md` inside either file to pull in another document.
- **Watch out:** `CLAUDE.md` is guidance, not a lock. If something must never happen, use a [hook](https://code.claude.com/docs/en/hooks-guide) or a deny rule in `/permissions`.
</div>

**2. `/statusline` keeps useful information in view.** Describe what you want:

```text
/statusline show model name and context percentage with a progress bar
```

*Context* is Claude's working memory for the conversation. It fills up as you work, so it helps to see it.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/statusline</code></p>

- **Use it like this:** on a Pro, Max or Ultra plan, add your limits: `/statusline show model, git branch, context percentage and how much of my 5-hour limit I have used`. You see a limit coming before it stops you.
- **Hidden gem:** it runs on your computer and uses no tokens. To remove it, run `/statusline delete`.
- **Watch out:** if the line stays blank, check that `jq` is installed, because many status line scripts use it. The usage figure also stays empty until Claude's first reply.
</div>

**3. `/terminal-setup` makes Shift+Enter add a new line.** You only need it in some terminals, including VS Code, Cursor and Zed. Ghostty, iTerm2, Kitty, WezTerm and Warp [already support it](https://code.claude.com/docs/en/terminal-config). **Ctrl+J** adds a new line everywhere.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/terminal-setup</code></p>

- **Use it like this:** for a long prompt, press **Ctrl+G** to write it in your own text editor. Save and close the file, and the text appears in Claude Code.
- **Hidden gem:** half-way through a prompt when you think of something more urgent? **Ctrl+S** puts your draft aside. Press it again on an empty prompt to bring it back.
- **Watch out:** run `/terminal-setup` directly in your terminal, not inside tmux or screen, because it has to change the terminal's own settings.
</div>

### Do these once you have something to work with

**4. `/run-skill-generator` teaches Claude to launch your app.** Run it once per project, as soon as the app builds. It saves the recipe so that `/run` and `/verify` can use it. This matters most for apps with several build steps, a database or a graphical window. A plain web page can skip it.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/run-skill-generator</code></p>

- **Use it like this:** run it on the day you finally get a fiddly build working. The recipe is saved in `.claude/skills/`, so once it is committed, a new computer or a fresh session does not have to work it out again.
- **Hidden gem:** the recipe is an ordinary text file. Open it and add what only you know, such as which simulator or test account to use. Never put passwords in it.
- **Watch out:** run it again whenever your build or launch steps change.
</div>

**5. `/fewer-permission-prompts` cuts down on interruptions.** It looks through your past sessions for safe, read-only commands that you keep approving, then adds them to an allowlist. It needs some history, so come back to it after a few days.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/fewer-permission-prompts</code></p>

- **In the wild:** the Claude Code team [pre-approves common safe commands](https://support.claude.com/en/articles/14554000-claude-code-power-user-tips) and keeps that list in Git, instead of switching permission checks off.
- **Hidden gem:** working alone, you still benefit from committing the list: your laptop and desktop then behave the same way.
- **Watch out:** it writes to `.claude/settings.json`, which is shared with anyone who uses the repository. Read the changes with `/diff` before you commit them.
</div>

## The daily loop

This is the part to remember. Use it for every feature or fix:

<ol class="cs-loop">
  <li><strong>/plan</strong><span>Agree</span></li>
  <li><strong>build</strong><span>Let it work</span></li>
  <li><strong>/diff</strong><span>Read</span></li>
  <li><strong>/verify</strong><span>Test</span></li>
  <li><strong>/code-review</strong><span>Question</span></li>
  <li><strong>commit</strong><span>Save</span></li>
  <li><strong>/clear</strong><span>Reset</span></li>
</ol>

Let's use it to add a streak counter to the habit tracker.

### 1. Plan it with `/plan`

```text
/plan Add a streak counter to each habit. It shows how many days in a
row I have ticked it off. Missing a day resets it to zero. If I have not
ticked today yet, keep yesterday's streak. Tell me how you will test it.
```

Claude looks through the code and proposes an approach before it changes anything. Read the plan, and push back if something is wrong. Changing a sentence now is much cheaper than changing code later.

Notice what the prompt includes: the behaviour, the awkward case (today is not ticked yet) and a request for a test. Compare that with "add streaks", which leaves Claude to guess.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/plan</code></p>

- **In the wild:** Boris Cherny, who created Claude Code, [goes "back and forth with Claude"](https://www.infoq.com/news/2026/01/claude-code-creator-workflow/) until the plan looks right, and only then lets it edit. Others on the team ask [a second Claude to review the plan](https://support.claude.com/en/articles/14554000-claude-code-power-user-tips) "as a staff engineer". When you work alone, that is a cheap way to get a design review.
- **Hidden gem:** when the plan appears, press **Ctrl+G** to open it in your editor and change it directly.
- **Watch out:** pressing **Shift+Tab** while Claude is asking you to approve a plan *approves* it. To leave without approving, press **Esc** first.
</div>

### 2. Build it

Approve the plan and let Claude work. If it heads in the wrong direction, press **Esc** to stop it and explain what you want instead. You do not have to wait for it to finish.

### 3. Read the changes with `/diff`

This shows everything that has changed since your last commit. You do not need to study every line. Ask yourself three questions: did it change files I did not expect, did it delete anything, and could I explain this to someone else? If the answer to the last one is no, ask Claude to explain it.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/diff</code></p>

- **Use it like this:** select a file and use its **ask** button. That attaches the file's changes to your next prompt, so you can simply type "why did this need to change?"
- **Hidden gem:** in the fullscreen view, **Ctrl+X** then **B** switches between this session's changes, all uncommitted changes, and everything on your branch.
- **Watch out:** in the classic view, you can look at one turn at a time, but those turn views only include edits made with Claude's editing tools. Use *Current* to see files changed by shell commands as well.
</div>

### 4. Test it with `/verify`

Claude builds and runs your app to check that the change does what it should, instead of relying on the code looking right. Then try it yourself for a minute. You know how it ought to feel, and Claude does not.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/verify</code></p>

- **In the wild:** Cherny says Claude [tests "every single change"](https://www.infoq.com/news/2026/01/claude-code-creator-workflow/) landed on the Claude Code website in a real browser, using the Claude in Chrome extension. For a web app, you can set that up with `/chrome`.
- **Hidden gem:** when `/verify` has to work out how to launch your app, it can save the steps in `.claude/skills/verify/` for next time. Commit that file.
- **Watch out:** do not assume it has run just because Claude says the work is finished. Ask what it checked, and ask to see the output or a screenshot.
</div>

### 5. Get a second opinion with `/code-review`

This looks for bugs in your current changes. Add `--fix` if you want Claude to apply what it finds. The review counts towards your plan's usage like any other work, so for a small change `/code-review low` is enough.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/code-review</code></p>

- **Use it like this:** give it a target. `/code-review src/auth` checks one folder, and `/code-review main...my-feature` checks a whole branch before you merge it.
- **Hidden gem:** in the terminal, the review runs in the background with its own context. It is not attached to the decisions made in your conversation, and you can carry on working.
- **Watch out:** with no target, it covers uncommitted changes to files Git already *tracks*. Run `git add` on new files first. It also remembers the last level you typed, so one `/code-review max` makes later reviews bigger too.
</div>

### 6. Commit

There is no special command to learn. Just ask:

```text
Commit this with a clear message.
```

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: committing</p>

- **In the wild:** Anthropic's data science team [treats mid-sized refactoring like a slot machine](https://www-cdn.anthropic.com/58284b19e702b49db9302d5b6f135ad8871e7658.pdf). They save their state, let Claude work for 30 minutes, then either accept the result or start again, rather than wrestling with corrections.
- **Hidden gem:** type `!` before a shell command, such as `! git status`, to run it without leaving Claude Code. Claude sees the output too.
- **Watch out:** check what is being committed. Keep `.env` files and API keys in `.gitignore` from day one.
</div>

### 7. Start fresh with `/clear`

Old conversation takes up context and can distract Claude from the next task. Clearing it does not touch your code, and you can return to the old conversation with `/resume`.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/clear</code></p>

- **In the wild:** Thariq Shihipar, who works on Claude Code, gives [this rule of thumb](https://claude.com/blog/using-claude-code-session-management-and-1m-context): "when you start a new task, you should also start a new session."
- **Hidden gem:** name the conversation as you leave it: `/clear streak-counter`. It is then easy to find with `/resume`.
- **Watch out:** anything you only said in the conversation is gone from Claude's view. Before clearing, ask it to write unfinished work to a file such as `NOTES.md`, or put lasting rules in `CLAUDE.md`.
</div>

<div class="cs-card cs-see" markdown="1">
**You should now have** a working streak counter, a commit you understand, and an empty conversation ready for the next job. That is the whole routine.
</div>

## The top ten commands

You have just used half of these. The order is my own suggestion for solo developers, not an official ranking.

<table class="cs-table cs-when">
  <thead>
    <tr><th scope="col">Command</th><th scope="col">Reach for it when…</th></tr>
  </thead>
  <tbody>
    <tr><td>1. <code>/plan</code></td><td>the change touches more than one file, or you are not sure how to do it</td></tr>
    <tr><td>2. <code>/clear</code></td><td>you finish one task and start another</td></tr>
    <tr><td>3. <code>/rewind</code></td><td>Claude went the wrong way and you want to go back. Pressing <strong>Esc</strong> twice on an empty prompt also opens it</td></tr>
    <tr><td>4. <code>/code-review</code></td><td>you are about to commit something that matters</td></tr>
    <tr><td>5. <code>/verify</code></td><td>Claude says “done” and you want proof</td></tr>
    <tr><td>6. <code>/diff</code></td><td>you want to see exactly what changed</td></tr>
    <tr><td>7. <code>/permissions</code></td><td>you want to always allow a safe command, or block a risky one</td></tr>
    <tr><td>8. <code>/context</code></td><td>Claude seems forgetful, and you want to see what is filling its memory</td></tr>
    <tr><td>9. <code>/btw</code></td><td>you have a quick side question and do not want it added to the conversation</td></tr>
    <tr><td>10. <code>/resume</code></td><td>you want to pick up an earlier conversation</td></tr>
  </tbody>
</table>

Here are the five you have not used yet.

### `/rewind`: go back and try again

Choose an earlier message, then restore the code, the conversation or both. It is the fastest way out of a wrong turn.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/rewind</code></p>

- **In the wild:** Shihipar says rewinding is ["often the better approach to correction"](https://claude.com/blog/using-claude-code-session-management-and-1m-context). Instead of typing "that didn't work", go back to just before the mistake and add what you learned: "Don't use approach A, the foo module doesn't expose that—go straight to B."
- **Hidden gem:** the same menu has *Summarize from here*, which shrinks a long detour but keeps the rest of the conversation.
- **Watch out:** it is not a replacement for Git. It [can miss changes](https://code.claude.com/docs/en/checkpointing) that were not made with Claude's editing tools, such as files changed only by a shell command. Commit before anything risky.
</div>

### `/permissions`: decide what runs without asking

Add rules to allow, ask about or block particular actions. For example, allow `Bash(npm run test *)` and deny `Read(./.env)`.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/permissions</code></p>

- **Use it like this:** allow the commands you run all day (test, build, lint), and deny the ones you would regret, such as `Bash(git push *)`.
- **Hidden gem:** did auto mode block something you wanted? Open the **Recently blocked** tab, select it and press **r** so that Claude can try again.
- **Watch out:** deny always beats allow, so a broad deny cannot have exceptions. Denying `Read(./.env)` does not stop a script from opening the file either, so keep real production secrets out of your project folder.
</div>

### `/context`: see what is filling the memory

It draws a grid of what is using Claude's context, and suggests what to trim.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/context</code></p>

- **In the wild:** developer Guillaume Billey finds that Claude [starts to become less accurate](https://marmelab.com/blog/2026/05/12/claude-code-hidden-commands.html) at around 200,000 tokens. That is one person's experience, not an official limit, but it is a good reason to look before you blame the model.
- **Hidden gem:** `/context all` lists every item, including which `CLAUDE.md` files were loaded. Check it first when Claude ignores your rules.
- **Watch out:** connected tools (MCP servers) and skills can use context before you type anything. Turn off the ones you do not need in `/mcp` and `/skills`.
</div>

### `/btw`: ask without interrupting

Ask a quick question, even while Claude is working. The answer appears separately and stays out of the conversation:

```text
/btw what does "debounce" mean in that function?
```

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/btw</code></p>

- **In the wild:** Billey uses [`/btw` for short questions and `/branch` for longer discussions](https://marmelab.com/blog/2026/05/12/claude-code-hidden-commands.html). `/branch` copies the conversation so you can explore an idea and leave the original as it was.
- **Hidden gem:** in the answer panel, press **c** to copy the answer, or **f** to turn the question into a background task that can use tools.
- **Watch out:** it only knows what is already in the conversation. It cannot open files or search the web.
</div>

### `/resume`: pick up where you left off

Choose an earlier conversation from a list. To reopen the latest one from your shell, run `claude --continue`.

<div class="cs-card cs-tip" markdown="1">
<p class="cs-tip-title">Pro Tip: <code>/resume</code></p>

- **Use it like this:** name your work when you start it, with `claude -n streak-counter`. Days later, `claude --resume streak-counter` takes you straight back.
- **Hidden gem:** in the list, **Space** previews a conversation, **Ctrl+R** renames it and **Ctrl+A** shows all your projects. You can also paste a pull request link to find the session that created it.
- **Watch out:** do not open the same conversation in two terminals, because both write to the same history. To work from a copy, add `--fork-session`.
</div>

## Four habits that make the difference

**Give Claude a way to check itself.** "Run the tests and keep going until they pass" gets better results than "make sure it works". A test, a build or a screenshot all count.

**Be specific.** Say what is wrong, where to look and what finished looks like:

| Instead of | Try |
|---|---|
| "Fix the date bug" | "Ticking a habit after 11pm marks it for tomorrow. Look at how we store dates. Write a failing test first, then fix it." |
| "Make it look better" | "Increase the spacing between habits, and make the tick button at least 44 pixels tall." |
{: .cs-table .cs-try}

**After two failed corrections, start again.** Run `/clear` and write a better first prompt using what you learned. A conversation full of failed attempts tends to produce another one.

**Work in small pieces.** If you cannot review the diff comfortably, the task was too big. You are still the one who has to support this app.

## When something goes wrong

| Problem | Try this |
|---|---|
| `claude` is not found after installing | Open a new terminal window. If that fails, see the [setup guide](https://code.claude.com/docs/en/setup) |
| It is doing the wrong thing | Press **Esc**, then correct it, or go back with `/rewind` |
| It ignores your project rules | Run `/context all` and check that `CLAUDE.md` is listed under memory files. If it is long, shorten it |
| It forgets things in a long session | Use `/compact` to summarise and carry on, or `/clear` to start again |
| `/verify` cannot start your app | Run `/run-skill-generator`, or tell Claude the exact steps you use |
| You are reaching your usage limit | Run `/usage` to see what is using it |
| Something else is broken | Run `/doctor` |
{: .cs-table}

## Cheat sheet

```text
FIRST SETUP
  /init                      describe the project in CLAUDE.md
  /statusline                show model and context
  /terminal-setup            fix Shift+Enter, if needed
  /run-skill-generator       teach Claude to launch your app
  /fewer-permission-prompts  after a few days of use

DAILY LOOP
  /plan > build > /diff > /verify > /code-review > commit > /clear

TOP TEN
  /plan    /clear    /rewind       /code-review    /verify
  /diff    /context  /permissions  /btw            /resume

KEYS
  Esc          stop Claude
  Esc Esc      open rewind (on an empty prompt)
  Shift+Tab    change permission mode
  Ctrl+J       new line
  Ctrl+G       write the prompt (or edit the plan) in your editor
  Ctrl+S       put a draft aside, then bring it back
```

## Your next step

Choose one small thing you have been putting off in your own app, and take it once around the loop. One real feature will teach you more than reading about another fifty commands.

When you are ready for more:

- Run `/powerup` for short interactive lessons inside Claude Code
- Read the official [best practices](https://code.claude.com/docs/en/best-practices) and the [full command list](https://code.claude.com/docs/en/commands)
- See what happens with a far more ambitious prompt in [One Prompt, One City Block](/2026-12-12-discovering-claude-code-city-block/)

If you get stuck, or have a command that deserves a place in the top ten, tell me in the comments.

*Checked against Claude Code 2.1.351 and its official documentation on 17 December 2026. Examples marked "In the wild" link to where they were published. Claude Code changes quickly, so if something looks different, run `/help` or `/changelog`.*

<style>
  .cs-lead { font-size: 1.35rem; line-height: 1.5; font-weight: 500; margin: .5rem 0 1.5rem; }
  .cs-card { border: 1px solid rgba(127,127,127,.4); border-radius: 12px; padding: 1rem 1.25rem; margin: 1.25rem 0; background: rgba(127,127,127,.08); }
  .cs-card > :last-child { margin-bottom: 0; }
  .cs-tip { border-left: 5px solid #bd93f9; border-radius: 0 12px 12px 0; background: rgba(189,147,249,.09); font-size: .95rem; }
  .cs-tip .cs-tip-title { margin: 0 0 .5rem; font-family: 'Open Sans', Helvetica, Arial, sans-serif; font-weight: 700; color: #d6bcfa; }
  .cs-tip ul { list-style: none; padding: 0; margin: 0; }
  .cs-tip li { margin: 0 0 .55rem; }
  .cs-tip li:last-child { margin-bottom: 0; }
  .cs-see { border-left: 5px solid #50fa7b; border-radius: 0 12px 12px 0; }
  .cs-warn { border-left: 5px solid #ffb86c; border-radius: 0 12px 12px 0; }
  .blog-post h2 { margin-top: 2.5rem; }
  .blog-post h3 { margin-top: 2rem; }
  .cs-loop { list-style: none; display: grid; grid-template-columns: 1fr 1fr 1fr 1fr 1.35fr 1fr 1fr; gap: .4rem; padding: 0; margin: 1.5rem 0; }
  .cs-loop li { border: 1px solid rgba(139,233,253,.5); border-radius: 12px; padding: .7rem .2rem; text-align: center; background: rgba(139,233,253,.07); }
  .cs-loop strong { display: block; font-family: Menlo, Consolas, monospace; font-size: .82rem; color: #8be9fd; white-space: nowrap; }
  .cs-loop span { display: block; font-size: .85rem; margin-top: .2rem; }
  table.cs-table { display: table; width: 100%; border: 0; border-collapse: collapse; margin: 1.25rem 0; font-size: .95rem; }
  table.cs-table tr, table.cs-table th, table.cs-table td { background: transparent !important; color: inherit; }
  table.cs-table tr { border: 0; }
  table.cs-table th, table.cs-table td { padding: .65rem .6rem; text-align: left; vertical-align: top; border: 0; border-bottom: 1px solid rgba(127,127,127,.4); }
  table.cs-table td:first-child { white-space: nowrap; }
  @media (max-width: 767px) {
    .cs-loop { grid-template-columns: 1fr; }
    .cs-loop li { display: flex; justify-content: space-between; align-items: baseline; padding: .5rem 1rem; }
    .cs-loop strong { font-size: .95rem; }
  }
  @media (max-width: 600px) {
    table.cs-when td:nth-child(2)::before { content: "When "; }
    table.cs-table td:first-child { font-weight: 700; }
    table.cs-try td:first-child::before { content: "Instead of: "; }
    table.cs-try td:nth-child(2)::before { content: "Try: "; font-weight: 700; }
    table.cs-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    table.cs-table, table.cs-table tbody, table.cs-table tr, table.cs-table td { display: block; width: 100%; }
    table.cs-table tr { border-bottom: 1px solid rgba(127,127,127,.4); padding: .7rem 0; }
    table.cs-table td { border: 0; padding: .1rem 0; }
    table.cs-table td:first-child { white-space: normal; }
  }
  .blog-post :not(pre) > code { background: #1b1d27; color: #ffb3dd; border: 1px solid rgba(127,127,127,.3); overflow-wrap: anywhere; }
  .blog-post pre.highlight, .blog-post pre { background: #1b1d27 !important; border: 1px solid rgba(127,127,127,.4); border-radius: 10px; padding: 1rem; white-space: pre-wrap; overflow-wrap: anywhere; }
  .blog-post pre code, .blog-post pre code span { color: #f8f8f2 !important; background: transparent !important; border: 0; }
  .blog-post div.highlighter-rouge { margin-bottom: 1rem; }
  .intro-header.big-img .post-heading { background: rgba(16,17,26,.9); border-radius: 12px; padding: 1.25rem 1.5rem; margin: 3rem 0; }
</style>
