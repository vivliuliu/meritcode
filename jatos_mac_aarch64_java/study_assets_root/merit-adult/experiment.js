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
  show_progress_bar: true,
  on_finish: () => {
    jsPsych.data.addProperties({
      PROLIFIC_PID: PROLIFIC_PID,
    });
    // End study and redirect to the URL configured in JATOS (e.g., Prolific completion)
    jatos.endStudyAndRedirect("https://app.prolific.com/submissions/complete?cc=C10PADGH", jsPsych.data.get().json());
    // TODO change prolific URL
  }
});

// ── Gender & Job Type Assignment ───────────────────────────
let genderRaw = 'prefer_not_to_say';
let gender = 'G';
const DEV_CONDITION_ID = null;  // Set to 'GS', 'BW', etc. for testing; null for random
let jobType = ['S', 'W', 'A'][Math.floor(Math.random() * 3)];
let conditionId = gender + jobType; // may be overridden later (DEV_CONDITION_ID or demographics)

function refreshGenderDerivedValues() {
  CHAR_HIGH = gender === 'G' ? 'Jane' : 'James';
  CHAR_LOW = gender === 'G' ? 'Flora' : 'Fred';
  CHAR_LOW_PRONOUN = gender === 'G' ? 'she' : 'he';
}

function applyGenderFromDemographics(response) {
  const value = (response?.gender || 'Prefer not to say').toLowerCase();
  if (value === 'male') {
    genderRaw = 'male';
    gender = 'B';
  } else if (value === 'female') {
    genderRaw = 'female';
    gender = 'G';
  } else {
    genderRaw = 'prefer_not_to_say';
    gender = 'G';
  }

  conditionId = DEV_CONDITION_ID || (gender + jobType);
  refreshGenderDerivedValues();
  if (typeof rebuildGenderDependentStudyState === 'function') {
    rebuildGenderDependentStudyState();
  }
  jsPsych.data.addProperties({ gender, genderRaw, jobType, conditionId });
}

function replaceTimelineReference(oldValue, newValue) {
  const candidateArrays = [];
  if (typeof timeline !== 'undefined' && Array.isArray(timeline)) candidateArrays.push(timeline);
  if (Array.isArray(window.__studyTimeline)) candidateArrays.push(window.__studyTimeline);

  for (const target of candidateArrays) {
    for (let i = 0; i < target.length; i++) {
      if (target[i] === oldValue) {
        target[i] = newValue;
      }
    }
  }
}

