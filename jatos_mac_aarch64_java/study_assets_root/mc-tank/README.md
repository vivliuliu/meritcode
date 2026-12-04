# Math Tank Game (jsPsych)

A child-friendly jsPsych experiment. Children answer math questions 1-20 from the Math Assessment, one at a time. A water tank on the side of the screen fills as they answer correctly. After question 20 the tank breaks and the screen shows:

> **Error! It looks like the tank broke and we can't continue.**

## Files

| File            | Purpose                                                              |
|-----------------|----------------------------------------------------------------------|
| `index.html`    | Page structure; loads jsPsych (CDN), `style.css` and `experiment.js` |
| `experiment.js` | Questions, trial timeline, tank logic, data saving                   |
| `style.css`     | Layout, tank/water animation, break animation, question styling      |
| `README.md`     | This file                                                            |

## How to run

1. Keep all four files in the same folder.
2. Open `index.html` in a modern browser (Chrome, Firefox, Edge, Safari). An internet connection is needed because jsPsych is loaded from a CDN (unpkg).
3. Alternatively, serve the folder locally, e.g. `python3 -m http.server`, then visit `http://localhost:8000`.

## Flow

1. Enter Subject ID
2. Instructions
3. Questions 1-20 (one per screen; type the answer and press Enter or click "Done")
4. Tank fills to the top, shakes, cracks and drains
5. Error message shown; the experiment cannot continue

## Behavior notes

- The tank rises by 1/20 for each **correct** answer; wrong answers do not raise it.
- After question 20 the tank **always** breaks, regardless of score.
- No correct/incorrect feedback is shown in text; the tank is the only cue.

## Data

When the error screen appears, a CSV (`math_tank_data.csv`) is downloaded with one row per question, including:

- `subject_id`
- `question_id`, `question` (e.g. `8 - 3`)
- `given_answer`, `correct_answer`, `correct` (true/false)
- `rt` (response time in ms)

To send data to a server instead, replace the `localSave` call in the final trial's `on_start` in `experiment.js`.

## Customizing

- **Change questions:** edit the `questions` array at the top of `experiment.js`.
- **Change when the tank breaks:** edit the `i < TOTAL - 1` check in the trial's `on_finish`.
- **Change look and feel:** edit `style.css` (tank size, colors, fonts).
- **Break animation timing:** the delay in `breakTank()` (JS) and the transitions on `#tank.broken` (CSS).
