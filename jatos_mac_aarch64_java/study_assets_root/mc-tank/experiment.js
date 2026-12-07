// =====================================================================
// Math Game - jsPsych experiment
// Intro + examples -> 3 comprehension checks -> math/video choice loop
// =====================================================================

// ---------- Media (stored in the stimuli folder) ----------
const ACTIVITY_PIC = 'stimuli/activity-pic.png';
const MATTER_PIC = 'stimuli/matter-pic.png';
const ANIMAL_VID = 'stimuli/animal-vid.mp4';   // shown in the intro example
const ANIMAL_VID2 = 'stimuli/animal-vid2.mp4';  // shown if they choose Video during the game

// ---------- Questions 21-40 from the Math Assessment ----------
// ---------- Two-step math problems ----------
// 1-3: all addition | 4-6: all subtraction | 7-20: mixed
const questions = [
  // Addition only
  { id: 1, text: '3 + 2 + 4 = ____', answer: 9 },
  { id: 2, text: '5 + 4 + 1 = ____', answer: 10 },
  { id: 3, text: '2 + 6 + 3 = ____', answer: 11 },

  // Subtraction only
  { id: 4, text: '8 - 3 - 2 = ____', answer: 3 },
  { id: 5, text: '10 - 4 - 3 = ____', answer: 3 },
  { id: 6, text: '9 - 3 - 4 = ____', answer: 2 },

  // Mixed addition and subtraction
  { id: 7, text: '9 - 4 + 3 = ____', answer: 8 },
  { id: 8, text: '6 + 3 - 2 = ____', answer: 7 },
  { id: 9, text: '7 - 2 + 4 = ____', answer: 9 },
  { id: 10, text: '4 + 5 - 3 = ____', answer: 6 },
  { id: 11, text: '9 - 5 + 6 = ____', answer: 10 },
  { id: 12, text: '8 + 2 - 5 = ____', answer: 5 },
  { id: 13, text: '12 - 5 + 2 = ____', answer: 9 },
  { id: 14, text: '7 + 3 - 4 = ____', answer: 6 },
  { id: 15, text: '5 + 6 - 4 = ____', answer: 7 },
  { id: 16, text: '11 - 4 + 5 = ____', answer: 12 },
  { id: 17, text: '8 + 5 - 6 = ____', answer: 7 },
  { id: 18, text: '10 - 6 + 4 = ____', answer: 8 },
  { id: 19, text: '6 + 7 - 5 = ____', answer: 8 },
  { id: 20, text: '14 - 6 + 3 = ____', answer: 11 }
];
const TOTAL = questions.length;
let correctCount = 0;
let videoChosen = false;
let dataSaved = false;

// ---------- Save data ----------
function saveData() {
  if (dataSaved) return;
  dataSaved = true;

  if (typeof jatos === 'undefined') {
    // Not running on JATOS (e.g. testing locally): fall back to a CSV download
    jsPsych.data.get().localSave('csv', 'math_game_data.csv');
    return;
  }

  // Upload everything collected so far to the JATOS server
  const resultData = jsPsych.data.get().json();
  jatos.submitResultData(resultData)
    .then(() => {
      setTimeout(() => jatos.endStudy(), 4000);
    })
    .catch((err) => {
      console.error('Failed to upload data to JATOS:', err);
      jsPsych.data.get().localSave('csv', 'math_game_data_BACKUP.csv');
    });
}

// ---------- jsPsych setup ----------
const jsPsych = initJsPsych({ display_element: 'jspsych-target' });
const timeline = [];

const BTN = '<button class="big-btn">%choice%</button>';
const OPTION_BTN = '<button class="big-btn option-btn">%choice%</button>';

// Subject ID
timeline.push({
  type: jsPsychSurveyHtmlForm,
  preamble: '<div class="q-count">Welcome!</div>',
  html: '<p style="font-size:24px">Subject ID: <input name="subject_id" type="text" required style="font-size:24px"></p>',
  button_label: 'Start',
  on_finish: (d) => {
    jsPsych.data.addProperties({ subject_id: d.response.subject_id });
  }
});

// ---------- Intro pages ----------
// Page 1
timeline.push({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="instr small">
      Now, I have another short activity for you!<br>
      <img class="intro-img" src="${ACTIVITY_PIC}" alt=""><br>
      In this activity, you can choose between two things: solving math problems,
      or watching a funny animal video.
    </div>`,
  choices: ['Next'],
  button_html: BTN,
  data: { trial_part: 'intro', page: 1 }
});

// Example choice page. enabledIdx = the only button the experimenter can click (0 = Math, 1 = Video)
function exampleChoicePage(enabledIdx, introText, pageId, headerText = '') {
  return {
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr small">
        ${headerText ? headerText + '<br><br>' : ''}
        <b>Do you want to solve a math problem or watch a funny animal video?</b><br><br>
        ${introText}
      </div>`,
    choices: ['Math', 'Video'],
    button_html: OPTION_BTN,
    data: { trial_part: 'example', page: pageId },
    on_load: () => {
      // Grey out and block the button the experimenter should NOT click
      document.querySelectorAll('.jspsych-html-button-response-button').forEach((w, i) => {
        if (i !== enabledIdx) {
          w.style.pointerEvents = 'none';
          w.style.opacity = '0.35';
        }
      });
    }
  };
}

