// ============================================================
//  EXPERIMENT.JS  –  jsPsych 8
//
//  VIDEO FILES are loaded from merit2-stim/videos/, with shared videos in
//  0_Shared and condition-specific videos in gender/job-type folders.
//
//  FLOW:
//    1.  Init + condition assignment
//    2.  Welcome
//    3.  chara1 video   → comp: How many coins does Jane earn?    [1-10 buttons]
//    4.  chara2 video   → comp: How many coins does Flora earn?   [1-10 buttons]
//    5.  charaboth      → comp: Which country cares more about wibbling?
//    6.  charaboth      → comp: Who earns more coins?
//    7.  charaboth      → DV: Morality rating                     [always first DV]
//    8.  charaboth      → DV: Morality open-ended
//    9.  charaboth      → DVs randomized: Resource / Help / Like
//   10.  solution       → DV: Solutions free response
//   11.  solution       → DV: Solutions good/bad  (one per item)
//   12.  solution       → DV: Solutions easy/hard (one per item)
//   13.  Final Comp     → treatment-specific open-ended question
//   14.  End screen
// ============================================================

// ============================================================
// 1.  INIT + CONDITION ASSIGNMENT
// ============================================================
const jsPsych = initJsPsych({
  on_finish: function () {
    jsPsych.data.get().json()
    // jsPsych.data.get().localSave('csv', 'experiment_data.csv');
    // For server upload, swap above for a fetch() POST
  },
});

// ── Gender, job type, and treatment assignment ───────────────
let genderRaw = window.chs?.child?.attributes?.gender || 'f';  // 'm', 'f', 'o'
let gender = (genderRaw === 'm') ? 'B' : 'G';  // 'm'=boy, 'f'=girl, 'o'=girl
let jobType = ['T', 'C', 'P'][Math.floor(Math.random() * 3)];
const TREATMENTS = ['moral', 'leader', 'capital', 'school'];
const CONDITION_FOLDER_MAP = {
  GT: '1_GT', GC: '2_GC', GP: '3_GP',
  BT: '4_BT', BC: '5_BC', BP: '6_BP',
};
const DEV_CONDITION_ID = 'GC';  // Set to null for random gender/job type assignment
const DEV_TREATMENT = 'moral';  // Set to null for random treatment assignment

if (DEV_CONDITION_ID) {
  if (!CONDITION_FOLDER_MAP[DEV_CONDITION_ID]) {
    throw new Error(`Unknown dev condition ID: ${DEV_CONDITION_ID}`);
  }
  gender = DEV_CONDITION_ID[0];
  jobType = DEV_CONDITION_ID[1];
} else {
  jobType = ['T', 'C', 'P'][Math.floor(Math.random() * 3)];
}

let treatmentCondition = DEV_TREATMENT !== null
  ? DEV_TREATMENT
  : jsPsych.randomization.sampleWithoutReplacement(TREATMENTS, 1)[0];
if (!TREATMENTS.includes(treatmentCondition)) {
  throw new Error(`Unknown treatment condition: ${treatmentCondition}`);
}

let conditionId = `${gender}${jobType}`;
if (DEV_CONDITION_ID) {
  conditionId = DEV_CONDITION_ID;
}

jsPsych.data.addProperties({ gender, jobType, conditionId, treatmentCondition });


// ── Global retry state tracker ─────────────────────────────────
window._currentRetryState = false;

// ── Character names & coin values ───────────────────────────
const CHAR_HIGH = gender === 'G' ? 'Jane' : 'James';
const CHAR_LOW = gender === 'G' ? 'Flora' : 'Fred';
const CHAR_LOW_PRONOUN = gender === 'G' ? 'she' : 'he';
const COUNTRY_FIRST = `${CHAR_HIGH}'s country`;
const COUNTRY_SECOND = `${CHAR_LOW}'s country`;
const COINS_HIGH = 10;
const COINS_LOW = 5;

// ── Media paths ──────────────────────────────────────────────
const ASSET_ROOT = 'https://raw.githubusercontent.com/vivliuliu/merit2-stim/main';
const VIDEO_BASE_URL = `${ASSET_ROOT}/videos/`;
const PICTURE_BASE_URL = `${ASSET_ROOT}/pictures/`;

// Videos are grouped by participant gender and randomized job type.
function conditionVid(name, hasCondition = true) {
  const folder = CONDITION_FOLDER_MAP[conditionId];
  if (hasCondition) {
    return `${VIDEO_BASE_URL}${folder}/${conditionId}_${name}_${treatmentCondition}.mp4`;
  }
  return `${VIDEO_BASE_URL}${folder}/${conditionId}_${name}.mp4`;
}

// Shared videos (from 0_Shared folder)
function sharedVid(name) {
  return `${VIDEO_BASE_URL}0_Shared/${name}.mp4`;
}

function solVid(name) {
  const cleanName = name.startsWith("sol_") ? name.slice(4) : name;
  return `${VIDEO_BASE_URL}0_Shared/${gender}_sol_${cleanName}.mp4`;
}

function solidifVid(name) {
  const cleanName = name.startsWith("soldif_") ? name.slice(7) : name;
  return `${VIDEO_BASE_URL}0_Shared/${gender}_soldif_${cleanName}.mp4`;
}

// Audio files
function audioUrl(file) {
  return `${ASSET_ROOT}/audio/${file}`;
}

// Picture files
function pictureUrl(file) {
  return `${PICTURE_BASE_URL}${file}`;
}

// Audio mapping for response buttons (text → audio filename, without .mp3)
const AUDIO_MAP = {
  // Character names
  'Jane': 'vJane',
  'James': 'vJames',
  'Flora': 'vFlora',
  'Fred': 'vFred',

  // Yes/No
  'Yes': 'vYes',
  'No': 'vNo',

  // Morality
  'Very not ok': 'vVeryNotOk',
  'A little not ok': 'vLittleNotOk',
  'A little ok': 'vLittleOk',
  'Very ok': 'vVeryOk',

  // Resource distribution
  'Keep it': 'vKeepItTheSame',
  'Change it': 'vChangeIt',

  // Change distribution follow-up
  'They get the same': 'vSame',
  'Same': 'vSame',
  "Jane's country": 'vJane',
  "Flora's country": 'vFlora',

  // Help
  // Yes/No already defined

  // Like
  'Not at all': 'vNotAtAll',
  'Small amount': 'vSmallAmount',
  'Medium amount': 'vMediumAmount',
  'Large amount': 'vLargeAmount',

  // Good/Bad
  'Very bad': 'vVeryBad',
  'Sort of bad': 'vSortOfBad',
  'Just Ok': 'vJustOk',
  'Sort of good': 'vSortOfGood',
  'Very good': 'vVeryGood',

  // Easy/Hard
  'Very hard': 'vVeryHard',
  'Sort of hard': 'vSortOfHard',
  'Ok': 'vOk',
  'Sort of easy': 'vSortOfEasy',
  'Very easy': 'vVeryEasy',

  // Equality count
  'None': 'vNone',
  'A few': 'vAFew',
  'Some': 'vSome',
  'A lot': 'vALot',

  // Equality general
  'Not true at all': 'vNotTrueAtAll',
  'A little true': 'vALittleTrue',
  'Kind of true': 'vKindOfTrue',
  'Very true': 'vVeryTrue',
};

