// ============================================================
//  EXPERIMENT.JS  –  jsPsych 8
//
//  FLOW:
//    1.  Init + condition assignment
//    2.  Welcome
//    3.  Intro video (condition-specific)
//    4.  Coin comprehension check          [retry on fail]
//    5.  Multiple-choice comprehension     [retry on fail]
//    6.  DV: Morality judgement            [always first]
//    7.  DV: Morality open-ended
//    8.  DVs (randomized order):
//          a. Resource Distribution
//          b. Help
//          c. Like (Jane + Flora)
//    9.  DV: Solutions – Free Response     [always last block]
//   10.  DV: Solutions – Good/Bad
//   11.  DV: Solutions – Easy/Hard
//   12.  End screen
// ============================================================


// ============================================================
// 1.  INIT + CONDITION ASSIGNMENT
// ============================================================
const jsPsych = initJsPsych({
  on_finish: function () {
    // Option A – download CSV (good for development)
    jsPsych.data.get().localSave('csv', 'experiment_data.csv');

    // Option B – POST to server (Prolific / SONA etc.)
    // fetch('/save', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(jsPsych.data.get().values()),
    // });
  },
});

const CONDITIONS = ['merit', 'society', 'control'];
const condition = jsPsych.randomization.sampleWithoutReplacement(CONDITIONS, 1)[0];
jsPsych.data.addProperties({ condition }); // written to every row

const VIDEO_MAP = {
  merit: 'videos/intro_merit.mp4',
  society: 'videos/intro_merit.mp4',
  control: 'videos/intro_merit.mp4',
};

// ── Character names & coin values (edit here to rename) ──────
const CHAR_HIGH = 'Jane';   // earns more coins
const CHAR_LOW = 'Flora';  // earns fewer coins
const COINS_HIGH = 10;
const COINS_LOW = 5;

// MC answer options (used in comp check)
const MC_OPTIONS = [CHAR_HIGH, CHAR_LOW, 'Both'];

// Correct answers for MC comp check
const MC_CORRECT = {
  who_lives: 'Both',
  who_earns: CHAR_HIGH,
  who_works: CHAR_HIGH, // ← update for society condition if needed
};


// ============================================================
// 2.  WELCOME
// ============================================================
const welcome = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="instruction-text">
      <h2>Welcome to the study!</h2>
      <p>You will watch a short video and then answer some questions.</p>
      <p>Please read everything carefully.</p>
      <p>The study takes approximately <strong>10–15 minutes</strong>.</p>
    </div>`,
  choices: ['Begin'],
  data: { phase: 'welcome' },
};


// ============================================================
// 3.  INTRO VIDEO
// ============================================================
const intro_video = {
  type: jsPsychVideoButtonResponse,
  stimulus: [VIDEO_MAP[condition]],
  choices: ['Continue'],
  prompt: `<p style="text-align:center;color:#555;font-size:.95em;">
             Watch the full video, then click <strong>Continue</strong>.
           </p>`,
  response_allowed_while_playing: false,
  width: 720,
  data: { phase: 'intro_video' },
};



// ============================================================
// 4.  COIN COMPREHENSION CHECK  (numeric input, retry on fail)
// ============================================================
function makeCoinCheckTrial(getFeedback) {
  return {
    type: jsPsychHtmlButtonResponse,
    stimulus: function () {
      const fbHtml = getFeedback()
        ? `<p class="feedback-msg">❌ That's not quite right – please try again.</p>`
        : '';
      return `
        ${fbHtml}
        <div class="instruction-text">
          <h3>Comprehension Check</h3>
          <p>Based on the video, how many coins does each character earn per week?</p>
        </div>
        <div class="coin-display">
          <div class="character-box">
            <div class="coin-icon">🪙</div>
            <div class="char-name">${CHAR_HIGH}</div>
            <div class="coin-label">Earns how many coins?</div>
          </div>
          <div class="character-box">
            <div class="coin-icon">🪙</div>
            <div class="char-name">${CHAR_LOW}</div>
            <div class="coin-label">Earns how many coins?</div>
          </div>
        </div>
        <div class="coin-check-form">
          <div class="coin-input-group">
            <label for="coins_a">${CHAR_HIGH}'s coins:</label>
            <input type="number" id="coins_a" min="0" max="100" placeholder="?">
          </div>
          <div class="coin-input-group">
            <label for="coins_b">${CHAR_LOW}'s coins:</label>
            <input type="number" id="coins_b" min="0" max="100" placeholder="?">
          </div>
        </div>`;
    },
    choices: ['Submit'],
    button_html: `<button class="jspsych-btn" id="coin-submit-btn">Submit</button>`,
    on_load: function () {
      document.getElementById('coin-submit-btn').addEventListener('click', function (e) {
        const a = document.getElementById('coins_a').value;
        const b = document.getElementById('coins_b').value;
        if (a === '' || b === '') {
          e.stopImmediatePropagation();
          alert('Please enter a number for both characters before submitting.');
        }
      }, true);
    },
    data: { phase: 'coin_check' },
    on_finish: function (data) {
      const a = parseInt(document.getElementById('coins_a')?.value ?? '-1', 10);
      const b = parseInt(document.getElementById('coins_b')?.value ?? '-1', 10);
      data.response_coins_jane = a;
      data.response_coins_flora = b;
      data.correct = (a === COINS_HIGH && b === COINS_LOW);
    },
  };
}