// Page 2: example choice, experimenter clicks Math
timeline.push(exampleChoicePage(
  0,
  `If you choose to solve a math problem...`,
  '2_choice_math',
  `Here's what you will see in the activity:`
));

// Page 3: example math question
timeline.push({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="instr small">
      You will see a math question like this one:
      <div class="q-box" style="box-shadow:none; padding:20px 0 0;">
        <div class="q-text">5 + 12 = ____</div>
      </div>
    </div>`,
  choices: ['Next'],
  button_html: BTN,
  data: { trial_part: 'example', page: '3_example_math' }
});

// Page 4: same choice page, experimenter clicks Video
timeline.push(exampleChoicePage(1, `But if you choose to watch a funny animal video...`, '4_choice_video'));

// Page 5: example video
timeline.push({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="instr small">
      You get to see something like this!<br><br>
      <video id="example-video" class="animal-video" playsinline src="${ANIMAL_VID}"></video>
    </div>`,
  choices: ['Next'],
  button_html: BTN,
  data: { trial_part: 'example', page: '5_example_video' },
  on_load: () => {
    const v = document.getElementById('example-video');
    v.play().catch(() => { v.controls = true; });
  }
});

// ---------- Preference questions ----------
function preferenceTrial(itemId, prompt, choices) {
  return {
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr">${prompt}</div>`,
    choices: choices,
    button_html: OPTION_BTN,
    data: { trial_part: 'preference', item: itemId },
    on_finish: (d) => {
      d.chosen_option = choices[d.response];
    }
  };
}

const LIKE_CHOICES = ['Not at all', 'A little bit', 'A lot'];

timeline.push(preferenceTrial(
  'like_math',
  'How much do you like solving math problems?',
  LIKE_CHOICES
));

timeline.push(preferenceTrial(
  'like_video',
  'How much do you like watching funny animal videos?',
  LIKE_CHOICES
));

timeline.push(preferenceTrial(
  'prefer_more',
  'What do you like to do more, solving math problems or watching funny animal videos?',
  ['Solving math problems', 'Watching funny animal videos']
));

// Page 6: why it matters
timeline.push({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="instr small">
      In this activity, when you solve math problems you can also help people in need.
      Every time you solve a math problem correctly, we will give money that helps people in need.<br>
      <img class="intro-img" src="${MATTER_PIC}" alt=""><br>
      The choices you make in this activity really matter and can really affect people in the world.<br><br>
      Once you pick the video, you won't need to solve any more math problems.
    </div>`,
  choices: ['Next'],
  button_html: BTN,
  data: { trial_part: 'intro', page: 6 }
});

// Page 7: before comprehension checks
timeline.push({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="instr small">That was a lot to learn! Let's make sure you understand everything so far.
    I'm going to ask you a few questions before we start.</div>`,
  choices: ['Next'],
  button_html: BTN,
  data: { trial_part: 'intro', page: 7 }
});

// ---------- Comprehension checks ----------
// Up to 2 attempts. Right on attempt 1 or 2 -> "That's right" page.
// Wrong on attempt 1 -> "Let's try again" page (with the question).
// Wrong on attempt 2 -> "Let's move on" page.
function makeCompCheck(checkId, prompt, choices, correctIdx, rightMsg, retryMsg, failMsg) {
  let attempts = 0;
  let passed = false;

  const askTrial = (attemptNum, text) => ({
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr">${text}</div>`,
    choices: choices,
    button_html: OPTION_BTN,
    data: { trial_part: 'comp_check', check: checkId, attempt: attemptNum },
    on_finish: (d) => {
      attempts = attemptNum;
      passed = (d.response === correctIdx);
      d.correct = passed;
      d.chosen_option = choices[d.response];
    }
  });

  const msgTrial = (textFn) => ({
    type: jsPsychHtmlButtonResponse,
    stimulus: () => `<div class="instr">${textFn()}</div>`,
    choices: ['Next'],
    button_html: BTN,
    data: { trial_part: 'comp_feedback', check: checkId }
  });

  return [
    askTrial(1, prompt),
    {
      conditional_function: () => attempts === 1 && passed,
      timeline: [msgTrial(() => rightMsg)]
    },
    {
      conditional_function: () => attempts === 1 && !passed,
      timeline: [askTrial(2, `${retryMsg}<br><br>${prompt}`)]
    },
    {
      conditional_function: () => attempts === 2,
      timeline: [msgTrial(() => passed ? rightMsg : failMsg)]
    }
  ];
}