const VIDEOS = {
  intro: conditionVid('intro', true),
  chara1: conditionVid('chara1', true),
  chara2: conditionVid('chara2', true),
  comp_care: conditionVid('comp_care', false),
  comp_coins: conditionVid('comp_coins', false),
};

// ── Picture helper for dynamic character pictures ────────────
function getCharacterPictureMap() {
  const highPic = gender === 'G' ? 'cJane' : 'cJames';
  const lowPic = gender === 'G' ? 'cFlora' : 'cFred';
  const bothPic = gender === 'G' ? 'cGBoth' : 'cBBoth';
  return {
    [CHAR_HIGH]: highPic,
    [CHAR_LOW]: lowPic,
    'Both': bothPic,
    'Same': bothPic
  };
}

// ── Picture mappings for answer choices ─────────────────────
const PICTURE_MAPS = {
  characters: getCharacterPictureMap(),
  yesno: { 'Yes': 'cYes', 'No': 'cNo' },
  like: { 'Not at all': 'cLike1', 'Small amount': 'cLike2', 'Medium amount': 'cLike3', 'Large amount': 'cLike4' },
  morality: { 'Very not ok': 'cOk1', 'A little not ok': 'cOk2', 'A little ok': 'cOk3', 'Very ok': 'cOk4' },
  goodbad: { 'Very bad': 'cFive1', 'Sort of bad': 'cFive2', 'Just Ok': 'cFive3', 'Sort of good': 'cFive4', 'Very good': 'cFive5' },
  easyhard: { 'Very hard': 'cFive1', 'Sort of hard': 'cFive2', 'Ok': 'cFive3', 'Sort of easy': 'cFive4', 'Very easy': 'cFive5' },
  resourceYesNo: { 'Keep it': 'cYes', 'Change it': 'cNo' },
  eqCount: { 'None': 'cLike1', 'A few': 'cLike2', 'Some': 'cLike3', 'A lot': 'cLike4' },
  eqgen: { 'Not true at all': 'cLike1', 'A little true': 'cLike2', 'Kind of true': 'cLike3', 'Very true': 'cLike4' },
};

// ── Static videos (preload all conditions) ──────────────────
const STATIC_VIDEOS = [
  sharedVid('gen_intro'),
  sharedVid('gen_instructions'),
  VIDEOS.intro,
  conditionVid('comp_coins', false),
  solVid('intro'),
  solidifVid('intro'),
  sharedVid('eq_intro'),
  sharedVid('eq_rich'),
  sharedVid('eq_poor'),
  sharedVid('eqgen_intro'),
  sharedVid('eqgen_1'),
  sharedVid('eqgen_2'),
  sharedVid('eqgen_3'),
  sharedVid('eqgen_4'),
  sharedVid('eq_toy1'),
  sharedVid('eq_toy2'),
  sharedVid('eq_clothes1'),
  sharedVid('eq_clothes2'),
  sharedVid('eq_house1'),
  sharedVid('eq_house2'),
  sharedVid('eq_vacay1'),
  sharedVid('eq_vacay2'),
  sharedVid('gen_end'),
];

// ── Condition-specific videos (loaded per condition) ────────
function getConditionSpecificVideos() {
  const baseVideos = [
    conditionVid('intro', true),
    conditionVid('chara1', true),
    conditionVid('chara2', true),
    conditionVid('comp_care', false),
    conditionVid('ok', true),
    conditionVid('comp_country', true),
    conditionVid('resource', true),
    conditionVid('resource2', true),
    conditionVid('likeA', true),
    conditionVid('likeB', true),
    solVid('work'),
    solVid('need'),
    solVid('equal'),
    solVid('high'),
    solVid('low'),
    solidifVid('work'),
    solidifVid('need'),
    solidifVid('equal'),
    solidifVid('high'),
    solidifVid('low'),
    solVid('move'),
    solVid('society'),
    solidifVid('move'),
    solidifVid('society'),
    sharedVid(`${gender}_fincomp_${treatmentCondition}`),
  ];

  baseVideos.push(conditionVid('ok2', true));

  return baseVideos;
}

// ── Video Preloader Function ───────────────────────────────
async function preloadVideos(videoUrls, onProgress) {
  const failed = [];
  let loaded = 0;

  for (const url of videoUrls) {
    try {
      await new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.preload = 'auto';

        const timeout = setTimeout(() => {
          reject(new Error('Timeout'));
        }, 30000); // 30 second timeout per video

        const handleCanPlay = () => {
          clearTimeout(timeout);
          video.removeEventListener('canplay', handleCanPlay);
          video.removeEventListener('error', handleError);
          resolve();
        };

        const handleError = () => {
          clearTimeout(timeout);
          video.removeEventListener('canplay', handleCanPlay);
          video.removeEventListener('error', handleError);
          reject(new Error(`Network error: ${video.error?.message || 'Unknown'}`));
        };

        video.addEventListener('canplay', handleCanPlay, { once: true });
        video.addEventListener('error', handleError, { once: true });
        video.src = url;
      });

      loaded++;
      if (onProgress) {
        const percentage = Math.round((loaded / videoUrls.length) * 100);
        onProgress(percentage);
      }
    } catch (error) {
      failed.push({ url, error: error.message });
    }
  }

  if (failed.length > 0) {
    const error = new Error(`Failed to load ${failed.length} video(s)`);
    error.failed = failed;
    throw error;
  }
}


const videoConfig = { type: chsRecord.VideoConfigPlugin };


