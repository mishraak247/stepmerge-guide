# StepMerge Guide — clicks to clean how-to steps

![CI](https://github.com/mishraak247/stepmerge-guide/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-green)
![Version](https://img.shields.io/badge/version-0.1.0-blue)

**Record a workflow once. Get a clean step-by-step guide** — not 41 partial
snapshots of your own typing. Local only, no account, no uploads.
English / हिन्दी / मराठी.

**Live demo:** https://mishraak247.github.io/stepmerge-guide/ — simulates a
messy recording and shows the merged guide instantly.

## The problem (evidenced)

Click-to-guide recorders are booming (the category leader alternative,
westpoint-io/mimik, MIT, ~2.8k stars, gained 217 stars in one December day),
but a hands-on test on 20 Dec 2026 found the core flaw: **8 actions became
15 steps, typing split into partial snapshots, a dropdown choice was lost,
iframe clicks were not recorded, and fast typing turned 6 actions into
41 steps.** A guide you must heavily edit is not a guide.

## What StepMerge does differently

The coalescing core is **semantic, not just time-based**:

- Typing bursts in the same field merge into **one step, final value wins**
- `<select>` dropdown choices are **never dropped or merged away**
- Password / OTP / PIN fields are **masked before storage** — clear text
  never leaves the page script
- Focus-clicks are absorbed by the typing that follows; rapid duplicate
  clicks collapse with a count
- Iframe clicks are recorded (`allFrames` injection) and **labelled**
  with their frame instead of vanishing
- Export as Markdown in English, Hindi or Marathi; a noise report shows
  "N raw events → M clean steps"

Creative twist: the **noise report** — every export proves how much editing
it saved you.

## Install (Chrome extension, v0.1.0)

1. Download/clone this repo.
2. Open `chrome://extensions`, enable Developer mode.
3. **Load unpacked** → select the `extension/` folder.
4. Open any page, click the StepMerge icon → **Start recording**, do the
   workflow, reopen the popup → **Export Markdown**.

Permissions are minimal by design: `activeTab`, `scripting`, `storage`.
No host permissions, no always-on content script — recording starts only
when you click, on that tab. This shape is asserted in tests, so permission
creep fails CI.

## Use as a library

```js
import { coalesce, toMarkdown, stats } from "./src/core.mjs";
const steps = coalesce(rawEvents);           // semantic merging
console.log(toMarkdown(steps, { lang: "hi" }));
console.log(stats(rawEvents, steps));        // { rawEvents, steps, noiseRemoved, ratio }
```

## Tests

`npm test` — 8 tests: typing-burst merging, the 6-actions→41-steps failure
reproduced and fixed, dropdown preservation, secret masking, iframe
labelling, a 200-case seeded property test (never invents steps, never
loses a select), i18n parity, and manifest permission minimalism.

## Honest status

v0.1.0. Text steps + Markdown export work today. Screenshots/annotations,
HTML/PDF export, guide editing UI and Chrome Web Store listing are on the
roadmap (see issues). Recording is per-tab and starts on your click;
navigation to a new page needs a fresh Start click in v0.1.

## Roadmap

- Annotated screenshots per step (activeTab capture)
- Edit/reorder steps before export; HTML + PDF export
- Confluence/Notion-friendly export formats
- Chrome Web Store release

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Code of conduct:
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Security: [SECURITY.md](SECURITY.md).

MIT © 2026 Harsh Mishra. Original work inspired by the click-to-guide
category; no code, branding or assets copied from any reference project.