const coin_check_loop = {
  timeline: [makeCoinCheckTrial(() => coin_check_loop._showFeedback)],
  loop_function: function (data) {
    const last = data.last(1).values()[0];
    if (last.correct) { coin_check_loop._showFeedback = false; return false; }
    coin_check_loop._showFeedback = true;
    return true;
  },
  _showFeedback: false,
};


// ============================================================
// 5.  MULTIPLE-CHOICE COMPREHENSION CHECKS  (retry on fail)
// ============================================================
function makeMCCheckTrial(getFeedback) {
  return {
    type: jsPsychSurveyMultiChoice,
    preamble: function () {
      return getFeedback()
        ? `<p class="feedback-msg">❌ One or more answers were incorrect – please try again.</p>`
        : `<h3 style="text-align:center;">Comprehension Questions</h3>
           <p style="text-align:center;">Please answer based on the video.</p>`;
    },
    questions: [
      {
        prompt: `Who lives in the country shown in the video?`,
        name: 'who_lives',
        options: MC_OPTIONS,
        required: true,
      },
      {
        prompt: `Who earns more coins?`,
        name: 'who_earns',
        options: MC_OPTIONS,
        required: true,
      },
      {
        prompt: `Who works hard?`,
        name: 'who_works',
        options: MC_OPTIONS,
        required: true,
      },
    ],
    data: { phase: 'mc_check' },
    on_finish: function (data) {
      const r = data.response;
      data.correct_who_lives = (r.who_lives === MC_CORRECT.who_lives);
      data.correct_who_earns = (r.who_earns === MC_CORRECT.who_earns);
      data.correct_who_works = (r.who_works === MC_CORRECT.who_works);
      data.all_correct = data.correct_who_lives &&
        data.correct_who_earns &&
        data.correct_who_works;
    },
  };
}

const mc_check_loop = {
  timeline: [makeMCCheckTrial(() => mc_check_loop._showFeedback)],
  loop_function: function (data) {
    const last = data.last(1).values()[0];
    if (last.all_correct) { mc_check_loop._showFeedback = false; return false; }
    mc_check_loop._showFeedback = true;
    return true;
  },
  _showFeedback: false,
};


// ============================================================
// 6 + 7.  DV – MORALITY  (always first)
// ============================================================

const dv_morality_rating = {
  type: jsPsychSurveyMultiChoice,
  preamble: `<h3 style="text-align:center;">Your Opinions</h3>`,
  questions: [
    {
      prompt: `Is it ok or not ok that ${CHAR_HIGH} earns ${COINS_HIGH} coins
               and ${CHAR_LOW} earns ${COINS_LOW} coins?`,
      name: 'morality_ok',
      options: ['Very not ok', 'A little not ok', 'A little ok', 'Very ok'],
      required: true,
    },
  ],
  data: { phase: 'dv_morality_rating' },
};