const video_consent = {
  type: chsRecord.VideoConsentPlugin,
  PIName: 'Vivian Liu',
  institution: 'Brown University',
  PIContact: 'Vivian Liu at vivian_liu97@brown.edu',
  payment: 'After you finish the study, we will email you a $7 gift card within approximately three days. To be eligible for the gift card your child must be in the age range for this study, you need to submit a valid consent statement, and we need to see that there is a child with you. But we will send a gift card even if you do not finish the whole study or we are not able to use your child\'s data! There are no other direct benefits to you or your child from participating, but we hope you will enjoy the experience.',
  procedures: 'Your child will be shown videos of lots of different people.',
  purpose: 'What do children think about the reasons behind why people get paid differently?',
};

const videoAssent = {
  type: chsRecord.VideoAssentPlugin,
  min_age_to_assent: 7,
  pages: [
    {
      stimulus:
        `<p>Researchers at the Mind & Morality Lab at Brown University are asking you to take part in a research study because you are between the ages of 6 and 10 and speak English. In this study, we are interested in learning about how children think about other people.</p>
<p>For the most part, there are no right or wrong answers to these questions. You can skip any questions you don't want to answer, or you can stop doing the activity at any time.</p>
<p>Our team will not share that you were part of the group who participated in this study. This study will probably not help you, although we hope that you do have fun while participating. For participating, you will get a $7 gift card sent to your parent's email address.</p>
<p>During this study, your webcam will record you while you answer the questions.</p>`,
      record_whole_procedure: true,
      participation_question: "Do you want to participate in this study? If so, please record yourself saying, 'I want to participate' with the help of your parent.",
    }
  ]
};


const startRec = { type: chsRecord.StartRecordPlugin };
const stopRec = {
  type: chsRecord.StopRecordPlugin,
  wait_for_upload_message:
    "<p style='color:red;'>Please wait while we upload your video.</p>",
};

const exitSurvey = { type: chsSurvey.ExitSurveyPlugin };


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
//    pictureMap – object mapping choice text to picture name (e.g., { 'Yes': 'cYes', 'No': 'cNo' })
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
  showAnswersImmediately = false,
  correctFn = null,
  pictureMap = null,
  disableReplay = false,
}) {
  // Unique ID so multiple video trials on the same page don't clash
  const uid = 'vq_' + Math.random().toString(36).slice(2, 8);

  return {
    type: jsPsychHtmlButtonResponse,
    choices: ['_submit_'],
    button_html: function () { return `<button id="jspsych-hidden-btn-${uid}" style="display:none">.</button>`; },

    stimulus: function () {
      // Check global retry state that's updated by the loop
      const currentIsRetry = window._currentRetryState ?? isRetry ?? false;
      const retryBanner = currentIsRetry
        ? `<div class="retry-banner">
             Hmm, I'm not sure that's right. Can you try again?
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
          <button class="submit-answer-btn" id="submit-${uid}" disabled>Next</button>`;
      } else {
        const choiceBtns = choices.map((c, i) => {
          const pictureName = pictureMap ? pictureMap[c] : null;
          if (pictureName) {
            return `<button class="choice-btn" data-index="${i}">
                      <img src="${pictureUrl(`${pictureName}.png`)}" alt="${c}" class="choice-picture">
                      <span>${c}</span>
                    </button>`;
          } else {
            return `<button class="choice-btn" data-index="${i}">${c}</button>`;
          }
        }).join('');
        answerHTML = `
          <div class="choice-btn-row">${choiceBtns}</div>
          <button class="submit-answer-btn" id="submit-${uid}" disabled>Next →</button>`;
      }

      return `
        ${retryBanner}
        <audio id="audio-wrong-${uid}" style="display: none;">
          <source src="${audioUrl('comp_wrong.mp3')}" type="audio/mpeg">
        </audio>
        <audio id="audio-right-${uid}" style="display: none;">
          <source src="${audioUrl('comp_right.mp3')}" type="audio/mpeg">
        </audio>
        <div id="success-banner-${uid}" class="success-banner" style="display: none;">
          That's right!
        </div>
        <div class="video-question-wrap">

          <div class="video-container">
            <video id="vid-${uid}" width="960" playsinline muted>
              <source src="${videoSrc}" type="video/mp4">
              Your browser does not support video playback.
            </video>
            <button class="replay-btn" id="replay-${uid}" style="display: none;">↺ Replay video</button>
          </div>

          <div class="question-text${showQuestionAfterVideo ? ' hidden-question' : ''}" id="question-${uid}">${question}</div>

          <div id="answers-${uid}" class="answer-area${showAnswersImmediately ? '' : ' hidden-answers'}">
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
      const audioWrong = document.getElementById(`audio-wrong-${uid}`);
      const audioRight = document.getElementById(`audio-right-${uid}`);
      window[`_sel_idx_${uid}`] = null;
      window[`_sel_coin_${uid}`] = null;

      // Play wrong audio if this is a retry
      if (window._currentRetryState && audioWrong) {
        audioWrong.play().catch(() => {
          // Audio autoplay failed, no-op
        });
      }

      const revealAnswers = () => {
        if (!area) return;
        area.classList.remove('hidden-answers');
        const btns = area.querySelectorAll('.choice-btn, .coin-btn');
        btns.forEach((btn) => {
          btn.style.transition = 'opacity 0.35s ease, transform 0.35s ease, background 0.2s, color 0.2s';
          btn.style.opacity = '1';
          btn.style.transform = 'translateY(0)';
        });
      };

      const playAll = () => {
        if (!v) return;
        v.autoplay = true;
        v.playsInline = true;
        v.muted = false;

        const fallbackMutedPlay = () => {
          v.muted = true;
          v.controls = true;
          const noticeId = `play-fallback-${uid}`;
          if (!document.getElementById(noticeId) && v.parentElement) {
            const notice = document.createElement('div');
            notice.id = noticeId;
            notice.className = 'play-fallback';
            notice.textContent = 'Autoplay with sound is blocked in your browser. Video is muted with controls enabled.';
            v.parentElement.appendChild(notice);
          }
          v.play().catch(() => {
            // no-op: user can interact with controls to play.
          });
        };

        v.play().catch(() => {
          fallbackMutedPlay();
        });
      };

      const questionEl = document.getElementById(`question-${uid}`);
      if (v) {
        v.addEventListener('ended', () => {
          if (questionEl) questionEl.classList.remove('hidden-question');
          if (!showAnswersImmediately) revealAnswers();
          if (replay) replay.style.display = 'block';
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

          // Play audio for this choice if it exists
          const choiceText = choices[i];
          let audioFile = AUDIO_MAP[choiceText];

          // If still not found, try extracting character name from dynamic text (e.g., "Jane gets more")
          if (!audioFile) {
            const firstWord = choiceText.split(' ')[0];
            audioFile = AUDIO_MAP[firstWord];
          }

          if (audioFile) {
            const audio = new Audio(audioUrl(audioFile + '.mp3'));
            audio.play().catch(() => {
              // Audio play failed, no-op
            });
          }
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
          // Check if answer is correct (for showing success message)
          let isCorrect = false;
          if (coinMode) {
            const selectedCoin = window[`_sel_coin_${uid}`];
            if (correctFn) isCorrect = correctFn({ selectedCoin });
          } else {
            const selectedIndex = window[`_sel_idx_${uid}`];
            if (correctFn && selectedIndex !== null) isCorrect = correctFn({ selectedIndex });
          }

          // If correct, show success message and play right audio for 1.5s before advancing
          if (isCorrect) {
            // Hide retry banner if visible
            const retryBanner = document.querySelector(`.retry-banner`);
            if (retryBanner) {
              retryBanner.style.display = 'none';
            }

            const successBanner = document.getElementById(`success-banner-${uid}`);
            if (audioRight) {
              audioRight.play().catch(() => {
                // Audio autoplay failed, no-op
              });
            }
            if (successBanner) {
              successBanner.style.display = 'block';
              setTimeout(() => {
                if (hidden) hidden.click();
              }, 1500);
            } else {
              if (hidden) hidden.click();
            }
          } else {
            if (hidden) hidden.click();
          }
        });
      }

      setTimeout(() => {
        if (area && (v && (v.paused || v.readyState < 3))) {
          area.classList.remove('hidden-answers');
        }
      }, 4500);

      // Delay video playback if retry - wait 4 seconds before restarting video
      // (unless replay is disabled, like for coin questions)
      if (window._currentRetryState && disableReplay) {
        // Retry with replay disabled - don't play video
      } else if (window._currentRetryState && audioWrong) {
        // Retry with replay enabled - wait 4 seconds before playing
        setTimeout(() => {
          playAll();
        }, 4000);
      } else {
        // First load - play immediately
        playAll();
      }

      // Unmute after first user gesture so browser autoplay policy is satisfied.
      if (v) {
        const unmute = () => {
          v.muted = false;
          document.removeEventListener('click', unmute);
        };
        document.addEventListener('click', unmute, { once: true });
      }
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
//
//  Tracks number of attempts before correct answer
// ============================================================
function makeRetryLoop(trialFactory, isCorrect) {
  const loop = {
    _retry: false,
    _attempts: 0,
    get timeline() {
      this._attempts++;
      window._currentRetryState = this._retry;
      return [trialFactory(this._retry)];
    },
    loop_function: function (data) {
      const last = data.last(1).values()[0];
      if (isCorrect(last)) {
        last.attempts = loop._attempts;
        loop._retry = false;
        window._currentRetryState = false;
        return false;
      }
      console.log('RETRY TRIGGERED - isRetry should be true on next trial', last);
      loop._retry = true;
      window._currentRetryState = true; // Set global state for stimulus to check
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
      <p>The study takes approximately <strong>15–20 minutes</strong>.</p>
    </div>`,
  choices: ['Begin →'],
  data: { phase: 'welcome' },
};

const general_intro = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="video-genintro" width="960" playsinline autoplay muted>
          <source src="${sharedVid('gen_intro')}" type="video/mp4">
          Your browser does not support video playback.
        </video>
      </div>
      <div class="question-text">Click "Continue" when you are ready!</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'genintro' },
  on_load: function () {
    const v = document.getElementById('video-genintro');
    if (v) {
      v.muted = true;
      v.play().catch(() => {
        v.controls = true;
      });
      const unmute = () => {
        v.muted = false;
        document.removeEventListener('click', unmute);
      };
      document.addEventListener('click', unmute, { once: true });
    }
  },
};


