# jsPsych Experiment — Setup Guide

## Project Structure

```
jspsych-experiment/
├── index.html        ← Open this in browser to run
├── experiment.js     ← All experiment logic lives here
├── style.css         ← Visual styling
└── README.md
```

Audio, pictures, and videos are loaded from `vivliuliu/merit2-stim`.

## Quick Start

1. Make `vivliuliu/merit2-stim` publicly readable. The experiment loads media from its `main` branch.

2. **Serve locally** (required — browsers block local video files):
   - In VS Code: install the **Live Server** extension, right-click `index.html` → *Open with Live Server*
   - Or via terminal: `npx serve .` then open `http://localhost:3000`

3. **During development (no videos yet):** in `experiment.js`, comment out the `jsPsychVideoButtonResponse` block and uncomment the `jsPsychHtmlButtonResponse` placeholder below it.

---

## Conditions

Participants are randomly assigned to one of four treatment conditions and one of three job types:

| Assignment | Values |
|------------|--------|
| Treatment | `moral`, `leader`, `capital`, `difficult` |
| Job type | `T`, `C`, `P` |

Videos are organized by participant gender and job type:

| Job type | Girl folder | Boy folder |
|----------|-------------|------------|
| `T` | `1_GT` | `4_BT` |
| `C` | `2_GC` | `5_BC` |
| `P` | `3_GP` | `6_BP` |

Both assignments are saved in **every row** of the output data.

---

## Comprehension Checks

### Coin Checks (numeric input)
- Character A = **10 coins** (correct answer)
- Character B = **5 coins** (correct answer)
- Wrong → shown error message + asked to try again (infinite retry)

### Multiple-Choice Checks
| Question | Correct Answer |
|----------|----------------|
| Which country cares more about wibbling? | The higher-earning character's country |
| Who earns more coins? | The higher-earning character |

Comprehension checks retry until answered correctly. Job-type-specific checks are not included.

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