const dv_morality_openended = {
  type: jsPsychSurveyText,
  questions: [
    {
      prompt: `Can you tell me why you think that?`,
      name: 'morality_why',
      placeholder: 'Type your answer here…',
      rows: 5,
      required: true,
    },
  ],
  data: { phase: 'dv_morality_openended' },
};


// ============================================================
// 8.  DVs – RANDOMIZED BLOCK
//       a. Resource Distribution
//       b. Help
//       c. Like
// ============================================================

// ── 8a. Resource Distribution ────────────────────────────────
const dv_resource_choice = {
  type: jsPsychSurveyMultiChoice,
  preamble: `<h3 style="text-align:center;">Coins Decision</h3>`,
  questions: [
    {
      prompt: `Imagine you could decide how many coins ${CHAR_HIGH} and ${CHAR_LOW}
               get paid for their work. Would you keep it the same
               (where ${CHAR_HIGH} gets more than ${CHAR_LOW}), or would you change it?`,
      name: 'resource_decision',
      options: ['Keep it the same', 'Change it'],
      required: true,
    },
  ],
  data: { phase: 'dv_resource_choice' },
};

// Conditional follow-up — only shown if participant chose "Change it"
const dv_resource_followup = {
  timeline: [
    {
      type: jsPsychSurveyMultiChoice,
      preamble: `<h3 style="text-align:center;">How would you change it?</h3>`,
      questions: [
        {
          prompt: `If you changed it, how would you set the coins?`,
          name: 'resource_change_to',
          options: [
            `${CHAR_HIGH} gets more`,
            `${CHAR_LOW} gets more`,
            'They get the same',
          ],
          required: true,
        },
      ],
      data: { phase: 'dv_resource_followup' },
    },
  ],
  conditional_function: function () {
    const prev = jsPsych.data.get()
      .filter({ phase: 'dv_resource_choice' })
      .last(1).values()[0];
    return prev?.response?.resource_decision === 'Change it';
  },
};

const dv_resource_block = {
  timeline: [dv_resource_choice, dv_resource_followup],
};

// ── 8b. Help ─────────────────────────────────────────────────
const dv_help_rating = {
  type: jsPsychSurveyMultiChoice,
  preamble: `<h3 style="text-align:center;">Helping</h3>`,
  questions: [
    {
      prompt: `Do you think people like ${CHAR_HIGH}, who have more coins, should help
               people like ${CHAR_LOW}, who have less coins?`,
      name: 'help_should',
      options: ['Yes', 'No'],
      required: true,
    },
  ],
  data: { phase: 'dv_help_rating' },
};

const dv_help_how = {
  type: jsPsychSurveyText,
  questions: [
    {
      prompt: `How can ${CHAR_HIGH} help ${CHAR_LOW}?`,
      name: 'help_how',
      placeholder: 'Type your answer here…',
      rows: 4,
      required: true,
    },
  ],
  data: { phase: 'dv_help_how' },
};

const dv_help_block = {
  timeline: [dv_help_rating, dv_help_how],
};

// ── 8c. Like ─────────────────────────────────────────────────
const LIKE_OPTIONS = ['Not at all', 'A small amount', 'A medium amount', 'A large amount'];

const dv_like = {
  type: jsPsychSurveyMultiChoice,
  preamble: `<h3 style="text-align:center;">Your Feelings</h3>`,
  questions: [
    {
      prompt: `How much do you like ${CHAR_HIGH}?`,
      name: 'like_jane',
      options: LIKE_OPTIONS,
      required: true,
    },
    {
      prompt: `How much do you like ${CHAR_LOW}?`,
      name: 'like_flora',
      options: LIKE_OPTIONS,
      required: true,
    },
  ],
  data: { phase: 'dv_like' },
};

const dv_like_block = { timeline: [dv_like] };

// ── Randomize the three middle blocks ────────────────────────
const randomized_dv_blocks = jsPsych.randomization.shuffle([
  dv_resource_block,
  dv_help_block,
  dv_like_block,
]);


// ============================================================
// 9 – 11.  DVs – SOLUTIONS  (always last)
// ============================================================