const general_instruction = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="video-gen_instructions" width="960" playsinline autoplay muted>
          <source src="${sharedVid('gen_instructions')}" type="video/mp4">
          Your browser does not support video playback.
        </video>
      </div>
      <div class="question-text">Click "Continue" when you are ready!</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'gen_instructions' },
  on_load: function () {
    const v = document.getElementById('video-gen_instructions');
    if (v) {
      v.muted = true;
      v.play().catch(() => {
        v.controls = true;
      });
      const unmute = () => {
        v.muted = false;
        document.removeEventListener('click', unmute);
      };
      document.addEventListener('click', unmute, { once: true });
    }
  },
};

// ============================================================
// 3.  CHARA1 → Comp check: How many coins does Jane earn?
// ============================================================
const jane_coins_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.chara1,
    question: `How many coins does <strong>${CHAR_HIGH}</strong> earn per week?`,
    phaseName: 'comp_coins_jane',
    isRetry,
    coinMode: true,
    disableReplay: false,
    correctFn: ({ selectedCoin }) => selectedCoin === COINS_HIGH,
    onFinish: (data) => {
      data.response_coins_jane = data.selected_coin;
      data.correct = data.selected_coin === COINS_HIGH;
    },
  }),
  (data) => data.correct === true
);


// ============================================================
// 4.  CHARA2 → Comp check: How many coins does Flora earn?
// ============================================================
const flora_coins_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.chara2,
    question: `How many coins does <strong>${CHAR_LOW}</strong> earn per week?`,
    phaseName: 'comp_coins_flora',
    isRetry,
    coinMode: true,
    disableReplay: false,
    correctFn: ({ selectedCoin }) => selectedCoin === COINS_LOW,
    onFinish: (data) => {
      data.response_coins_flora = data.selected_coin;
      data.correct = data.selected_coin === COINS_LOW;
    },
  }),
  (data) => data.correct === true
);


// ============================================================
// 5–6.  MC comp checks (one per page, each retries)
// ============================================================
const COUNTRY_OPTIONS = [
  COUNTRY_FIRST,
  COUNTRY_SECOND,
  'Same',
];

const COUNTRY_PICTURE_MAP = {
  [COUNTRY_FIRST]: gender === 'G' ? 'cJane' : 'cJames',
  [COUNTRY_SECOND]: gender === 'G' ? 'cFlora' : 'cFred',
  'Same': gender === 'G' ? 'cGBoth' : 'cBBoth',
};

