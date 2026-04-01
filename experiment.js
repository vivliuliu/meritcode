// ============================================================
//  EXPERIMENT.JS  –  jsPsych 8
//
//  VIDEO FILES expected in /videos/:
//    intro_[condition].mp4
//    chara1_[condition].mp4
//    chara2_[condition].mp4
//    charaboth_[condition].mp4
//    solution_[condition].mp4
//
//  FLOW:
//    1.  Init + condition assignment
//    2.  Welcome
//    3.  intro video    → comp: What do people in Zazz care about?
//    4.  chara1 video   → comp: How many coins does Jane earn?    [1-10 buttons]
//    5.  chara2 video   → comp: How many coins does Flora earn?   [1-10 buttons]
//    6.  charaboth      → comp: Who lives in the country?         [retry per question]
//    7.  charaboth      → comp: Who earns more coins?
//    8.  charaboth      → comp: Who works hard?
//    9.  charaboth      → DV: Morality rating                     [always first DV]
//   10.  charaboth      → DV: Morality open-ended
//   11.  charaboth      → DVs randomized: Resource / Help / Like
//   12.  solution       → DV: Solutions free response
//   13.  solution       → DV: Solutions good/bad  (one per item)
//   14.  solution       → DV: Solutions easy/hard (one per item)
//   15.  End screen
// ============================================================


// ============================================================
// 1.  INIT + CONDITION ASSIGNMENT
// ============================================================
const jsPsych = initJsPsych({
  on_finish: function () {
    jsPsych.data.get().localSave('csv', 'experiment_data.csv');
    // For server upload, swap above for a fetch() POST
  },
});

const CONDITIONS = ['merit', 'society', 'control'];
const DEV_CONDITION = 'merit'; // ← DEV ONLY: set to null to re-enable random assignment
const condition = DEV_CONDITION ?? jsPsych.randomization.sampleWithoutReplacement(CONDITIONS, 1)[0];
jsPsych.data.addProperties({ condition });

// ── Character names & coin values ───────────────────────────
const CHAR_HIGH = 'Jane';
const CHAR_LOW = 'Flora';
const COINS_HIGH = 10;
const COINS_LOW = 5;

// ── Video path builder ───────────────────────────────────────
function vid(name) { return `videos/${name}_${condition}.mp4`; }

const VIDEOS = {
  intro: vid('intro'),
  chara1: vid('chara1'),
  chara2: vid('chara2'),
  charaboth: vid('charaboth'),
  solution: vid('solution'),
};