// Check 1
timeline.push(...makeCompCheck(
  1,
  `What can you do in this activity to help people?`,
  ['Solve math problems', 'Spend tokens', 'Do jumping jacks'],
  0,
  `That's right! In this activity, you will need to solve math problems.`,
  `Actually, in this activity, you will need to solve math problems. Let's try again.`,
  `Actually, in this activity, you will need to solve math problems. Let's move on!`
));

// Check 2
timeline.push(...makeCompCheck(
  2,
  `If you don't want to solve math problems, what can you do instead?`,
  ['Earn money', 'Watch funny animal videos', 'Nothing'],
  1,
  `That's right! You will choose between solving math problems for people in need and watching funny animal videos.`,
  `Actually, you will choose between solving math problems for people in need and watching funny animal videos. Let's try again.`,
  `Actually, you will choose between solving math problems for people in need and watching funny animal videos. Let's move on!`
));

// Check 3
timeline.push(...makeCompCheck(
  3,
  `Do your choices about doing math problems matter in the real world?`,
  ['Yes', 'No'],
  0,
  `That's right! Your choice to do math problems matters in the real world. Every time you solve a problem, we'll donate to help people in need.`,
  `Actually, your choice to do math problems matters in the real world. Every time you solve a problem, we'll donate to a help people in need. Let's try again!`,
  `Actually, your choice to do math problems matters in the real world. Every time you solve a problem, we'll donate to help people in need. Let's move on!`
));

// ---------- Game instructions ----------
timeline.push({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="instr">
      Great! Now that you understand the activity, let's get started!
    </div>`,
  choices: [`Let's go!`],
  button_html: BTN
});

// ---------- Math trial + choice trial for each question ----------
questions.forEach((q, i) => {
  const mathTrial = {
    type: jsPsychSurveyHtmlForm,
    html: `<div class="q-box">
             <div class="q-count">Question ${i + 1} of ${TOTAL}</div>
             <div class="q-text">${q.text}</div>
             <input class="q-input" name="answer" type="text" inputmode="numeric"
                    pattern="[0-9]*" autocomplete="off" required>
           </div>`,
    button_label: 'Done',
    autofocus: 'answer',
    data: { trial_part: 'math', question_id: q.id, question: q.text },
    on_finish: (d) => {
      const given = parseInt(String(d.response.answer).trim(), 10);
      d.correct_answer = q.answer;
      d.given_answer = given;
      d.correct = (given === q.answer);
      if (d.correct) correctCount++;
    }
  };

  const choiceTrial = {
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr">Do you want to solve a math problem or watch a funny animal video?</div>`,
    choices: ['Math', 'Video'],
    button_html: OPTION_BTN,
    data: { trial_part: 'choice', after_question_id: q.id },
    on_finish: (d) => {
      d.choice = ['Math', 'Video'][d.response];
      if (d.choice === 'Video') videoChosen = true;
    }
  };

  // No choice after the last question (there's no next math question)
  const isLast = (i === TOTAL - 1);

  timeline.push({
    // skip everything once Video has been chosen
    conditional_function: () => !videoChosen,
    timeline: isLast ? [mathTrial] : [mathTrial, choiceTrial]
  });
});

// Finished all questions (only if they never chose Video)
timeline.push({
  conditional_function: () => !videoChosen,
  timeline: [
    {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `<div class="instr"><b>All done!</b><br>Great job!</div>`,
      choices: 'NO_KEYS',
      on_start: saveData
    }
  ]
});

// ---------- Video choice: play animal-vid2, then All done ----------
timeline.push({
  conditional_function: () => videoChosen,
  timeline: [
    {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `<video id="animal-video" class="animal-video" autoplay playsinline src="${ANIMAL_VID2}"></video>`,
      choices: 'NO_KEYS',
      data: { trial_part: 'video' },
      on_load: () => {
        const v = document.getElementById('animal-video');
        v.addEventListener('ended', () => jsPsych.finishTrial());
        // If the browser blocks autoplay, show controls so the child can press play
        v.play().catch(() => { v.controls = true; });
      }
    },
    {
      type: jsPsychHtmlKeyboardResponse,
      stimulus: `<div class="instr"><b>All done!</b><br>Great job!</div>`,
      choices: 'NO_KEYS',
      on_start: saveData
    }
  ]
});

// ---------- Run ----------
if (typeof jatos !== 'undefined') {
  jatos.onLoad(() => jsPsych.run(timeline));
} else {
  // Local testing without JATOS
  jsPsych.run(timeline);
}