const care_intro = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="video-care-intro" width="960" playsinline autoplay>
          <source src="${VIDEOS.intro}" type="video/mp4">
          Your browser does not support video playback.
        </video>
      </div>
      <div class="question-text">Click Continue when you are ready.</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'care_intro' },
  on_load: function () {
    console.log('care_intro condition:', { conditionId, treatmentCondition, gender, jobType });
    const v = document.getElementById('video-care-intro');
    if (!v) return;
    v.muted = false;
    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        v.muted = true;
        v.controls = true;
      });
    }
    const unmuteOnce = () => {
      v.muted = false;
      document.removeEventListener('click', unmuteOnce);
    };
    document.addEventListener('click', unmuteOnce, { once: true });
  },
};

const mc_country_wibbling_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.comp_care,
    question: `In which country do people CARE about wibbling more? Is it
      <strong>${COUNTRY_FIRST}</strong>, <strong>${COUNTRY_SECOND}</strong>,
      or do they care the same?`,
    choices: COUNTRY_OPTIONS,
    pictureMap: COUNTRY_PICTURE_MAP,
    phaseName: 'comp_country_wibbling',
    isRetry,
    correctFn: ({ selectedIndex }) => COUNTRY_OPTIONS[selectedIndex] === COUNTRY_FIRST,
    onFinish: (data) => {
      data.response_country_wibbling = COUNTRY_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response_country_wibbling === COUNTRY_FIRST;
    },
    on_load: function () {
      console.log('comp_care page condition:', { conditionId, treatmentCondition, gender, jobType });
    },
  }),
  (data) => data.correct === true
);

function getConditionDependentCountryQuestion() {
  switch (treatmentCondition) {
    case 'moral':
      return `In which country does wibbling help a lot of people?`;
    case 'leader':
      return `In which country does the leader think wibbling is more important?`;
    case 'capital':
      return `In which country does wibbling help businesses make more money?`;
    case 'school':
      return `In which country do people go to school for more time to learn wibbling?`;
    default:
      return `In which country do people care about wibbling more?`;
  }
}

const mc_country_wibbling_condition_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: conditionVid('comp_country', true),
    question: `${getConditionDependentCountryQuestion()} Is it
      <strong>${COUNTRY_FIRST}</strong>, <strong>${COUNTRY_SECOND}</strong>,
      or do they care the same?`,
    choices: COUNTRY_OPTIONS,
    pictureMap: COUNTRY_PICTURE_MAP,
    phaseName: 'comp_country_wibbling_condition',
    isRetry,
    correctFn: ({ selectedIndex }) => COUNTRY_OPTIONS[selectedIndex] === COUNTRY_FIRST,
    onFinish: (data) => {
      data.response_country_wibbling_condition = COUNTRY_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response_country_wibbling_condition === COUNTRY_FIRST;
    },
  }),
  (data) => data.correct === true
);

// Who earns more coins?
const EARNS_OPTIONS = [CHAR_HIGH, CHAR_LOW, 'Same'];

const mc_earns_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.comp_coins,
    question: `Who earns more coins?`,
    choices: EARNS_OPTIONS,
    pictureMap: PICTURE_MAPS.characters,
    phaseName: 'comp_who_earns',
    isRetry,
    correctFn: ({ selectedIndex }) => EARNS_OPTIONS[selectedIndex] === CHAR_HIGH,
    onFinish: (data) => {
      data.response = EARNS_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response === CHAR_HIGH;
    },
  }),
  (data) => data.correct === true
);

// ============================================================
// 9.  DV: Morality rating  (always first DV)
// ============================================================
const MORALITY_OPTIONS = ['Very not ok', 'A little not ok', 'A little ok', 'Very ok'];

const dv_morality_rating = makeVideoQuestionTrial({
  videoSrc: conditionVid('ok', true),
  question: `Do you think it's ok or not ok that <strong>${CHAR_HIGH}</strong> earns
              <strong>${COINS_HIGH} coins</strong> and <strong>${CHAR_LOW}</strong>
              earns <strong>${COINS_LOW} coins</strong>?`,
  choices: MORALITY_OPTIONS,
  pictureMap: PICTURE_MAPS.morality,
  phaseName: 'dv_morality_rating',
  showQuestionAfterVideo: false,
  onFinish: (data) => {
    data.response_morality = MORALITY_OPTIONS[data.selected_index] ?? null;
  },
});


// ============================================================
// 10. DV: Morality open-ended
// ============================================================

// Helper: build video + question preamble for jsPsychSurveyText trials
function buildVideoPreamble(src, idSuffix, questionText) {
  return `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="vid-${idSuffix}" width="960" playsinline autoplay>
          <source src="${src}" type="video/mp4">
        </video>
        <button class="replay-btn" onclick="
          const v=document.getElementById('vid-${idSuffix}');
          v.currentTime=0;v.play();">↺ Replay video</button>
      </div>
      <div class="question-text">${questionText}</div>
    </div>`;
}

const dv_morality_openended = {
  type: jsPsychSurveyText,
  preamble: buildVideoPreamble(conditionVid('ok2', true), 'moral-oe',
    `Can you tell me why you think that?`) +
    `<p class="response-instruction">Say your answer out loud to the camera or type it in this box!</p>`,
  questions: [{
    prompt: '',
    name: 'morality_why',
    placeholder: 'Type your answer here…',
    rows: 5,
    required: false,
  }],
  data: { phase: 'dv_morality_openended' },
  on_load: function () {
    const v = document.getElementById('vid-moral-oe');
    if (!v) return;

    v.muted = false;
    const promise = v.play();
    if (promise !== undefined) {
      promise.catch(() => {
        v.controls = true;
      });
    }

    const unmute = () => {
      v.muted = false;
      document.removeEventListener('click', unmute);
    };
    document.addEventListener('click', unmute, { once: true });

    // Play audio after video ends
    v.addEventListener('ended', () => {
      const audio = new Audio(audioUrl('free_instructions.mp3'));
      audio.play().catch(() => {
        // Audio play failed, no-op
      });
    }, { once: true });
  },
};


// ============================================================
// 11.  RANDOMIZED DVs  (charaboth video, one per page)
// ============================================================

// ── 11a. Resource Distribution ───────────────────────────────
const RESOURCE_OPTIONS = ['Keep it', 'Change it'];

