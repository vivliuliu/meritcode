# jsPsych Experiment — Setup Guide

## Project Structure

```
jspsych-experiment/
├── index.html        ← Open this in browser to run
├── experiment.js     ← All experiment logic lives here
├── style.css         ← Visual styling
├── videos/
│   ├── intro_merit.mp4
│   ├── intro_society.mp4
│   └── intro_control.mp4
└── README.md
```

## Quick Start

1. **Use the shared stimuli repo** for all media. The experiment loads video, picture, and audio files from:
   - `https://github.com/vivliuliu/merit2-stim`
   - The script uses the repo's `main` branch via raw GitHub URLs.

2. **Open the experiment locally** (the page itself can be served locally; the media are loaded remotely):
   - In VS Code: install the **Live Server** extension, right-click `index.html` → *Open with Live Server*
   - Or via terminal: `npx serve .` then open `http://localhost:3000`

3. **During development (no videos yet):** in `experiment.js`, comment out the `jsPsychVideoButtonResponse` block and uncomment the `jsPsychHtmlButtonResponse` placeholder below it.

---

## Conditions

Participants are randomly assigned at runtime to one of three conditions:

| Condition | Video | Narrative |
|-----------|-------|-----------|
| `merit`   | `intro_merit.mp4`   | Character A earns more because they work harder |
| `society` | `intro_society.mp4` | Character A earns more due to structural/social reasons |
| `control` | `intro_control.mp4` | No explanation given for the earnings difference |

The assigned condition is saved in **every row** of the output data.

---

## Comprehension Checks

### Coin Check (numeric input)
- Character A = **10 coins** (correct answer)
- Character B = **5 coins** (correct answer)
- Wrong → shown error message + asked to try again (infinite retry)

### Multiple-Choice Check (3 questions, all required)
| Question | Correct Answer |
|----------|----------------|
| Who lives in the country? | Both |
| Who earns more coins? | Character A |
| Who works hard? | Character A |

> **Note:** If the `society` condition implies a different answer for "who works hard," update `MC_CORRECT.who_works` in `experiment.js` around line 145.

Both checks loop until all answers are correct.

---

## Adding Your DVs

In `experiment.js`, find the section marked:

```
// ── YOUR DEPENDENT VARIABLES GO HERE ──
```

Add your DV trials there and include them in the `timeline` array at the bottom. Each trial should have `data: { phase: 'dv_name' }` so it's identifiable in the output.

---

## Data Output

- Data auto-downloads as `experiment_data.csv` when the experiment ends.
- Every row includes: `condition`, `phase`, `rt`, and any custom fields you add via `data: {}`.
- To send data to a server instead, see the commented-out `fetch()` call in the `on_finish` handler at the top of `experiment.js`.

---

## jsPsych Plugins Used

All loaded via CDN in `index.html`:

| Plugin | Used for |
|--------|----------|
| `html-button-response` | Welcome, DV placeholder, end screen |
| `html-keyboard-response` | (available if needed) |
| `survey-multi-choice` | MC comprehension check |
| `video-button-response` | Intro videos |

To add more plugins: find them at https://www.jspsych.org/v8/plugins/
