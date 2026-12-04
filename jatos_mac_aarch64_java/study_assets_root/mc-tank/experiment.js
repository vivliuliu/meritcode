// =====================================================================
// Math Piggy Bank Game - jsPsych experiment
// Intro + examples -> 3 comprehension checks -> math/video choice loop
// =====================================================================

// ---------- Media (stored in the stimuli folder) ----------
const ACTIVITY_PIC = 'stimuli/activity-pic.png';
const MATTER_PIC = 'stimuli/matter-pic.png';
const ANIMAL_VID = 'stimuli/animal-vid.mp4';   // shown in the intro example
const ANIMAL_VID2 = 'stimuli/animal-vid2.mp4';  // shown if they choose Video during the game

// ---------- Questions 21-40 from the Math Assessment ----------
const questions = [
  { id: 21, text: '6 - 4 = ____', answer: 2 },
  { id: 22, text: '7 - 4 = ____', answer: 3 },
  { id: 23, text: '9 - 4 = ____', answer: 5 },
  { id: 24, text: '5 - 4 = ____', answer: 1 },
  { id: 25, text: '10 - 6 = ____', answer: 4 },
  { id: 26, text: '9 - 6 = ____', answer: 3 },
  { id: 27, text: '4 - 3 = ____', answer: 1 },
  { id: 28, text: '8 - 6 = ____', answer: 2 },
  { id: 29, text: '8 - 7 = ____', answer: 1 },
  { id: 30, text: '6 - 3 = ____', answer: 3 },
  { id: 31, text: '10 - 7 = ____', answer: 3 },
  { id: 32, text: '9 - 7 = ____', answer: 2 },
  { id: 33, text: '2 + ____ = 7', answer: 5 },
  { id: 34, text: '3 + ____ = 8', answer: 5 },
  { id: 35, text: '1 + ____ = 8', answer: 7 },
  { id: 36, text: '2 + ____ = 10', answer: 8 },
  { id: 37, text: '4 + ____ = 6', answer: 2 },
  { id: 38, text: '____ + 3 = 9', answer: 6 },
  { id: 39, text: '____ + 3 = 8', answer: 5 },
  { id: 40, text: '____ + 6 = 10', answer: 4 }
];
const TOTAL = questions.length;
let correctCount = 0;
let videoChosen = false;
let dataSaved = false;

// ---------- Piggy bank helpers ----------
function dropCoin() {
  const area = document.getElementById('coin-area');
  const coin = document.createElement('div');
  coin.className = 'coin';
  area.appendChild(coin);
  coin.addEventListener('animationend', () => {
    coin.remove();
    document.getElementById('coin-count').textContent = correctCount;
  });
}

function saveData() {
  if (dataSaved) return;
  dataSaved = true;

  if (typeof jatos === 'undefined') {
    // Not running on JATOS (e.g. testing locally): fall back to a CSV download
    jsPsych.data.get().localSave('csv', 'math_piggy_data.csv');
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
      jsPsych.data.get().localSave('csv', 'math_piggy_data_BACKUP.csv');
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
      In this activity, you can solve math problems to help people who need it.
      The more problems you solve, the more money we will give to help them.<br><br>
      You get to choose how many problems you want to solve. Each turn, you can pick between two options:
      you can solve a math problem, OR you can watch a funny animal video!
    </div>`,
  choices: ['Next'],
  button_html: BTN,
  data: { trial_part: 'intro', page: 1 }
});

// Example choice page. enabledIdx = the only button the experimenter can click (0 = Math, 1 = Video)
function exampleChoicePage(enabledIdx, introText, pageId) {
  return {
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr small">
        <b>Do you want to solve a problem or watch a funny animal video?</b><br><br>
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
  '2_choice_math'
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

// Page 6: why it matters
timeline.push({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="instr small">
      The choices you make in this activity really matter and can really affect people in the world.<br><br>
      Every time you solve a math problem correctly, we will give money that helps people in need.<br><br>
      A charity is an organization that helps people, like by giving them food, water, and clothes,
      keeping them safe and protected, or helping them get other things they need.<br>
      <img class="intro-img" src="${MATTER_PIC}" alt=""><br>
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
  `What will you have to do in this activity?`,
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
  `That's right! Your choice to do math problems matters in the real world. Every time you solve a problem, we'll donate to a real charity that helps people in need.`,
  `Actually, your choice to do math problems matters in the real world. Every time you solve a problem, we'll donate to a real charity that helps people in need. Let's try again!`,
  `Actually, your choice to do math problems matters in the real world. Every time you solve a problem, we'll donate to a real charity that helps people in need. Let's move on!`
));

// ---------- Game instructions ----------
timeline.push({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="instr">
      Great! Now that you understand the activity, let's get started!<br><br>
      Every time you get one right, a coin goes into the piggy bank!
    </div>`,
  choices: [`Let's go!`],
  button_html: BTN,
  on_finish: () => {
    document.getElementById('piggy-panel').classList.remove('hidden');
  }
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
      if (d.correct) {
        correctCount++;
        dropCoin(); // correct -> coin goes in; wrong -> nothing happens
      }
    }
  };

  const choiceTrial = {
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr">Do you want to solve a problem or watch a funny animal video?</div>`,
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
    conditional_function: () => !videoChosen,
    timeline: isLast ? [mathTrial] : [mathTrial, choiceTrial]
  });
});

// Finished all 20 questions (only if they never chose Video)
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
      on_start: () => {
        document.getElementById('piggy-panel').classList.add('hidden');
      },
      on_load: () => {
        const v = document.getElementById('animal-video');
        v.addEventListener('ended', () => jsPsych.finishTrial());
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

if (typeof jatos !== 'undefined') {
  jatos.onLoad(() => jsPsych.run(timeline));
} else {
  // Local testing without JATOS
  jsPsych.run(timeline);
}