const dv_resource_choice = makeVideoQuestionTrial({
  videoSrc: conditionVid('resource', true),
  question: `Imagine you could decide how many coins <strong>${CHAR_HIGH}</strong>
              and <strong>${CHAR_LOW}</strong> get paid. Would you keep it the same
              (where ${CHAR_HIGH} gets more), or would you change it?`,
  choices: RESOURCE_OPTIONS,
  pictureMap: PICTURE_MAPS.resourceYesNo,
  phaseName: 'dv_resource_choice',
  showQuestionAfterVideo: false,
  onFinish: (data) => {
    data.response_resource = RESOURCE_OPTIONS[data.selected_index] ?? null;
  },
});

const CHANGE_OPTIONS = [`${CHAR_HIGH} gets more`, `${CHAR_LOW} gets more`, 'They get the same'];

const getResourceChangePictureMap = () => {
  const highPic = gender === 'G' ? 'cJane' : 'cJames';
  const lowPic = gender === 'G' ? 'cFlora' : 'cFred';
  const bothPic = gender === 'G' ? 'cGBoth' : 'cBBoth';
  return {
    [CHANGE_OPTIONS[0]]: highPic,
    [CHANGE_OPTIONS[1]]: lowPic,
    [CHANGE_OPTIONS[2]]: bothPic
  };
};

const dv_resource_followup = {
  timeline: [makeVideoQuestionTrial({
    videoSrc: conditionVid('resource2', true),
    question: `Would you have ${CHAR_HIGH} get more, ${CHAR_LOW} get more, or have them get the same amount?`,
    choices: CHANGE_OPTIONS,
    pictureMap: getResourceChangePictureMap(),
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

// ── 11b. Like ────────────────────────────────────────────────
const LIKE_OPTIONS = ['Not at all', 'Small amount', 'Medium amount', 'Large amount'];

const dv_like_jane = makeVideoQuestionTrial({
  videoSrc: conditionVid('likeA', true),
  question: `How much do you like <strong>${CHAR_HIGH}</strong>?`,
  choices: LIKE_OPTIONS,
  pictureMap: PICTURE_MAPS.like,
  phaseName: 'dv_like_jane',
  showQuestionAfterVideo: false,
  onFinish: (data) => { data.response_like_jane = LIKE_OPTIONS[data.selected_index] ?? null; },
});

const dv_like_flora = makeVideoQuestionTrial({
  videoSrc: conditionVid('likeB', true),
  question: `How much do you like <strong>${CHAR_LOW}</strong>?`,
  choices: LIKE_OPTIONS,
  pictureMap: PICTURE_MAPS.like,
  phaseName: 'dv_like_flora',
  showQuestionAfterVideo: false,
  onFinish: (data) => { data.response_like_flora = LIKE_OPTIONS[data.selected_index] ?? null; },
});

const dv_like_block = { timeline: [dv_like_jane, dv_like_flora] };

// ── Shuffle the 3 blocks ──────────────────────────────────────
const randomized_dv_blocks = jsPsych.randomization.shuffle([
  dv_resource_block,
  dv_like_block,
]);

// ============================================================
// 12–14.  SOLUTION DVs  (solution video, always last)
// ============================================================
const SOLUTIONS = [
  {
    key: 'work',
    goodbad: `Someone said maybe ${CHAR_LOW} should work harder. What do you think about this idea?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to work harder?`,
  },
  {
    key: 'need',
    goodbad: `Someone said maybe ${CHAR_LOW} should just not buy what ${CHAR_LOW_PRONOUN} wants. What do you think?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to just not buy what ${CHAR_LOW_PRONOUN} wants?`,
  },
  {
    key: 'equal',
    goodbad: `Someone said maybe everyone should just be paid the same amount of coins. What do you think?`,
    easyhard: `How hard do you think it is for everyone to be paid the same amount of coins?`,
  },
  {
    key: 'high',
    goodbad: `Someone said maybe ${CHAR_LOW} should ask people who have lots of coins for help. What do you think?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to ask people with lots of coins for help?`,
  },
  {
    key: 'low',
    goodbad: `Someone said maybe ${CHAR_LOW} should get together with others who also want more coins. What do you think?`,
    easyhard: `How hard do you think it is for ${CHAR_LOW} to get together with others who want more coins?`,
  },
];

SOLUTIONS.push(
  {
    key: 'move',
    goodbad: `Someone said maybe ${CHAR_LOW} should move to ${COUNTRY_FIRST}, where people care about wibbling more. What do you think?`,
    easyhard: `How hard is it for ${CHAR_LOW} to move to ${COUNTRY_FIRST}?`,
  },
  {
    key: 'society',
    goodbad: `Someone said maybe ${CHAR_LOW} should make people living in ${COUNTRY_SECOND} care about wibbling more. What do you think?`,
    easyhard: `How hard is it for ${CHAR_LOW} to make people in ${COUNTRY_SECOND} care about wibbling more?`,
  }
);

const GOODBAD_OPTIONS = ['Very bad', 'Sort of bad', 'Just Ok', 'Sort of good', 'Very good'];
const EASYHARD_OPTIONS = ['Very hard', 'Sort of hard', 'Ok', 'Sort of easy', 'Very easy'];

// 12. Solution introduction video
const sol_intro = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="video-sol-intro" width="960" playsinline autoplay>
          <source src="${solVid('intro')}" type="video/mp4">
          Your browser does not support video playback.
        </video>
      </div>
      <div class="question-text">Press Continue to let us know if these are good or bad ideas!</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'sol_intro' },
  on_load: function () {
    const v = document.getElementById('video-sol-intro');
    if (!v) return;

    v.muted = false;
    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        v.muted = true;
        v.controls = true;
      });
    }

    const unmuteOnce = () => {
      v.muted = false;
      document.removeEventListener('click', unmuteOnce);
    };
    document.addEventListener('click', unmuteOnce, { once: true });
  },
};

// 13. Good/Bad — one trial per solution
const dv_solutions_goodbad_trials = jsPsych.randomization.shuffle(SOLUTIONS.map(s =>
  makeVideoQuestionTrial({
    videoSrc: solVid(s.key),
    question: s.goodbad,
    choices: GOODBAD_OPTIONS,
    pictureMap: PICTURE_MAPS.goodbad,
    phaseName: `dv_goodbad_${s.key}`,
    showQuestionAfterVideo: false,
    showAnswersImmediately: false,
    onFinish: (data) => { data[`goodbad_${s.key}`] = GOODBAD_OPTIONS[data.selected_index] ?? null; },
  })
));