// ============================================================
// CORE HELPER: makeVideoQuestionTrial
//
//  Renders a page with:
//    - An embedded video (autoplays, has a Replay button)
//    - A question shown below the video
//    - Answer choices that fade in after the video ends
//      (hover-highlight effect; click to select; Submit to advance)
//
//  Options:
//    videoSrc   – path to .mp4 file
//    question   – question string (HTML allowed)
//    choices    – array of strings (ignored when coinMode = true)
//    phaseName  – saved to data.phase
//    onFinish   – function(data) for custom scoring/saving
//    isRetry    – bool, shows a retry banner at the top
//    coinMode   – bool, shows 1-10 coin buttons instead of choices
// ============================================================
function makeVideoQuestionTrial({
  videoSrc,
  question,
  choices = [],
  phaseName,
  onFinish,
  isRetry = false,
  coinMode = false,
  showQuestionAfterVideo = true,
}) {
  // Unique ID so multiple video trials on the same page don't clash
  const uid = 'vq_' + Math.random().toString(36).slice(2, 8);

  return {
    type: jsPsychHtmlButtonResponse,
    choices: ['_submit_'],
    button_html: function () { return `<button id="jspsych-hidden-btn-${uid}" style="display:none">.</button>`; },

    stimulus: function () {
      const retryBanner = isRetry
        ? `<div class="retry-banner">
             ❌ That's not quite right — please watch the video again and try!
           </div>`
        : '';

      // ── Answer area HTML ──────────────────────────────────
      let answerHTML = '';

      if (coinMode) {
        const coinBtns = Array.from({ length: 10 }, (_, i) => i + 1)
          .map(n => `<button class="coin-btn" data-val="${n}">${n}</button>`)
          .join('');
        answerHTML = `
          <p class="answer-label">Click the number of coins:</p>
          <div class="coin-btn-row">${coinBtns}</div>
          <div id="coin-display-${uid}" class="coin-selected-display"></div>
          <button class="submit-answer-btn" id="submit-${uid}" disabled>Submit</button>`;
      } else {
        const choiceBtns = choices.map((c, i) =>
          `<button class="choice-btn" data-index="${i}">${c}</button>`
        ).join('');
        answerHTML = `
          <div class="choice-btn-row">${choiceBtns}</div>
          <button class="submit-answer-btn" id="submit-${uid}" disabled>Submit</button>`;
      }

      return `
        ${retryBanner}
        <div class="video-question-wrap">

          <div class="video-container">
            <video id="vid-${uid}" width="640" playsinline autoplay muted>
              <source src="${videoSrc}" type="video/mp4">
              Your browser does not support video playback.
            </video>
            <button class="replay-btn" id="replay-${uid}">↺ Replay video</button>
          </div>

          <div class="question-text${showQuestionAfterVideo ? ' hidden-question' : ''}" id="question-${uid}">${question}</div>

          <div id="answers-${uid}" class="answer-area hidden-answers">
            ${answerHTML}
          </div>

        </div>`;
    },

    on_load: function () {
      const v = document.getElementById(`vid-${uid}`);
      const area = document.getElementById(`answers-${uid}`);
      const submit = document.getElementById(`submit-${uid}`);
      const hidden = document.getElementById(`jspsych-hidden-btn-${uid}`);
      const replay = document.getElementById(`replay-${uid}`);
      window[`_sel_idx_${uid}`] = null;
      window[`_sel_coin_${uid}`] = null;

      const revealAnswers = () => {
        if (!area) return;
        area.classList.remove('hidden-answers');
        const btns = area.querySelectorAll('.choice-btn, .coin-btn');
        btns.forEach((btn) => {
          btn.style.opacity = '0';
          btn.style.transform = 'translateY(12px)';
        });
        setTimeout(() => {
          btns.forEach((btn) => {
            btn.style.transition = 'opacity 0.35s ease, transform 0.35s ease, background 0.2s, color 0.2s';
            btn.style.opacity = '1';
            btn.style.transform = 'translateY(0)';
          });
        }, 10);
      };

      const playAll = () => {
        if (!v) return;
        v.muted = true;
        v.autoplay = true;
        v.playsInline = true;
        v.play().catch(() => {
          v.controls = true;
          const noticeId = `play-fallback-${uid}`;
          if (!document.getElementById(noticeId) && v.parentElement) {
            const notice = document.createElement('div');
            notice.id = noticeId;
            notice.className = 'play-fallback';
            notice.textContent = 'Autoplay is blocked in your browser. Please click the play button on the video.';
            v.parentElement.appendChild(notice);
          }
        });
      };

      const questionEl = document.getElementById(`question-${uid}`);
      if (v) {
        v.addEventListener('ended', () => {
          if (questionEl) questionEl.classList.remove('hidden-question');
          revealAnswers();
        });
      }

      if (replay) {
        replay.addEventListener('click', () => {
          if (!v) return;
          v.currentTime = 0;
          v.play();
          if (area) area.classList.add('hidden-answers');
          if (submit) submit.disabled = true;
          window[`_sel_idx_${uid}`] = null;
          window[`_sel_coin_${uid}`] = null;
        });
      }

      const choiceBtns = Array.from(document.querySelectorAll(`#answers-${uid} .choice-btn`));
      choiceBtns.forEach((btn, i) => {
        btn.addEventListener('click', () => {
          window[`_sel_idx_${uid}`] = i;
          window[`_sel_coin_${uid}`] = null;
          choiceBtns.forEach(b => b.classList.remove('selected', 'hovered'));
          btn.classList.add('selected');
          if (submit) submit.disabled = false;
        });
      });

      const coinBtns = Array.from(document.querySelectorAll(`#answers-${uid} .coin-btn`));
      coinBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = Number(btn.getAttribute('data-val'));
          window[`_sel_coin_${uid}`] = val;
          window[`_sel_idx_${uid}`] = null;
          coinBtns.forEach(b => b.classList.remove('selected', 'hovered'));
          btn.classList.add('selected');
          const disp = document.getElementById(`coin-display-${uid}`);
          if (disp) disp.textContent = 'You selected: ' + val + ' coin' + (val !== 1 ? 's' : '');
          if (submit) submit.disabled = false;
        });
      });

      if (submit) {
        submit.addEventListener('click', () => {
          if (hidden) hidden.click();
        });
      }

      setTimeout(() => {
        if (area && (v && (v.paused || v.readyState < 3))) {
          area.classList.remove('hidden-answers');
        }
      }, 4500);

      playAll();
    },

    on_finish: function (data) {
      data.phase = phaseName;
      data.selected_index = window[`_sel_idx_${uid}`] ?? null;
      data.selected_coin = window[`_sel_coin_${uid}`] ?? null;
      if (onFinish) onFinish(data);
    },
  };
}