// Solution items — shared across good/bad and easy/hard pages
const SOLUTIONS = [
  {
    key: 'work_ethic',
    goodbad: `Someone said maybe ${CHAR_LOW} should work harder. What do you think about this idea?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to work harder?`,
  },
  {
    key: 'change_need',
    goodbad: `Someone said maybe ${CHAR_LOW} should just not buy what she wants. What do you think about this idea?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to just not buy what she wants?`,
  },
  {
    key: 'equality',
    goodbad: `Someone said maybe everyone should just be paid the same amount of coins. What do you think about this idea?`,
    easyhard: `How hard do you think it is for everyone to be paid the same amount of coins?`,
  },
  {
    key: 'high_status_help',
    goodbad: `Someone said maybe ${CHAR_LOW} should try to ask people who have a lot of coins for help. What do you think about this idea?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to ask people who have a lot of coins for help?`,
  },
  {
    key: 'collective_action',
    goodbad: `Someone said maybe ${CHAR_LOW} should try to get together with other people who also want more coins to figure things out. What do you think about this idea?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to get together with others who also want more coins?`,
  },
];

// 9. Free response
const dv_solutions_free = {
  type: jsPsychSurveyText,
  preamble: `
    <h3 style="text-align:center;">Help ${CHAR_LOW}!</h3>
    <p style="text-align:center; max-width:600px; margin:0 auto;">
      ${CHAR_LOW} really wants to buy something big. She has been trying to save up
      for a while, but earning only ${COINS_LOW} coins a week is just not enough!
    </p>`,
  questions: [
    {
      prompt: `What do you think? Do you have some ideas about how ${CHAR_LOW}
                    can get more coins? You can give as many ideas as you want!`,
      name: 'solutions_free',
      placeholder: 'Type your ideas here…',
      rows: 6,
      required: true,
    },
  ],
  data: { phase: 'dv_solutions_free' },
};

// 10. Good / Bad ratings
const dv_solutions_goodbad = {
  type: jsPsychSurveyMultiChoice,
  preamble: `
    <h3 style="text-align:center;">Good or Bad Ideas?</h3>
    <p style="text-align:center; max-width:600px; margin:0 auto;">
      Thank you for your ideas! Now I will tell you about some ideas that other kids
      have shared. Let me know if you think each one is a good or bad idea
      to help ${CHAR_LOW}.
    </p>`,
  questions: SOLUTIONS.map(s => ({
    prompt: s.goodbad,
    name: `goodbad_${s.key}`,
    options: ['Very bad', 'Sort of bad', 'Ok', 'Sort of good', 'Very good'],
    required: true,
  })),
  data: { phase: 'dv_solutions_goodbad' },
};

// 11. Easy / Hard ratings
const dv_solutions_easyhard = {
  type: jsPsychSurveyMultiChoice,
  preamble: `
    <h3 style="text-align:center;">Easy or Hard?</h3>
    <p style="text-align:center; max-width:600px; margin:0 auto;">
      Ok, now I want to know if you think these ideas are easy or hard!
    </p>`,
  questions: SOLUTIONS.map(s => ({
    prompt: s.easyhard,
    name: `easyhard_${s.key}`,
    options: ['Very hard', 'Sort of hard', 'Ok', 'Sort of easy', 'Very easy'],
    required: true,
  })),
  data: { phase: 'dv_solutions_easyhard' },
};


// ============================================================
// 12.  END SCREEN
// ============================================================
const end_screen = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="instruction-text">
      <h2>Thank you for participating!</h2>
      <p>Your responses have been recorded.</p>
      <p>You may now close this window.</p>
    </div>`,
  choices: ['Finish'],
  data: { phase: 'end' },
};


// ============================================================
// TIMELINE
// ============================================================
const timeline = [
  // ── Fixed intro ──────────────────────────────────────────
  welcome,
  intro_video,
  coin_check_loop,
  mc_check_loop,

  // ── Morality (always first DV) ───────────────────────────
  dv_morality_rating,
  dv_morality_openended,

  // ── Resource / Help / Like (randomized order) ────────────
  ...randomized_dv_blocks,

  // ── Solutions (always last) ──────────────────────────────
  dv_solutions_free,
  dv_solutions_goodbad,
  dv_solutions_easyhard,

  // ── End ──────────────────────────────────────────────────
  end_screen,
];

jsPsych.run(timeline);