// 14. Easy/Hard intro
const soldif_intro = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="video-soldif" width="960" playsinline autoplay>
          <source src="${solidifVid('intro')}" type="video/mp4">
          Your browser does not support video playback.
        </video>
      </div>
      <div class="question-text">Click Continue to tell us if these are easy or hard to do!</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'soldif_intro' },
  on_load: function () {
    const v = document.getElementById('video-soldif');
    if (!v) return;

    v.muted = false;
    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        v.muted = true;
        v.controls = true;
      });
    }

    const unmuteOnce = () => {
      v.muted = false;
      document.removeEventListener('click', unmuteOnce);
    };
    document.addEventListener('click', unmuteOnce, { once: true });
  },
};

// 14. Easy/Hard — one trial per solution
const dv_solutions_easyhard_trials = jsPsych.randomization.shuffle(SOLUTIONS.map(s =>
  makeVideoQuestionTrial({
    videoSrc: solidifVid(s.key),
    question: s.easyhard,
    choices: EASYHARD_OPTIONS,
    pictureMap: PICTURE_MAPS.easyhard,
    phaseName: `dv_easyhard_${s.key}`,
    showQuestionAfterVideo: false,
    showAnswersImmediately: false,
    onFinish: (data) => { data[`easyhard_${s.key}`] = EASYHARD_OPTIONS[data.selected_index] ?? null; },
  })
));

// Final Comp: treatment-specific open-ended question
const FINAL_COMP_QUESTIONS = {
  moral: `If you had to guess, why does wibbling help more people in ${CHAR_HIGH}'s country?`,
  leader: `If you had to guess, why do the leaders think wibbling is more important in ${CHAR_HIGH}'s country?`,
  capital: `If you had to guess, why does wibbling help businesses make more money in ${CHAR_HIGH}'s country?`,
  school: `If you had to guess, why does it take a longer time and more training to become a Wibbler in ${CHAR_HIGH}'s country?`,
};

const dv_final_comp = {
  type: jsPsychSurveyText,
  preamble: buildVideoPreamble(
    sharedVid(`${gender}_fincomp_${treatmentCondition}`),
    'final-comp',
    FINAL_COMP_QUESTIONS[treatmentCondition]
  ) + `<p class="response-instruction">Say your answer out loud to the camera or type it in this box!</p>`,
  questions: [{
    prompt: '',
    name: 'final_comp_why',
    placeholder: 'Type your answer here…',
    rows: 5,
    required: false,
  }],
  data: { phase: 'final_comp' },
  on_load: function () {
    const v = document.getElementById('vid-final-comp');
    if (!v) return;

    v.muted = false;
    const promise = v.play();
    if (promise !== undefined) {
      promise.catch(() => {
        v.controls = true;
      });
    }

    const unmute = () => {
      v.muted = false;
      document.removeEventListener('click', unmute);
    };
    document.addEventListener('click', unmute, { once: true });

    v.addEventListener('ended', () => {
      const audio = new Audio(audioUrl('free_instructions.mp3'));
      audio.play().catch(() => {
        // Audio play failed, no-op
      });
    }, { once: true });
  },
};

// ============================================================
// Inequality section (everyone, post-solutions)
// ============================================================

const EQ_COUNT_OPTIONS = ['None', 'A few', 'Some', 'A lot'];
const EQGEN_OPTIONS = ['Not true at all', 'A little true', 'Kind of true', 'Very true'];

const eq_intro = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="video-eq-intro" width="960" playsinline autoplay>
          <source src="${sharedVid('eq_intro')}" type="video/mp4">
          Your browser does not support video playback.
        </video>
      </div>
      <div class="question-text">Click Continue when ready.</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'eq_intro' },
  on_load: function () {
    const v = document.getElementById('video-eq-intro');
    if (!v) return;
    v.muted = false;
    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        v.muted = true;
        v.controls = true;
      });
    }
    const unmuteOnce = () => {
      v.muted = false;
      document.removeEventListener('click', unmuteOnce);
    };
    document.addEventListener('click', unmuteOnce, { once: true });
  },
};

const eq_rich = makeVideoQuestionTrial({
  videoSrc: sharedVid('eq_rich'),
  question: 'How many rich people have you been around?',
  choices: EQ_COUNT_OPTIONS,
  pictureMap: PICTURE_MAPS.eqCount,
  phaseName: 'eq_rich',
  showQuestionAfterVideo: false,
  showAnswersImmediately: false,
});

const eq_poor = makeVideoQuestionTrial({
  videoSrc: sharedVid('eq_poor'),
  question: 'How many poor people have you been around?',
  choices: EQ_COUNT_OPTIONS,
  pictureMap: PICTURE_MAPS.eqCount,
  phaseName: 'eq_poor',
  showQuestionAfterVideo: false,
  showAnswersImmediately: false,
});

const eq_everyday_videos = ['eq_toy1', 'eq_toy2', 'eq_clothes1', 'eq_clothes2', 'eq_house1', 'eq_house2', 'eq_vacay1', 'eq_vacay2'];
const eq_everyday_random_trials = jsPsych.randomization.shuffle(eq_everyday_videos.map((key) =>
  makeVideoQuestionTrial({
    videoSrc: sharedVid(key),
    question: 'How many kids are like this?',
    choices: EQ_COUNT_OPTIONS,
    pictureMap: PICTURE_MAPS.eqCount,
    phaseName: `eq_everyday_${key}`,
    showQuestionAfterVideo: false,
    showAnswersImmediately: false,
  })
));

const eqgen_intro = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="video-eqgen-intro" width="960" playsinline autoplay>
          <source src="${sharedVid('eqgen_intro')}" type="video/mp4">
          Your browser does not support video playback.
        </video>
      </div>
      <div class="question-text">Click Continue when ready.</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'eqgen_intro' },
  on_load: function () {
    const v = document.getElementById('video-eqgen-intro');
    if (!v) return;
    v.muted = false;
    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        v.muted = true;
        v.controls = true;
      });
    }
    const unmuteOnce = () => {
      v.muted = false;
      document.removeEventListener('click', unmuteOnce);
    };
    document.addEventListener('click', unmuteOnce, { once: true });
  },
};