// ============================================================
// RETRY LOOP HELPER
//   trialFactory(isRetry: bool) → jsPsych trial object
//   isCorrect(lastTrialData)    → bool
// ============================================================
function makeRetryLoop(trialFactory, isCorrect) {
  const loop = {
    _retry: false,
    get timeline() { return [trialFactory(this._retry)]; },
    loop_function: function (data) {
      const last = data.last(1).values()[0];
      if (isCorrect(last)) { loop._retry = false; return false; }
      loop._retry = true;
      return true;
    },
  };
  return loop;
}


// ============================================================
// 2.  WELCOME
// ============================================================
const welcome = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="instruction-text">
      <h2>Welcome to the study!</h2>
      <p>You will watch some short videos and answer questions about them.</p>
      <p>Please keep your <strong>sound on</strong> and read everything carefully.</p>
      <p>The study takes approximately <strong>10–15 minutes</strong>.</p>
    </div>`,
  choices: ['Begin'],
  data: { phase: 'welcome' },
};


// ============================================================
// 3.  INTRO → Comp check: What do people in Zazz care about?
// ============================================================
const ZAZZ_OPTIONS = ['Basketball', 'Soccer', 'Something Else'];

const zazz_check_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.intro,
    question: `What do people living in <strong>Zazz</strong> care about?`,
    choices: ZAZZ_OPTIONS,
    phaseName: 'comp_zazz',
    isRetry,
    onFinish: (data) => {
      data.response_zazz = ZAZZ_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response_zazz === 'Basketball';
    },
  }),
  (data) => data.correct === true
);


// ============================================================
// 4.  CHARA1 → Comp check: How many coins does Jane earn?
// ============================================================
const jane_coins_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.chara1,
    question: `How many coins does <strong>${CHAR_HIGH}</strong> earn per week?`,
    phaseName: 'comp_coins_jane',
    isRetry,
    coinMode: true,
    onFinish: (data) => {
      data.response_coins_jane = data.selected_coin;
      data.correct = data.selected_coin === COINS_HIGH;
    },
  }),
  (data) => data.correct === true
);


// ============================================================
// 5.  CHARA2 → Comp check: How many coins does Flora earn?
// ============================================================
const flora_coins_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.chara2,
    question: `How many coins does <strong>${CHAR_LOW}</strong> earn per week?`,
    phaseName: 'comp_coins_flora',
    isRetry,
    coinMode: true,
    onFinish: (data) => {
      data.response_coins_flora = data.selected_coin;
      data.correct = data.selected_coin === COINS_LOW;
    },
  }),
  (data) => data.correct === true
);


// ============================================================
// 6–8.  CHARABOTH → MC comp checks (one per page, each retries)
// ============================================================
const MC_OPTIONS = [CHAR_HIGH, CHAR_LOW, 'Both'];

// Who lives in the country?
const mc_lives_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.charaboth,
    question: `Who lives in the country shown in the video?`,
    choices: MC_OPTIONS,
    phaseName: 'comp_who_lives',
    isRetry,
    onFinish: (data) => {
      data.response = MC_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response === 'Both';
    },
  }),
  (data) => data.correct === true
);

// Who earns more coins?
const mc_earns_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.charaboth,
    question: `Who earns more coins?`,
    choices: MC_OPTIONS,
    phaseName: 'comp_who_earns',
    isRetry,
    onFinish: (data) => {
      data.response = MC_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response === CHAR_HIGH;
    },
  }),
  (data) => data.correct === true
);

// Who works hard?
//   merit   → Jane only  (CHAR_HIGH)
//   society → Both work hard
//   control → update below as needed
const WHO_WORKS_CORRECT = { merit: CHAR_HIGH, society: 'Both', control: CHAR_HIGH }[condition];

const mc_works_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.charaboth,
    question: `Who works hard?`,
    choices: MC_OPTIONS,
    phaseName: 'comp_who_works',
    isRetry,
    onFinish: (data) => {
      data.response = MC_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response === WHO_WORKS_CORRECT;
    },
  }),
  (data) => data.correct === true
);


// ============================================================
// 9.  CHARABOTH → DV: Morality rating  (always first DV)
// ============================================================
const MORALITY_OPTIONS = ['Very not ok', 'A little not ok', 'A little ok', 'Very ok'];

const dv_morality_rating = makeVideoQuestionTrial({
  videoSrc: VIDEOS.charaboth,
  question: `Is it ok or not ok that <strong>${CHAR_HIGH}</strong> earns
              <strong>${COINS_HIGH} coins</strong> and <strong>${CHAR_LOW}</strong>
              earns <strong>${COINS_LOW} coins</strong>?`,
  choices: MORALITY_OPTIONS,
  phaseName: 'dv_morality_rating',
  showQuestionAfterVideo: false,
  onFinish: (data) => {
    data.response_morality = MORALITY_OPTIONS[data.selected_index] ?? null;
  },
});


// ============================================================
// 10. CHARABOTH → DV: Morality open-ended
// ============================================================
const dv_morality_openended = {
  type: jsPsychSurveyText,
  preamble: buildVideoPreamble(VIDEOS.charaboth, 'moral-oe',
    `Can you tell me why you think that?`),
  questions: [{
    prompt: '',
    name: 'morality_why',
    placeholder: 'Type your answer here…',
    rows: 5,
    required: true,
  }],
  data: { phase: 'dv_morality_openended' },
};

// Helper: build video + question preamble for jsPsychSurveyText trials
function buildVideoPreamble(src, idSuffix, questionText) {
  return `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="vid-${idSuffix}" width="640" playsinline autoplay muted>
          <source src="${src}" type="video/mp4">
        </video>
        <button class="replay-btn" onclick="
          const v=document.getElementById('vid-${idSuffix}');
          v.currentTime=0;v.play();">↺ Replay video</button>
      </div>
      <div class="question-text">${questionText}</div>
    </div>`;
}


// ============================================================
// 11.  RANDOMIZED DVs  (charaboth video, one per page)
// ============================================================

// ── 11a. Resource Distribution ───────────────────────────────
const RESOURCE_OPTIONS = ['Keep it the same', 'Change it'];

const dv_resource_choice = makeVideoQuestionTrial({
  videoSrc: VIDEOS.charaboth,
  question: `Imagine you could decide how many coins <strong>${CHAR_HIGH}</strong>
              and <strong>${CHAR_LOW}</strong> get paid. Would you keep it the same
              (where ${CHAR_HIGH} gets more), or would you change it?`,
  choices: RESOURCE_OPTIONS,
  phaseName: 'dv_resource_choice',
  showQuestionAfterVideo: false,
  onFinish: (data) => {
    data.response_resource = RESOURCE_OPTIONS[data.selected_index] ?? null;
  },
});

const CHANGE_OPTIONS = [`${CHAR_HIGH} gets more`, `${CHAR_LOW} gets more`, 'They get the same'];

const dv_resource_followup = {
  timeline: [makeVideoQuestionTrial({
    videoSrc: VIDEOS.charaboth,
    question: `If you changed it, how would you set the coins?`,
    choices: CHANGE_OPTIONS,
    phaseName: 'dv_resource_followup',
    showQuestionAfterVideo: false,
    onFinish: (data) => {
      data.response_resource_change = CHANGE_OPTIONS[data.selected_index] ?? null;
    },
  })],
  conditional_function: function () {
    const prev = jsPsych.data.get().filter({ phase: 'dv_resource_choice' }).last(1).values()[0];
    return prev?.response_resource === 'Change it';
  },
};

const dv_resource_block = { timeline: [dv_resource_choice, dv_resource_followup] };

// ── 11b. Help ────────────────────────────────────────────────
const HELP_OPTIONS = ['Yes', 'No'];

const dv_help_rating = makeVideoQuestionTrial({
  videoSrc: VIDEOS.charaboth,
  question: `Do you think people like <strong>${CHAR_HIGH}</strong>, who have more coins,
              should help people like <strong>${CHAR_LOW}</strong>, who have less coins?`,
  choices: HELP_OPTIONS,
  phaseName: 'dv_help_rating',
  showQuestionAfterVideo: false,
  onFinish: (data) => {
    data.response_help = HELP_OPTIONS[data.selected_index] ?? null;
  },
});

const dv_help_how = {
  type: jsPsychSurveyText,
  preamble: buildVideoPreamble(VIDEOS.charaboth, 'help-how',
    `How can <strong>${CHAR_HIGH}</strong> help <strong>${CHAR_LOW}</strong>?`),
  questions: [{
    prompt: '', name: 'help_how',
    placeholder: 'Type your ideas here…', rows: 5, required: true,
  }],
  data: { phase: 'dv_help_how' },
};

const dv_help_block = { timeline: [dv_help_rating, dv_help_how] };

// ── 11c. Like ────────────────────────────────────────────────
const LIKE_OPTIONS = ['Not at all', 'A small amount', 'A medium amount', 'A large amount'];

const dv_like_jane = makeVideoQuestionTrial({
  videoSrc: VIDEOS.charaboth,
  question: `How much do you like <strong>${CHAR_HIGH}</strong>?`,
  choices: LIKE_OPTIONS,
  phaseName: 'dv_like_jane',
  showQuestionAfterVideo: false,
  onFinish: (data) => { data.response_like_jane = LIKE_OPTIONS[data.selected_index] ?? null; },
});

const dv_like_flora = makeVideoQuestionTrial({
  videoSrc: VIDEOS.charaboth,
  question: `How much do you like <strong>${CHAR_LOW}</strong>?`,
  choices: LIKE_OPTIONS,
  phaseName: 'dv_like_flora',
  showQuestionAfterVideo: false,
  onFinish: (data) => { data.response_like_flora = LIKE_OPTIONS[data.selected_index] ?? null; },
});

const dv_like_block = { timeline: [dv_like_jane, dv_like_flora] };

// ── Shuffle the 3 blocks ──────────────────────────────────────
const randomized_dv_blocks = jsPsych.randomization.shuffle([
  dv_resource_block,
  dv_help_block,
  dv_like_block,
]);


// ============================================================
// 12–14.  SOLUTION DVs  (solution video, always last)
// ============================================================
const SOLUTIONS = [
  {
    key: 'work_ethic',
    goodbad: `Someone said maybe ${CHAR_LOW} should work harder. What do you think about this idea?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to work harder?`,
  },
  {
    key: 'change_need',
    goodbad: `Someone said maybe ${CHAR_LOW} should just not buy what she wants. What do you think?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to just not buy what she wants?`,
  },
  {
    key: 'equality',
    goodbad: `Someone said maybe everyone should just be paid the same amount of coins. What do you think?`,
    easyhard: `How hard do you think it is for everyone to be paid the same amount of coins?`,
  },
  {
    key: 'high_status_help',
    goodbad: `Someone said maybe ${CHAR_LOW} should ask people who have lots of coins for help. What do you think?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to ask people with lots of coins for help?`,
  },
  {
    key: 'collective_action',
    goodbad: `Someone said maybe ${CHAR_LOW} should get together with others who also want more coins. What do you think?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to get together with others who want more coins?`,
  },
];

const GOODBAD_OPTIONS = ['Very bad', 'Sort of bad', 'Ok', 'Sort of good', 'Very good'];
const EASYHARD_OPTIONS = ['Very hard', 'Sort of hard', 'Ok', 'Sort of easy', 'Very easy'];

// 12. Free response
const dv_solutions_free = {
  type: jsPsychSurveyText,
  preamble: buildVideoPreamble(VIDEOS.solution, 'sol-free',
    `<strong>${CHAR_LOW}</strong> really wants to buy something big. She has been trying
     to save up, but earning only <strong>${COINS_LOW} coins</strong> a week is just not enough!
     What do you think — how can ${CHAR_LOW} get more coins? You can give as many ideas as you want!`),
  questions: [{
    prompt: '', name: 'solutions_free',
    placeholder: 'Type your ideas here…', rows: 6, required: true,
  }],
  data: { phase: 'dv_solutions_free' },
};

// 13. Good/Bad — one trial per solution
const dv_solutions_goodbad_trials = SOLUTIONS.map(s =>
  makeVideoQuestionTrial({
    videoSrc: VIDEOS.solution,
    question: s.goodbad,
    choices: GOODBAD_OPTIONS,
    phaseName: `dv_goodbad_${s.key}`,
    showQuestionAfterVideo: false,
    onFinish: (data) => { data[`goodbad_${s.key}`] = GOODBAD_OPTIONS[data.selected_index] ?? null; },
  })
);

// 14. Easy/Hard — one trial per solution
const dv_solutions_easyhard_trials = SOLUTIONS.map(s =>
  makeVideoQuestionTrial({
    videoSrc: VIDEOS.solution,
    question: s.easyhard,
    choices: EASYHARD_OPTIONS,
    phaseName: `dv_easyhard_${s.key}`,
    showQuestionAfterVideo: false,
    onFinish: (data) => { data[`easyhard_${s.key}`] = EASYHARD_OPTIONS[data.selected_index] ?? null; },
  })
);


// ============================================================
// 15.  END SCREEN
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
  welcome,

  // ── Comp checks ──────────────────────────────────────────
  zazz_check_loop,       // intro video  → Zazz question
  jane_coins_loop,       // chara1 video → Jane's coins
  flora_coins_loop,      // chara2 video → Flora's coins
  mc_lives_loop,         // charaboth    → who lives there
  mc_earns_loop,         // charaboth    → who earns more
  mc_works_loop,         // charaboth    → who works hard

  // ── Morality (always first DV) ───────────────────────────
  dv_morality_rating,
  dv_morality_openended,

  // ── Resource / Help / Like (randomized order) ────────────
  ...randomized_dv_blocks,

  // ── Solutions (always last) ──────────────────────────────
  dv_solutions_free,
  ...dv_solutions_goodbad_trials,
  ...dv_solutions_easyhard_trials,

  end_screen,
];

jsPsych.run(timeline);