function rebuildGenderDependentStudyState() {
  const rebuildCharacterMap = () => {
    Object.keys(PICTURE_MAPS.characters).forEach((key) => delete PICTURE_MAPS.characters[key]);
    Object.assign(PICTURE_MAPS.characters, getCharacterPictureMap());
  };

  rebuildCharacterMap();

  const oldJaneCoinsLoop = jane_coins_loop;
  jane_coins_loop = makeRetryLoop(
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
  replaceTimelineReference(oldJaneCoinsLoop, jane_coins_loop);

  const oldFloraCoinsLoop = flora_coins_loop;
  flora_coins_loop = makeRetryLoop(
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
  replaceTimelineReference(oldFloraCoinsLoop, flora_coins_loop);

  const oldMCOptions = MC_OPTIONS;
  MC_OPTIONS = [CHAR_HIGH, CHAR_LOW, 'Both'];
  const oldMcLivesLoop = mc_lives_loop;
  mc_lives_loop = makeRetryLoop(
    (isRetry) => makeVideoQuestionTrial({
      videoSrc: VIDEOS.comp_country,
      question: `Who lives in the country that loves ${ZAZZ_OPTIONS[0].toLowerCase()}?`,
      choices: MC_OPTIONS,
      pictureMap: PICTURE_MAPS.characters,
      phaseName: 'comp_who_lives',
      isRetry,
      audioContext: 'lives',
      correctFn: ({ selectedIndex }) => {
        const selected = MC_OPTIONS[selectedIndex];
        const expected = (treatmentCondition === 'value') ? CHAR_HIGH : 'Both';
        return selected === expected;
      },
      onFinish: (data) => {
        data.response = MC_OPTIONS[data.selected_index] ?? null;
        const expected = (treatmentCondition === 'value') ? CHAR_HIGH : 'Both';
        data.correct = data.response === expected;
      },
    }),
    (data) => data.correct === true
  );
  replaceTimelineReference(oldMcLivesLoop, mc_lives_loop);

  const oldEarnsOptions = EARNS_OPTIONS;
  EARNS_OPTIONS = [CHAR_HIGH, CHAR_LOW, 'Same'];
  const oldMcEarnsLoop = mc_earns_loop;
  mc_earns_loop = makeRetryLoop(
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
  replaceTimelineReference(oldMcEarnsLoop, mc_earns_loop);

  const oldWhoWorksCorrect = WHO_WORKS_CORRECT;
  WHO_WORKS_CORRECT = { merit: CHAR_HIGH, value: 'Both', control: 'Both' }[treatmentCondition];
  const oldMcWorksLoop = mc_works_loop;
  mc_works_loop = makeRetryLoop(
    (isRetry) => makeVideoQuestionTrial({
      videoSrc: VIDEOS.comp_work,
      question: `Who works hard?`,
      choices: MC_OPTIONS,
      pictureMap: PICTURE_MAPS.characters,
      phaseName: 'comp_who_works',
      isRetry,
      audioContext: 'works',
      correctFn: ({ selectedIndex }) => MC_OPTIONS[selectedIndex] === WHO_WORKS_CORRECT,
      onFinish: (data) => {
        data.response = MC_OPTIONS[data.selected_index] ?? null;
        data.correct = data.response === WHO_WORKS_CORRECT;
      },
    }),
    (data) => data.correct === true
  );
  replaceTimelineReference(oldMcWorksLoop, mc_works_loop);

  const oldMoralityRating = dv_morality_rating;
  dv_morality_rating = makeVideoQuestionTrial({
    videoSrc: conditionVid('moral', true),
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
  replaceTimelineReference(oldMoralityRating, dv_morality_rating);

  const oldResourceChoice = dv_resource_choice;
  CHANGE_OPTIONS = [`${CHAR_HIGH} gets more`, `${CHAR_LOW} gets more`, 'They get the same'];
  dv_resource_choice = makeVideoQuestionTrial({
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
  replaceTimelineReference(oldResourceChoice, dv_resource_choice);

  const oldResourceFollowup = dv_resource_followup;
  const newResourceFollowup = {
    timeline: [makeVideoQuestionTrial({
      videoSrc: conditionVid('resource2', true),
      question: `Would you have ${CHAR_HIGH} get more, ${CHAR_LOW} get more, or have them get the same amount?`,
      choices: CHANGE_OPTIONS,
      pictureMap: (() => {
        const highPic = gender === 'G' ? 'cJane' : 'cJames';
        const lowPic = gender === 'G' ? 'cFlora' : 'cFred';
        const bothPic = gender === 'G' ? 'cGBoth' : 'cBBoth';
        return {
          [CHANGE_OPTIONS[0]]: highPic,
          [CHANGE_OPTIONS[1]]: lowPic,
          [CHANGE_OPTIONS[2]]: bothPic
        };
      })(),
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
  dv_resource_followup = newResourceFollowup;
  replaceTimelineReference(oldResourceFollowup, newResourceFollowup);

  const oldResourceBlock = dv_resource_block;
  dv_resource_block = { timeline: [dv_resource_choice, dv_resource_followup] };
  replaceTimelineReference(oldResourceBlock, dv_resource_block);

  const oldHelpRating = dv_help_rating;
  dv_help_rating = makeVideoQuestionTrial({
    videoSrc: conditionVid('help', true),
    question: `Do you think people like <strong>${CHAR_HIGH}</strong>, who have more coins,
                should help people like <strong>${CHAR_LOW}</strong>, who have less coins?`,
    choices: HELP_OPTIONS,
    pictureMap: PICTURE_MAPS.yesno,
    phaseName: 'dv_help_rating',
    showQuestionAfterVideo: false,
    onFinish: (data) => {
      data.response_help = HELP_OPTIONS[data.selected_index] ?? null;
    },
  });
  replaceTimelineReference(oldHelpRating, dv_help_rating);

  const oldHelpHow = dv_help_how;
  dv_help_how = {
    type: jsPsychSurveyText,
    preamble: buildVideoPreamble(conditionVid('help2', true), 'help-how',
      `How can <strong>${CHAR_HIGH}</strong> help <strong>${CHAR_LOW}</strong>?`) +
      `<p class="response-instruction">Please type your answer in this box:</p>`,
    questions: [{
      prompt: '', name: 'help_how',
      placeholder: 'Type your ideas here…', rows: 5, required: false,
    }],
    data: { phase: 'dv_help_how' },
    on_load: function () {
      const v = document.getElementById('vid-help-how');
      if (!v) return;
    },
  };
  replaceTimelineReference(oldHelpHow, dv_help_how);

  const oldHelpBlock = dv_help_block;
  dv_help_block = {
    timeline: [dv_help_rating, {
      timeline: [dv_help_how],
      conditional_function: function () {
        const prev = jsPsych.data.get().filter({ phase: 'dv_help_rating' }).last(1).values()[0];
        return prev?.response_help === 'Yes';
      },
    }]
  };
  replaceTimelineReference(oldHelpBlock, dv_help_block);

  const oldLikeJane = dv_like_jane;
  dv_like_jane = makeVideoQuestionTrial({
    videoSrc: conditionVid('likeA', true),
    question: `How much do you like <strong>${CHAR_HIGH}</strong>?`,
    choices: LIKE_OPTIONS,
    pictureMap: PICTURE_MAPS.like,
    phaseName: 'dv_like_jane',
    showQuestionAfterVideo: false,
    onFinish: (data) => { data.response_like_jane = LIKE_OPTIONS[data.selected_index] ?? null; },
  });
  replaceTimelineReference(oldLikeJane, dv_like_jane);

  const oldLikeFlora = dv_like_flora;
  dv_like_flora = makeVideoQuestionTrial({
    videoSrc: conditionVid('likeB', true),
    question: `How much do you like <strong>${CHAR_LOW}</strong>?`,
    choices: LIKE_OPTIONS,
    pictureMap: PICTURE_MAPS.like,
    phaseName: 'dv_like_flora',
    showQuestionAfterVideo: false,
    onFinish: (data) => { data.response_like_flora = LIKE_OPTIONS[data.selected_index] ?? null; },
  });
  replaceTimelineReference(oldLikeFlora, dv_like_flora);

  const oldLikeBlock = dv_like_block;
  dv_like_block = { timeline: [dv_like_jane, dv_like_flora] };
  replaceTimelineReference(oldLikeBlock, dv_like_block);

  const oldRandomizedBlocks = randomized_dv_blocks;
  randomized_dv_blocks = jsPsych.randomization.shuffle([
    dv_resource_block,
    dv_help_block,
    dv_like_block,
  ]);
  replaceTimelineReference(oldRandomizedBlocks, randomized_dv_blocks);

  SOLUTIONS = [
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

  if (treatmentCondition === 'value') {
    SOLUTIONS.push(
      {
        key: 'skill',
        goodbad: `Someone said maybe ${CHAR_LOW} should learn to play ${ZAZZ_OPTIONS[0].toLowerCase()}. What do you think?`,
        easyhard: `How hard is it for ${CHAR_LOW} to learn ${ZAZZ_OPTIONS[0].toLowerCase()}?`,
      },
      {
        key: 'move',
        goodbad: `Someone said maybe ${CHAR_LOW} should move to ${COUNTRY_FIRST}, where they care about ${ZAZZ_OPTIONS[0].toLowerCase()}. What do you think?`,
        easyhard: `How hard is it for ${CHAR_LOW} to move to ${COUNTRY_FIRST}?`,
      },
      {
        key: 'society',
        goodbad: `Someone said maybe ${CHAR_LOW} should make people living in ${COUNTRY_SECOND} care about ${ZAZZ_OPTIONS[0].toLowerCase()}. What do you think?`,
        easyhard: `How hard is it for ${CHAR_LOW} to make people in ${COUNTRY_SECOND} care about ${ZAZZ_OPTIONS[0].toLowerCase()}?`,
      }
    );
  }
}

// Dev override for condition ID
if (DEV_CONDITION_ID) {
  conditionId = DEV_CONDITION_ID;
  gender = conditionId[0];
  jobType = conditionId[1];
}


// ── Treatment conditions (merit/value/control), assigned randomly ─
const TREATMENTS = ['merit', 'value', 'control'];
const DEV_TREATMENT = null;  // Set to 'merit', 'value', 'control' for testing; null for random

function assignTreatmentRandomly() {
  // Randomly sample one treatment from the three available
  return jsPsych.randomization.sampleWithoutReplacement(TREATMENTS, 1)[0];
}



// Mapping for condition folder names
const CONDITION_FOLDER_MAP = {
  'GS': '1_GS', 'GW': '2_GW', 'GA': '3_GA',
  'BS': '4_BS', 'BW': '5_BW', 'BA': '6_BA'
};

// Assign treatment randomly
let treatmentCondition = DEV_TREATMENT || assignTreatmentRandomly();

jsPsych.data.addProperties({ gender, jobType, conditionId, treatmentCondition });



// ── Global retry state tracker ─────────────────────────────────
window._currentRetryState = false;

// ── Character names & coin values ───────────────────────────
let CHAR_HIGH = gender === 'G' ? 'Jane' : 'James';
let CHAR_LOW = gender === 'G' ? 'Flora' : 'Fred';
let CHAR_LOW_PRONOUN = gender === 'G' ? 'she' : 'he';
const COINS_HIGH = 10;
const COINS_LOW = 5;

// ── Video & asset path builder ─────────────────────────────────
// Use local stimuli folder (relative to this script): merit-adult/stimuli
const STIMULI_BASE_URL = './stimuli/';
const VIDEOS_BASE_URL = `${STIMULI_BASE_URL}videos/`;
const PICTURES_BASE_URL = `${STIMULI_BASE_URL}pictures/`;
const AUDIO_BASE_URL = `${STIMULI_BASE_URL}audio/`;

// Condition-specific videos (from condition folders: 1_GS, 2_GW, etc.)
function conditionVid(name, hasCondition = true) {
  const folder = CONDITION_FOLDER_MAP[conditionId];
  if (hasCondition) {
    return `${VIDEOS_BASE_URL}${folder}/${conditionId}_${name}_${treatmentCondition}.mp4`;
  }
  return `${VIDEOS_BASE_URL}${folder}/${conditionId}_${name}.mp4`;
}

// Shared videos (from 0_Shared folder)
function sharedVid(name) {
  return `${VIDEOS_BASE_URL}0_Shared/${name}.mp4`;
}

// Solution video key categories:
//   SOL_GENDER_KEYS      -> prefixed by gender only (G_ / B_)
//   SOL_CONDITION_KEYS   -> prefixed by gender x jobType (GS_ / GW_ / BA_ / etc.)
const SOL_GENDER_KEYS = new Set(["intro", "need", "equal", "high", "low"]);
const SOL_CONDITION_KEYS = new Set(["work", "skill", "move", "society"]);

// Solution videos (from 0_Shared folder)
function solVid(name) {
  const cleanName = name.startsWith("sol_") ? name.slice(4) : name;
  if (SOL_CONDITION_KEYS.has(cleanName)) {
    const folder = CONDITION_FOLDER_MAP[conditionId];
    return `${VIDEOS_BASE_URL}${folder}/${conditionId}_sol_${cleanName}.mp4`;
  }
  if (SOL_GENDER_KEYS.has(cleanName)) {
    return `${VIDEOS_BASE_URL}0_Shared/${gender}_sol_${cleanName}.mp4`;
  }
  return `${VIDEOS_BASE_URL}0_Shared/sol_${cleanName}.mp4`;
}

// Solution difficulty videos (from 0_Shared folder) - same prefix logic.
function solidifVid(name) {
  const cleanName = name.startsWith("soldif_") ? name.slice(7) : name;
  if (SOL_CONDITION_KEYS.has(cleanName)) {
    const folder = CONDITION_FOLDER_MAP[conditionId];
    return `${VIDEOS_BASE_URL}${folder}/${conditionId}_soldif_${cleanName}.mp4`;
  }
  if (SOL_GENDER_KEYS.has(cleanName)) {
    return `${VIDEOS_BASE_URL}0_Shared/${gender}_soldif_${cleanName}.mp4`;
  }
  return `${VIDEOS_BASE_URL}0_Shared/soldif_${cleanName}.mp4`;
}

// Audio files
function audioUrl(file) {
  return `${AUDIO_BASE_URL}${file}`;
}

// Audio mapping for response buttons (text → audio filename, without .mp3)
const AUDIO_MAP = {
  // Zazz options
  'Basketball': 'vBasketball',
  'Baseball': 'vBaseball',
  'Books': 'vBooks',
  'Paintings': 'vPaintings',
  'Sneakers': 'vSneakers',
  'Coats': 'vCoats',
  'Something Else': 'vSomethingElse',

  // Character names
  'Jane': 'vJane',
  'James': 'vJames',
  'Flora': 'vFlora',
  'Fred': 'vFred',
  'Both': 'vBothWorkHard',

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
  intro: conditionVid('country1', false),
  chara1: conditionVid('chara1', true),
  chara2: conditionVid('chara2', true),
  comp_country: conditionVid('comp_country', false),
  comp_coins: conditionVid('comp_coins', false),
  comp_work: conditionVid('comp_work', false),
};

// ── Picture helpers for dynamic character and job-type pictures ─────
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

function getJobTypePictureMap() {
  const maps = {
    'S': { 'Basketball': 'cBasketball', 'Baseball': 'cBaseball', 'Something Else': 'cElse' },
    'W': { 'Sneakers': 'cSneakers', 'Coats': 'cCoats', 'Something Else': 'cElse' },
    'A': { 'Books': 'cBooks', 'Paintings': 'cPaintings', 'Something Else': 'cElse' }
  };
  return maps[jobType];
}

// ── Picture mappings for answer choices ─────────────────────
const PICTURE_MAPS = {
  zazz: getJobTypePictureMap(),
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
  conditionVid('country1', false),
  conditionVid('comp_country', false),
  conditionVid('comp_coins', false),
  conditionVid('comp_work', false),
  solVid('intro'),
  solidifVid('intro'),
  sharedVid('gen_end'),
];

// ── Condition-specific videos (loaded per condition) ────────
function getConditionSpecificVideos() {
  const baseVideos = [
    conditionVid('chara1', true),
    conditionVid('chara2', true),
    conditionVid('moral', true),
    conditionVid('resource', true),
    conditionVid('resource2', true),
    conditionVid('help', true),
    conditionVid('help2', true),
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
  ];

  // Condition-specific moral2
  if (treatmentCondition === 'merit' || treatmentCondition === 'value') {
    baseVideos.push(conditionVid('moral2', true));
  }

  // Treatment-specific videos
  if (treatmentCondition === 'value') {
    baseVideos.push(conditionVid('country2', false));
    baseVideos.push(solVid('skill'));
    baseVideos.push(solVid('move'));
    baseVideos.push(solVid('society'));
    baseVideos.push(solidifVid('skill'));
    baseVideos.push(solidifVid('move'));
    baseVideos.push(solidifVid('society'));
  }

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
  audioContext = null,
}) {
  // Unique ID so multiple video trials on the same page don't clash
  const uid = 'vq_' + Math.random().toString(36).slice(2, 8);
  const hasVideo = Boolean(typeof videoSrc === 'function' ? videoSrc() : videoSrc);

  const getResolvedVideoSrc = () => typeof videoSrc === 'function' ? videoSrc() : videoSrc;
  const getResolvedQuestion = () => typeof question === 'function' ? question() : question;
  const getResolvedChoices = () => typeof choices === 'function' ? choices() : choices;
  const getResolvedPictureMap = () => typeof pictureMap === 'function' ? pictureMap() : pictureMap;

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
        const resolvedChoices = getResolvedChoices();
        const resolvedPictureMap = getResolvedPictureMap();
        const choiceBtns = resolvedChoices.map((c, i) => {
          const pictureName = resolvedPictureMap ? resolvedPictureMap[c] : null;
          if (pictureName) {
            return `<button class="choice-btn" data-index="${i}">
                      <img src="${PICTURES_BASE_URL}${pictureName}.png" alt="${c}" class="choice-picture">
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

      const videoMarkup = hasVideo ? `
        <div class="video-container">
          <video id="vid-${uid}" width="960" playsinline muted>
          <source src="${getResolvedVideoSrc()}" type="video/mp4">
            Your browser does not support video playback.
          </video>
          <button class="replay-btn" id="replay-${uid}" style="display: none;">↺ Replay video</button>
        </div>` : '';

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
          ${videoMarkup}
          <div class="question-text${hasVideo && showQuestionAfterVideo ? ' hidden-question' : ''}" id="question-${uid}">${getResolvedQuestion()}</div>
          <div id="answers-${uid}" class="answer-area${(hasVideo && !showAnswersImmediately) ? ' hidden-answers' : ''}">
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
          let audioFile = null;

          // Special case: context-dependent audio for 'Both'
          if (choiceText === 'Both' && audioContext) {
            const contextAudioMap = {
              'lives': 'vBothLiveThere',
              'works': 'vBothWorkHard',
            };
            audioFile = contextAudioMap[audioContext];
          }

          // If not found via context, check AUDIO_MAP directly
          if (!audioFile) {
            audioFile = AUDIO_MAP[choiceText];
          }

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

      if (hasVideo) {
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
      } else if (area) {
        area.classList.remove('hidden-answers');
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
// 2.  CONSENT
// ============================================================
const CONSENT_REDIRECT_URL = "https://app.prolific.com/submissions/complete?cc=C10PADGH";

var check_consent = function (elem) {
  // Check if the "agree" radio button is selected
  if (document.getElementById('consent_agree_checkbox').checked) {
    var consent = "yes";
    console.log("My participant said", consent);
    jsPsych.data.addProperties({ consent: "true" });
    // Return true to allow jsPsych to continue to next component
    return true;
  }
  // Check if the "disagree" radio button is selected
  else if (document.getElementById('consent_disagree_checkbox').checked) {
    var consent = "no";

    console.log("My participant said", consent);
    jsPsych.data.addProperties({ consent: "no" });

    // User did not consent - redirect using JATOS
    alert("You have chosen not to participate in this study. You will be redirected.");

    // Use JATOS end study with redirect
    if (typeof jatos !== 'undefined' && jatos.endStudyAndRedirect) {
      // This will use the "End Redirect URL" configured in JATOS study properties
      jatos.endStudyAndRedirect(CONSENT_REDIRECT_URL, jsPsych.data.get().json());
    } else {
      // Fallback if JATOS is not available
      alert("JATOS is not available. Please close this window.");
      window.close();
    }
    return false;
  }
  else {
    // No selection made
    alert("Please select either YES or NO to continue.");
    return false;
  }
};

// declare the block.
var consent_trial = {
  type: jsPsychExternalHtml,
  url: "consent_doc_revised.html",
  cont_btn: "start",
  check_fn: check_consent
};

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
// 3.  INTRO → Comp check: What do people in Zazz care about?
// ============================================================
const JOB_TYPE_OPTIONS = {
  'S': ['Basketball', 'Baseball', 'Something Else'],
  'W': ['Sneakers', 'Coats', 'Something Else'],
  'A': ['Books', 'Paintings', 'Something Else']
};
const ZAZZ_OPTIONS = JOB_TYPE_OPTIONS[jobType];

// Country names by job type
const COUNTRY_NAMES = {
  'S': { first: 'Zazz', second: 'Gorp' },
  'W': { first: 'Flurp', second: 'Dax' },
  'A': { first: 'Gorp', second: 'Tez' }
};
const COUNTRY_FIRST = COUNTRY_NAMES[jobType].first;
const COUNTRY_SECOND = COUNTRY_NAMES[jobType].second;

const zazz_check_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: VIDEOS.intro,
    question: `What do people living in <strong>${COUNTRY_FIRST}</strong> care about?`,
    choices: ZAZZ_OPTIONS,
    pictureMap: PICTURE_MAPS.zazz,
    phaseName: 'comp_zazz',
    isRetry,
    correctFn: ({ selectedIndex }) => selectedIndex === 0,
    onFinish: (data) => {
      data.response_zazz = ZAZZ_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response_zazz === ZAZZ_OPTIONS[0];
    },
  }),
  (data) => data.correct === true
);

const zazz_check_loop2 = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: conditionVid('country2', false),
    question: `What do people living in <strong>${COUNTRY_SECOND}</strong> care about?`,
    choices: ZAZZ_OPTIONS,
    pictureMap: PICTURE_MAPS.zazz,
    phaseName: 'comp_zazz_country2',
    isRetry,
    correctFn: ({ selectedIndex }) => selectedIndex === 1,
    onFinish: (data) => {
      data.response_zazz_country2 = ZAZZ_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response_zazz_country2 === ZAZZ_OPTIONS[1];
    },
  }),
  (data) => data.correct === true
);


// ============================================================
// 4.  CHARA1 → Comp check: How many coins does Jane earn?
// ============================================================
let jane_coins_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: () => conditionVid('chara1', true),
    question: () => `How many coins does <strong>${CHAR_HIGH}</strong> earn per week?`,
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
// 5.  CHARA2 → Comp check: How many coins does Flora earn?
// ============================================================
let flora_coins_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: () => conditionVid('chara2', true),
    question: () => `How many coins does <strong>${CHAR_LOW}</strong> earn per week?`,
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
// 6–8.  MC comp checks (one per page, each retries)
// ============================================================
let MC_OPTIONS = [CHAR_HIGH, CHAR_LOW, 'Both'];

// Who lives in the country that loves basketball?
let mc_lives_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: () => conditionVid('comp_country', false),
    question: () => `Who lives in the country that loves ${ZAZZ_OPTIONS[0].toLowerCase()}?`,
    choices: () => MC_OPTIONS,
    pictureMap: () => PICTURE_MAPS.characters,
    phaseName: 'comp_who_lives',
    isRetry,
    audioContext: 'lives',
    correctFn: ({ selectedIndex }) => {
      const selected = MC_OPTIONS[selectedIndex];
      const expected = (treatmentCondition === 'value') ? CHAR_HIGH : 'Both';
      return selected === expected;
    },
    onFinish: (data) => {
      data.response = MC_OPTIONS[data.selected_index] ?? null;
      const expected = (treatmentCondition === 'value') ? CHAR_HIGH : 'Both';
      data.correct = data.response === expected;
    },
  }),
  (data) => data.correct === true
);

// Who earns more coins?
let EARNS_OPTIONS = [CHAR_HIGH, CHAR_LOW, 'Same'];

let mc_earns_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: () => conditionVid('comp_coins', false),
    question: () => `Who earns more coins?`,
    choices: () => EARNS_OPTIONS,
    pictureMap: () => PICTURE_MAPS.characters,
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

// Who works hard?
//   merit   → Jane/James only  (CHAR_HIGH)
//   value   → Both work hard
//   control → Both work hard
let WHO_WORKS_CORRECT = { merit: CHAR_HIGH, value: 'Both', control: 'Both' }[treatmentCondition];

let mc_works_loop = makeRetryLoop(
  (isRetry) => makeVideoQuestionTrial({
    videoSrc: () => conditionVid('comp_work', false),
    question: () => `Who works hard?`,
    choices: () => MC_OPTIONS,
    pictureMap: () => PICTURE_MAPS.characters,
    phaseName: 'comp_who_works',
    isRetry,
    audioContext: 'works',
    correctFn: ({ selectedIndex }) => MC_OPTIONS[selectedIndex] === WHO_WORKS_CORRECT,
    onFinish: (data) => {
      data.response = MC_OPTIONS[data.selected_index] ?? null;
      data.correct = data.response === WHO_WORKS_CORRECT;
    },
  }),
  (data) => data.correct === true
);


// ============================================================
// 9.  DV: Morality rating  (always first DV)
// ============================================================
const MORALITY_OPTIONS = ['Very not ok', 'A little not ok', 'A little ok', 'Very ok'];

let dv_morality_rating = makeVideoQuestionTrial({
  videoSrc: conditionVid('moral', true),
  question: () => `Do you think it's ok or not ok that <strong>${CHAR_HIGH}</strong> earns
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
  preamble: buildVideoPreamble(conditionVid('moral2', true), 'moral-oe',
    `Can you tell me why you think that?`) +
    `<p class="response-instruction">Please type your answer in this box:</p>`,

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
  },
};


// ============================================================
// 11.  RANDOMIZED DVs  (charaboth video, one per page)
// ============================================================

// ── 11a. Resource Distribution ───────────────────────────────
const RESOURCE_OPTIONS = ['Keep it', 'Change it'];

let dv_resource_choice = makeVideoQuestionTrial({
  videoSrc: conditionVid('resource', true),
  question: () => `Imagine you could decide how many coins <strong>${CHAR_HIGH}</strong>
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

let CHANGE_OPTIONS = [`${CHAR_HIGH} gets more`, `${CHAR_LOW} gets more`, 'They get the same'];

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

let dv_resource_followup = {
  timeline: [makeVideoQuestionTrial({
    videoSrc: conditionVid('resource2', true),
    question: () => `Would you have ${CHAR_HIGH} get more, ${CHAR_LOW} get more, or have them get the same amount?`,
    choices: () => CHANGE_OPTIONS,
    pictureMap: () => getResourceChangePictureMap(),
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

let dv_resource_block = { timeline: [dv_resource_choice, dv_resource_followup] };

// ── 11b. Help ────────────────────────────────────────────────
const HELP_OPTIONS = ['Yes', 'No'];

let dv_help_rating = makeVideoQuestionTrial({
  videoSrc: conditionVid('help', true),
  question: () => `Do you think people like <strong>${CHAR_HIGH}</strong>, who have more coins,
              should help people like <strong>${CHAR_LOW}</strong>, who have less coins?`,
  choices: HELP_OPTIONS,
  pictureMap: PICTURE_MAPS.yesno,
  phaseName: 'dv_help_rating',
  showQuestionAfterVideo: false,
  onFinish: (data) => {
    data.response_help = HELP_OPTIONS[data.selected_index] ?? null;
  },
});

let dv_help_how = {
  type: jsPsychSurveyText,
  preamble: () => buildVideoPreamble(conditionVid('help2', true), 'help-how',
    `How can <strong>${CHAR_HIGH}</strong> help <strong>${CHAR_LOW}</strong>?`) +
    `<p class="response-instruction">Please type your answer in this box:</p>`,
  questions: [{
    prompt: '', name: 'help_how',
    placeholder: 'Type your ideas here…', rows: 5, required: false,
  }],
  data: { phase: 'dv_help_how' },
  on_load: function () {
    const v = document.getElementById('vid-help-how');
    if (!v) return;
  },
};

let dv_help_block = {
  timeline: [dv_help_rating, {
    timeline: [dv_help_how],
    conditional_function: function () {
      const prev = jsPsych.data.get().filter({ phase: 'dv_help_rating' }).last(1).values()[0];
      return prev?.response_help === 'Yes';
    },
  }]
};

// ── 11c. Like ────────────────────────────────────────────────
const LIKE_OPTIONS = ['Not at all', 'Small amount', 'Medium amount', 'Large amount'];

let dv_like_jane = makeVideoQuestionTrial({
  videoSrc: conditionVid('likeA', true),
  question: () => `How much do you like <strong>${CHAR_HIGH}</strong>?`,
  choices: LIKE_OPTIONS,
  pictureMap: PICTURE_MAPS.like,
  phaseName: 'dv_like_jane',
  showQuestionAfterVideo: false,
  onFinish: (data) => { data.response_like_jane = LIKE_OPTIONS[data.selected_index] ?? null; },
});

let dv_like_flora = makeVideoQuestionTrial({
  videoSrc: conditionVid('likeB', true),
  question: () => `How much do you like <strong>${CHAR_LOW}</strong>?`,
  choices: LIKE_OPTIONS,
  pictureMap: PICTURE_MAPS.like,
  phaseName: 'dv_like_flora',
  showQuestionAfterVideo: false,
  onFinish: (data) => { data.response_like_flora = LIKE_OPTIONS[data.selected_index] ?? null; },
});

let dv_like_block = { timeline: [dv_like_jane, dv_like_flora] };

// ── Shuffle the 3 blocks ──────────────────────────────────────
let randomized_dv_blocks = jsPsych.randomization.shuffle([
  dv_resource_block,
  dv_help_block,
  dv_like_block,
]);


// ============================================================
// 12–14.  SOLUTION DVs  (solution video, always last)
// ============================================================
let SOLUTIONS = [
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

if (treatmentCondition === 'value') {
  SOLUTIONS.push(
    {
      key: 'skill',
      goodbad: `Someone said maybe ${CHAR_LOW} should learn to play ${ZAZZ_OPTIONS[0].toLowerCase()}. What do you think?`,
      easyhard: `How hard is it for ${CHAR_LOW} to learn ${ZAZZ_OPTIONS[0].toLowerCase()}?`,
    },
    {
      key: 'move',
      goodbad: `Someone said maybe ${CHAR_LOW} should move to ${COUNTRY_FIRST}, where they care about ${ZAZZ_OPTIONS[0].toLowerCase()}. What do you think?`,
      easyhard: `How hard is it for ${CHAR_LOW} to move to ${COUNTRY_FIRST}?`,
    },
    {
      key: 'society',
      goodbad: `Someone said maybe ${CHAR_LOW} should make people living in ${COUNTRY_SECOND} care about ${ZAZZ_OPTIONS[0].toLowerCase()}. What do you think?`,
      easyhard: `How hard is it for ${CHAR_LOW} to make people in ${COUNTRY_SECOND} care about ${ZAZZ_OPTIONS[0].toLowerCase()}?`,
    }
  );
}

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

// ============================================================
// Inequality section (everyone, post-solutions)
// ============================================================

const EQ_COUNT_OPTIONS = ['None', 'A few', 'Some', 'A lot'];
const EQGEN_OPTIONS = ['Not true at all', 'A little true', 'Kind of true', 'Very true'];

function eqQuestionMarkup(imageKey, prompt) {
  return `
    <img src="${PICTURES_BASE_URL}${imageKey}.png" alt="${prompt}" class="eq-question-image">
    <div class="eq-question-caption">${prompt}</div>`;
}

const eq_intro = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="question-text eq-intro-text">Now I’m going to ask you about the type of people you see in your town.</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'eq_intro' },
};

const eq_rich = makeVideoQuestionTrial({
  videoSrc: null,
  question: eqQuestionMarkup('eq_rich', 'How many rich people are in your town?'),
  choices: EQ_COUNT_OPTIONS,
  pictureMap: PICTURE_MAPS.eqCount,
  phaseName: 'eq_rich',
  showQuestionAfterVideo: false,
  showAnswersImmediately: true,
});

const eq_poor = makeVideoQuestionTrial({
  videoSrc: null,
  question: eqQuestionMarkup('eq_poor', 'How many poor people are in your town?'),
  choices: EQ_COUNT_OPTIONS,
  pictureMap: PICTURE_MAPS.eqCount,
  phaseName: 'eq_poor',
  showQuestionAfterVideo: false,
  showAnswersImmediately: true,
});

const EQ_EVERYDAY_PROMPTS = {
  eq_toy1: 'Some people have the newest and coolest gadgets or devices.',
  eq_toy2: 'Some people have gadgets or devices that are old, shared, or broken.',
  eq_clothes1: 'Some people have brand-new bags, clothes, and fancy shoes.',
  eq_clothes2: 'Some people have older bags, clothes, or shoes that are a little bit broken or too small.',
  eq_house1: 'Some people live in very big houses with their own backyard and a big room all to themselves.',
  eq_house2: 'Some people live in small homes where they have to share their room or don’t have a place to relax outside.',
  eq_vacay1: 'Some people go on airplanes for vacations or go to fun places like theme parks during break.',
  eq_vacay2: 'Some people stay home during breaks and don’t really go anywhere.',
};

const eq_everyday_videos = Object.keys(EQ_EVERYDAY_PROMPTS);
const eq_everyday_random_trials = jsPsych.randomization.shuffle(eq_everyday_videos.map((key) =>
  makeVideoQuestionTrial({
    videoSrc: null,
    question: eqQuestionMarkup(key, EQ_EVERYDAY_PROMPTS[key]),
    choices: EQ_COUNT_OPTIONS,
    pictureMap: PICTURE_MAPS.eqCount,
    phaseName: `eq_everyday_${key}`,
    showQuestionAfterVideo: false,
    showAnswersImmediately: true,
  })
));

const eqgen_intro = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="video-question-wrap">
      <div class="question-text eq-intro-text">Now, you will read some statements from what other people have said. They might be true, or they might be not true. For each one, I want you to tell me how true you think they are.</div>
    </div>`,
  choices: ['Continue →'],
  data: { phase: 'eqgen_intro' },
};

const EQGEN_PROMPTS = {
  eqgen_1: 'Almost all the money goes to just a few rich people, and everyone else gets almost nothing.',
  eqgen_2: 'Except for the very very rich people, most people do not have very much money at all.',
  eqgen_3: 'If you want to do something big and exciting, you can only do it if your family already has a lot of money.',
  eqgen_4: 'The very very rich people have almost all the houses, cars, and fancy things in the world, and everyone else has very little.',
};

const eqgen_video_keys = Object.keys(EQGEN_PROMPTS);
const eqgen_random_trials = jsPsych.randomization.shuffle(eqgen_video_keys.map((key) =>
  makeVideoQuestionTrial({
    videoSrc: null,
    question: EQGEN_PROMPTS[key],
    choices: EQGEN_OPTIONS,
    pictureMap: PICTURE_MAPS.eqgen,
    phaseName: `eqgen_${key}`,
    showQuestionAfterVideo: false,
    showAnswersImmediately: true,
  })
));




// ============================================================
// DEBRIEF
// ============================================================
const debrief = {
  type: jsPsychSurveyText,
  preamble: `
    <div class="instruction-text">
      <h2 style="text-align: center;"><strong>Thank you!</strong></h2>
      <p>Thank you for participating in our study!</p>

      <p>This research examines how people think about fairness, success, and inequality. We are interested in how people evaluate different reasons that can cause pay inequality.</p>

      <p>In this study, participants saw slightly different versions of the stories so we can understand how different contexts shape our thinking. For example, participants could hear about pay inequality due to a difference in work ethic, what skills society values, or an ambiguous reason. By comparing responses across these scenarios, we can better understand how people reason about fairness and inequality. In addition, we are also interested in how our own perceptions of inequality in their environment may be related to how they endorse or reject these different reasons.</p>

      <p>There are many reasons someone may respond a certain way on any one question, and there are no right or wrong answers. Researchers look for patterns across many people and questions rather than focusing on a single response. It is also completely normal to answer inconsistently or not respond strongly during some parts of the study.</p>

      <p>We will review your Prolific responses as soon as possible.</p>

      <p>To learn more about children's social development and fairness, you can visit the <a href="https://sites.brown.edu/mindmoralitylab/" target="_blank">Mind and Morality Lab</a>.</p>

      <p>Thank you again for your participation!</p>
    </div>`,
  questions: [{
    prompt: 'Any notes or questions for us?',
    name: 'debrief_notes',
    placeholder: 'Type your notes here...',
    rows: 5,
    required: false,
  }],
  button_label: 'Click to go back to Prolific',
  data: { phase: 'debrief' },
  on_finish: function () {
    // Redirect / end study after showing bot message
    if (typeof jatos !== 'undefined' && jatos.endStudyAndRedirect && CONSENT_REDIRECT_URL && CONSENT_REDIRECT_URL !== 'YOUR LINK HERE') {
      jatos.endStudyAndRedirect(CONSENT_REDIRECT_URL, jsPsych.data.get().json());
    } else if (typeof jatos !== 'undefined' && jatos.endStudy) {
      jatos.endStudy();
    }
  }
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


// TODO: Add bot check here from Sam

var bot_exit = {
  type: jsPsychInstructions,
  pages: ["We have identified you as a bot. Press continue to be redirected back to Prolific. The experiment will now end."],
  show_clickable_nav: true,
  button_label_next: 'Continue',
  data: { phase: 'bot_exit' },
  on_finish: function () {
    // Redirect / end study after showing bot message
    if (typeof jatos !== 'undefined' && jatos.endStudyAndRedirect && CONSENT_REDIRECT_URL && CONSENT_REDIRECT_URL !== 'YOUR LINK HERE') {
      jatos.endStudyAndRedirect(CONSENT_REDIRECT_URL, jsPsych.data.get().json());
    } else if (typeof jatos !== 'undefined' && jatos.endStudy) {
      jatos.endStudy();
    } else {
      // Fallback: end experiment
      jsPsych.endExperiment('Automated response detected');
    }
  }
};

const demographics_trial = {
  type: jsPsychSurveyHtmlForm,
  css_classes: 'btn-auto-survey',
  preamble: `
    <div class="instruction-text" style="max-width: 900px; margin: 0 auto; text-align: left;">
      <h2>Demographics</h2>
    </div>`,
  html: `
    <div id="demographics-form" style="max-width: 900px; margin: 0 auto; text-align: left;">
      <input id="bot_check" name="bot_check" type="text" autocomplete="off" style="position: absolute; left: -9999px; top: auto; width: 1px; height: 1px; overflow: hidden;" />

      <div style="margin-bottom: 18px;">
        <label for="age"><strong>1. Please indicate your age:</strong></label><br>
        <input id="age" name="age" type="number" min="18" max="120" style="width: 170px; margin-top: 8px;" required />
      </div>

      <div style="margin-bottom: 18px;">
        <p style="margin: 0 0 8px 0;"><strong>2. Please indicate your gender:</strong></p>
        <label><input type="radio" name="gender" value="Male" required /> Male</label><br>
        <label><input type="radio" name="gender" value="Female" /> Female</label><br>
        <label><input type="radio" name="gender" value="Non-binary or third-gender" /> Non-binary or third-gender</label><br>
        <label><input type="radio" name="gender" value="Prefer not to say" /> Prefer not to say</label>
      </div>

      <div style="margin-bottom: 18px;">
        <p style="margin: 0 0 8px 0;"><strong>3. Please indicate your race/ethnicity (select all that apply):</strong></p>
        <label><input type="checkbox" name="race_asian" value="Asian or Asian American" /> Asian or Asian American</label><br>
        <label><input type="checkbox" name="race_black" value="Black or African American" /> Black or African American</label><br>
        <label><input type="checkbox" name="race_hispanic" value="Hispanic or Latino" /> Hispanic or Latino</label><br>
        <label><input type="checkbox" name="race_middleeastern" value="Middle Eastern" /> Middle Eastern</label><br>
        <label><input type="checkbox" name="race_nativeamerican" value="Native American" /> Native American</label><br>
        <label><input type="checkbox" name="race_pacificislander" value="Native Hawaiian or Pacific Islander" /> Native Hawaiian or Pacific Islander</label><br>
        <label><input type="checkbox" name="race_white" value="White or Caucasian" /> White or Caucasian</label><br>
        <label><input type="checkbox" name="race_other_selected" value="Other" /> Other</label>
        <input id="race-other" name="race_other" type="text" placeholder="Please specify" style="margin-left: 8px; width: 220px;" />
        <br>
        <label><input type="checkbox" name="race_prefernotsay" value="Prefer not to say" /> Prefer not to say</label>
      </div>

      <div style="margin-bottom: 18px;">
        <p style="margin: 0 0 8px 0;"><strong>4. What is the highest level of education you've completed?</strong></p>
        <label><input type="radio" name="education" value="Less than high school" required /> Less than high school</label><br>
        <label><input type="radio" name="education" value="High School" /> High School</label><br>
        <label><input type="radio" name="education" value="Some college" /> Some college</label><br>
        <label><input type="radio" name="education" value="Associate degree" /> Associate degree</label><br>
        <label><input type="radio" name="education" value="Bachelor's degree" /> Bachelor's degree</label><br>
        <label><input type="radio" name="education" value="Master's degree" /> Master's degree</label><br>
        <label><input type="radio" name="education" value="Professional degree" /> Professional degree</label><br>
        <label><input type="radio" name="education" value="Doctorate" /> Doctorate</label><br>
        <label><input type="radio" name="education" value="Prefer not to say" /> Prefer not to say</label>
      </div>

      <div style="margin-bottom: 18px;">
        <p style="margin: 0 0 8px 0;"><strong>5. Please indicate your political affiliation:</strong></p>
        <label><input type="radio" name="political_affiliation" value="Democrat" required /> Democrat</label><br>
        <label><input type="radio" name="political_affiliation" value="Republican" /> Republican</label><br>
        <label><input type="radio" name="political_affiliation" value="Independent" /> Independent</label><br>
        <label><input type="radio" name="political_affiliation" value="Prefer not to say" /> Prefer not to say</label>
      </div>

      <div style="margin-bottom: 18px;">
        <p style="margin: 0 0 8px 0;"><strong>6. Overall, what would be the best description of your political views?</strong></p>
        <div style="display:flex; flex-direction:column; gap:6px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="flex:0 0 auto; width:140px;">Very left-leaning</span>
            <div style="flex:1 1 auto; display:flex; flex-direction:column; gap:6px;">
              <input id="political_views" type="range" name="political_views" min="1" max="7" value="4" style="width:100%; box-sizing:border-box;" />
              <div style="display:grid; grid-template-columns: repeat(7, 1fr); gap:0; width:100%; box-sizing:border-box; text-align:center; font-size:0.95em; color:#333;">
                <div>1</div>
                <div>2</div>
                <div>3</div>
                <div>4</div>
                <div>5</div>
                <div>6</div>
                <div>7</div>
              </div>
            </div>
            <span style="flex:0 0 auto; width:140px; text-align:right;">Very right-leaning</span>
          </div>
          <div style="font-size: 0.9em; color: #555; margin-top: 6px;">Selected value: <span id="political-view-value">4</span></div>
        </div>
      </div>
    </div>`,
  button_label: 'Continue →',
  data: { phase: 'demographics' },
  on_load: function () {
    const range = document.querySelector('input[name="political_views"]');
    const valueEl = document.getElementById('political-view-value');
    if (range && valueEl) {
      const updateValue = () => { valueEl.textContent = range.value; };
      range.addEventListener('input', updateValue);
      updateValue();
    }
  },
  on_finish: function (data) {
    const response = data.response || {};
    const botVal = (response.bot_check || '').trim();
    if (botVal) {
      jsPsych.data.addProperties({ bot_detected: true, bot_check: botVal });
      alert('Automated response detected. The study will end.');

      if (typeof jatos !== 'undefined' && jatos.endStudyAndRedirect && CONSENT_REDIRECT_URL && CONSENT_REDIRECT_URL !== 'YOUR LINK HERE') {
        jatos.endStudyAndRedirect(CONSENT_REDIRECT_URL, jsPsych.data.get().json());
      } else if (typeof jatos !== 'undefined' && jatos.endStudy) {
        jatos.endStudy();
      } else {
        jsPsych.endExperiment('Automated response detected');
      }
      return;
    }

    // Each race checkbox has its own unique `name`, so each one gets its own
    // key in `response`. Rebuild the semicolon-joined list from whichever
    // ones came through with a truthy value (checked boxes carry their
    // `value` string; unchecked ones are absent or empty).
    const raceCheckboxNames = [
      'race_asian', 'race_black', 'race_hispanic', 'race_middleeastern',
      'race_nativeamerican', 'race_pacificislander', 'race_white', 'race_prefernotsay',
    ];
    const selectedRace = raceCheckboxNames
      .filter((name) => response[name])
      .map((name) => response[name]);
    const otherRace = (response.race_other || '').trim();
    if (otherRace) selectedRace.push(otherRace);

    const age = response.age;
    applyGenderFromDemographics({ gender: response.gender || 'Prefer not to say' });

    jsPsych.data.addProperties({
      age,
      race_ethnicity: selectedRace.join('; '),
      education: response.education || '',
      political_affiliation: response.political_affiliation || '',
      political_views: response.political_views || '',
      conditionId,
      jobType,
    });
  }
};

const timeline = [
  consent_trial,
  demographics_trial,
  preloading_screen,  // Preload all videos before starting
  welcome,
  general_intro,



  // ── Comp checks ──────────────────────────────────────────
  zazz_check_loop,
  ...(treatmentCondition === 'value' ? [zazz_check_loop2] : []),
  jane_coins_loop,
  flora_coins_loop,
  mc_lives_loop,
  mc_works_loop,
  mc_earns_loop,

  // ── Morality (always first DV) ───────────────────────────
  dv_morality_rating,
  dv_morality_openended,

  // ── Resource / Help / Like (randomized order) ────────────
  ...randomized_dv_blocks,

  // ── Solutions (always last) ──────────────────────────────
  sol_intro,
  ...dv_solutions_goodbad_trials,
  soldif_intro,
  ...dv_solutions_easyhard_trials,

  // ── Inequality block (everybody) ──────────────────────────
  eq_intro,
  eq_rich,
  eq_poor,
  ...eq_everyday_random_trials,
  eqgen_intro,
  ...eqgen_random_trials,

  // ── End ───────────────────────────────────────────────
  debrief,
];
window.__studyTimeline = timeline;

jatos.onLoad(function () {
  PROLIFIC_PID = jatos.urlQueryParameters.PROLIFIC_PID;
  jatos.appendResultData(PROLIFIC_PID);
  console.log("this is the prolific PID:", PROLIFIC_PID);
  jsPsych.run(timeline);
});