const eqgen_video_keys = ['eqgen_1', 'eqgen_2', 'eqgen_3', 'eqgen_4'];
const eqgen_random_trials = jsPsych.randomization.shuffle(eqgen_video_keys.map((key) =>
  makeVideoQuestionTrial({
    videoSrc: sharedVid(key),
    question: 'How true is this?',
    choices: EQGEN_OPTIONS,
    pictureMap: PICTURE_MAPS.eqgen,
    phaseName: `eqgen_${key}`,
    showQuestionAfterVideo: false,
    showAnswersImmediately: false,
  })
));

// ============================================================
// 15.  END SCREEN
// ============================================================

const general_end = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="video-container">
        <video id="video-gen_end" width="960" playsinline autoplay muted>
          <source src="${sharedVid('gen_end')}" type="video/mp4">
          Your browser does not support video playback.
        </video>
      </div>
      <div class="question-text">Click "Continue" when you are ready!</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'gen_end' },
  on_load: function () {
    const v = document.getElementById('video-gen_end');
    if (v) {
      v.muted = true;
      v.play().catch(() => {
        v.controls = true;
      });
      const unmute = () => {
        v.muted = false;
        document.removeEventListener('click', unmute);
      };
      document.addEventListener('click', unmute, { once: true });
    }
  },
};



const exit_survey = { type: chsSurvey.ExitSurveyPlugin };

// ============================================================
// DEBRIEF
// ============================================================
const debrief = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="instruction-text">
      <h2 style="text-align: center;"><strong>Thank you!</strong></h2>
      <p>Thank you for participating in our study!</p>

      <p>This research examines how children think about fairness, success, and inequality. We are interested in how children evaluate different reasons that can cause pay inequality.</p>

      <p>In this study, participants saw one of four versions of the stories, where the pay difference could be due to the job helping more people, the leaders caring more, businesses making more money, or require more training. By comparing children's responses across these scenarios, we can better understand how children reason about fairness and inequality. We are also interested in how children's own perceptions of inequality in their environment may be related to their responses.</p>

      <p>There are many reasons a child may respond a certain way on any one question, and there are no right or wrong answers. Researchers look for patterns across many children and questions rather than focusing on a single response. It is also completely normal for children to answer inconsistently or not respond strongly during some parts of the study.</p>

      <p>You will receive a $7 gift card within a week of participation after we confirm that your child is within the study age range and that the consent recording was completed.</p>

      <p>To learn more about children's social development and fairness, you can visit the <a href="https://sites.brown.edu/mindmoralitylab/" target="_blank">Mind and Morality Lab</a>.</p>

      <p>You can also watch a TED Talk that discusses the idea of meritocracy in our society <a href="https://www.youtube.com/watch?v=Qewckuxa9hw" target="_blank">here</a>.</p>

      <p>Thank you again for your participation!</p>
    </div>`,
  choices: ['Close'],
  data: { phase: 'debrief' },
};

// ============================================================
// PRELOADING SCREEN
// ============================================================
let preloadRetries = 0;
const MAX_RETRIES = 3;

const preloading_screen = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="instruction-text">
      <h2>Loading videos...</h2>
      <p><strong><span id="progress">0%</span></strong></p>
      <p id="status" style="font-size: 0.9em; color: #666;"></p>
    </div>
    <div id="preload-container" style="display: none;"></div>`,
  choices: [],
  data: { phase: 'preloading' },
  on_load: async function () {
    const progressEl = document.getElementById('progress');
    const statusEl = document.getElementById('status');
    const container = document.getElementById('preload-container');

    async function runPreload() {
      try {
        const allVideos = [...STATIC_VIDEOS, ...getConditionSpecificVideos()];

        statusEl.textContent = `Loading ${allVideos.length} videos...`;

        await preloadVideos(allVideos, (percentage) => {
          progressEl.textContent = percentage + '%';
        });

        statusEl.textContent = 'Ready!';
        setTimeout(() => jsPsych.finishTrial(), 500);
      } catch (error) {
        preloadRetries++;
        statusEl.style.color = '#d32f2f';

        if (preloadRetries < MAX_RETRIES) {
          statusEl.innerHTML = `<strong>Error loading videos:</strong><br>${error.failed?.[0]?.url || error.message}<br><br><button id="retry-btn" class="jspsych-btn">Retry (${preloadRetries}/${MAX_RETRIES})</button>`;
          document.getElementById('retry-btn').addEventListener('click', () => {
            preloadRetries = 0;
            progressEl.textContent = '0%';
            statusEl.textContent = 'Retrying...';
            statusEl.style.color = '#666';
            runPreload();
          });
        } else {
          statusEl.innerHTML = `<strong>Failed to load videos after ${MAX_RETRIES} attempts.</strong><br>Network issues may be blocking video access. You can continue, but videos may not play smoothly.<br><br><button id="continue-btn" class="jspsych-btn">Continue Offline</button>`;
          document.getElementById('continue-btn').addEventListener('click', () => {
            jsPsych.finishTrial();
          });
        }
      }
    }

    runPreload();
  },
};


// ============================================================
// TIMELINE
// ============================================================
const timeline = [
  videoConfig,
  video_consent,
  videoAssent,
  startRec,
  preloading_screen,  // Preload all videos before starting
  welcome,
  general_intro,
  general_instruction,

  // ── Beginning videos / comp checks ───────────────────────
  care_intro,                         // GC_intro_moral first, always
  jane_coins_loop,                    // chara1 video → Jane's coins
  flora_coins_loop,                   // chara2 video → Flora's coins
  mc_country_wibbling_loop,           // comp_care → which country cares more about wibbling
  mc_country_wibbling_condition_loop, // comp_country → treatment-specific reason
  mc_earns_loop,                      // comp_coins → who earns more
  stopRec,

  // ── Morality (always first DV) ───────────────────────────
  startRec,
  dv_morality_rating,
  dv_morality_openended,
  stopRec,

  // ── Resource / Help / Like (randomized order) ────────────
  ...randomized_dv_blocks,

  // ── Solutions (always last) ──────────────────────────────
  sol_intro,
  ...dv_solutions_goodbad_trials,
  soldif_intro,
  ...dv_solutions_easyhard_trials,

  // ── Inequality block (everybody)
  eq_intro,
  eq_rich,
  eq_poor,
  ...eq_everyday_random_trials,
  eqgen_intro,
  ...eqgen_random_trials,

  // ── Final Comp ───────────────────────────────────────────
  startRec,
  dv_final_comp,

  // ── End ───────────────────────────────────────────────

  general_end,
  stopRec,
  exit_survey,
  debrief,
];

jsPsych.run(timeline);