// =====================================================================
// Math Game vs. Token Task - jsPsych experiment (between-subjects)
// Subject ID -> condition assignment -> (math flow | token flow) -> save
// =====================================================================

// ---------- Media (all stored in the stimuli folder) ----------
const STIM = 'stimuli/';
const ACTIVITY_PIC = STIM + 'activity-pic.png';
const MATTER_PIC = STIM + 'matter-pic.png';
const ANIMAL_VID = STIM + 'animal-vid.mp4';   // intro example (math condition)
const ANIMAL_VID2 = STIM + 'animal-vid2.mp4';  // if they choose Video during the game

const TOKEN_PIC = STIM + 'token.png';
const BIGPRIZE_PIC = STIM + 'bigprize.png';
const SMALLPRIZE_PIC = STIM + 'smallprize.png';
const STARTTOKEN_PIC = STIM + 'starttoken.png';
const HELPTOKEN_PIC = STIM + 'helptoken.png';
const CHARITY_PIC = STIM + 'charity.png';

// ---------- Settings ----------
const N_TARGETS_PER_CHILD = 15;

// ---------- Math questions (two-step) ----------
// 1-3: all addition | 4-6: all subtraction | 7-20: mixed
const questions = [
  { id: 1, text: '3 + 2 + 4 = ____', answer: 9 },
  { id: 2, text: '5 + 4 + 1 = ____', answer: 10 },
  { id: 3, text: '2 + 6 + 3 = ____', answer: 11 },
  { id: 4, text: '8 - 3 - 2 = ____', answer: 3 },
  { id: 5, text: '10 - 4 - 3 = ____', answer: 3 },
  { id: 6, text: '9 - 3 - 4 = ____', answer: 2 },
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

// ---------- Token task targets (alphabetical) ----------
// key   = saved in your data
// file  = exact picture filename inside the stimuli folder
// label = text used in "How many of your tokens do you want to spend to help ___?"
const TARGETS = [
  { key: 'baby', file: 'baby.png', label: 'babies' },
  { key: 'beetle', file: 'beetle.png', label: 'beetles' },
  { key: 'bestfriend', file: 'bestfriend.png', label: 'your best friend' },
  { key: 'buckets', file: 'buckets.png', label: 'buckets' },
  { key: 'bullies', file: 'bullies.png', label: 'bullies' },
  { key: 'cat', file: 'cat.png', label: 'cats' },
  { key: 'chickens', file: 'chickens.png', label: 'chickens' },
  { key: 'child', file: 'child.png', label: 'children' },
  { key: 'cows', file: 'cows.png', label: 'cows' },
  { key: 'differentcountry', file: 'differentcountry.png', label: 'people who live far away from you, like in a different country' },
  { key: 'differentschool', file: 'differentschool.png', label: 'kids who go to a different school from you' },
  { key: 'dogs', file: 'dogs.png', label: 'dogs' },
  { key: 'dolphins', file: 'dolphins.png', label: 'dolphins' },
  { key: 'frogs', file: 'frogs.png', label: 'frogs' },
  { key: 'god', file: 'god.png', label: 'God' },
  { key: 'ipads', file: 'ipads.png', label: 'iPads' },
  { key: 'monkeys', file: 'monkeys.png', label: 'monkeys' },
  { key: 'parent', file: 'parents.png', label: 'your parents' },
  { key: 'police', file: 'police.png', label: 'police' },
  { key: 'poorpeople', file: 'poorpeople.png', label: 'poor people' },
  { key: 'prisoner', file: 'prisoner.png', label: 'prisoners' },
  { key: 'richpeople', file: 'richpeople.png', label: 'rich people' },
  { key: 'robots', file: 'robots.png', label: 'robots' },
  { key: 'rocks', file: 'rocks.png', label: 'rocks' },
  { key: 'rosebush', file: 'rosebush.png', label: 'rosebushes' },
  { key: 'sick', file: 'sick.png', label: 'sick people' },
  { key: 'teachers', file: 'teachers.png', label: 'teachers' },
  { key: 'trees', file: 'trees.png', label: 'trees' },
  { key: 'wheelchair', file: 'wheelchair.png', label: 'people who use wheelchairs' },
  { key: 'yourcountry', file: 'yourcountry.png', label: 'people who live close to you, like in the United States' },
  { key: 'yourschool', file: 'yourschool.png', label: 'kids who go to your school' }
];
let totalTokensSpent = 0;

// ---------- Save data ----------
function saveData() {
  if (dataSaved) return;
  dataSaved = true;

  if (typeof jatos === 'undefined') {
    // Not running on JATOS (local testing): download a CSV instead
    jsPsych.data.get().localSave('csv', 'study_data.csv');
    return;
  }

  const resultData = jsPsych.data.get().json();
  jatos.submitResultData(resultData)
    .then(() => {
      setTimeout(() => jatos.endStudy(), 4000);
    })
    .catch((err) => {
      console.error('Failed to upload data to JATOS:', err);
      jsPsych.data.get().localSave('csv', 'study_data_BACKUP.csv');
    });
}

// ---------- jsPsych setup ----------
const jsPsych = initJsPsych({ display_element: 'jspsych-target' });

const BTN = '<button class="big-btn">%choice%</button>';
const OPTION_BTN = '<button class="big-btn option-btn">%choice%</button>';

// ---------- Condition assignment ----------
// Force with ?condition=math or ?condition=token, otherwise random 50/50
function getCondition() {
  let forced = null;
  if (typeof jatos !== 'undefined' && jatos.urlQueryParameters) {
    forced = jatos.urlQueryParameters.condition;
  }
  if (!forced) {
    forced = new URLSearchParams(window.location.search).get('condition');
  }
  if (forced === 'math' || forced === 'token') return forced;
  return jsPsych.randomization.sampleWithoutReplacement(['math', 'token'], 1)[0];
}

// ---------- Shared helpers ----------
// Simple "text + optional picture + Next" page
function infoPage(html, pic, pageId, small = true) {
  return {
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr${small ? ' small' : ''}">
        ${html}
        ${pic ? `<br><img class="intro-img" src="${pic}" alt="">` : ''}
      </div>`,
    choices: ['Next'],
    button_html: BTN,
    data: { trial_part: 'intro', page: pageId }
  };
}

// Comprehension check: up to 2 attempts.
// Right on attempt 1 or 2 -> "That's right" page.
// Wrong on attempt 1 -> question again with "try again" text.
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

function allDonePage() {
  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `<div class="instr"><b>All done!</b><br>Great job!</div>`,
    choices: 'NO_KEYS',
    on_start: saveData
  };
}

// =====================================================================
// MATH CONDITION
// =====================================================================
function buildMathTimeline() {
  const tl = [];

  // Page 1
  tl.push({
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
          <b>Do you want to solve a problem or watch a funny animal video?</b><br><br>
          ${introText}
        </div>`,
      choices: ['Math', 'Video'],
      button_html: OPTION_BTN,
      data: { trial_part: 'example', page: pageId },
      on_load: () => {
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
  tl.push(exampleChoicePage(
    0,
    `If you choose to solve a math problem...`,
    '2_choice_math',
    `Here's what you will see in the activity:`
  ));

  // Page 3: example math question
  tl.push({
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
  tl.push(exampleChoicePage(1, `But if you choose to watch a funny animal video...`, '4_choice_video'));

  // Page 5: example video
  tl.push({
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

  // Preference questions
  function preferenceTrial(itemId, prompt, choices) {
    return {
      type: jsPsychHtmlButtonResponse,
      stimulus: `<div class="instr">${prompt}</div>`,
      choices: choices,
      button_html: OPTION_BTN,
      data: { trial_part: 'preference', item: itemId },
      on_finish: (d) => { d.chosen_option = choices[d.response]; }
    };
  }
  const LIKE_CHOICES = ['Not at all', 'A little bit', 'A lot'];
  tl.push(preferenceTrial('like_math', 'How much do you like solving math problems?', LIKE_CHOICES));
  tl.push(preferenceTrial('like_video', 'How much do you like watching funny animal videos?', LIKE_CHOICES));
  tl.push(preferenceTrial(
    'prefer_more',
    'What do you like to do more, solving math problems or watching funny animal videos?',
    ['Solving math problems', 'Watching funny animal videos']
  ));

  // Page 6: why it matters
  tl.push({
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
  tl.push(infoPage(
    `That was a lot to learn! Let's make sure you understand everything so far.
     I'm going to ask you a few questions before we start.`, null, 7));

  // Comprehension checks
  tl.push(...makeCompCheck(
    1,
    `What can you do in this activity to help people?`,
    ['Solve math problems', 'Spend tokens', 'Do jumping jacks'],
    0,
    `That's right! In this activity, you will need to solve math problems.`,
    `Actually, in this activity, you will need to solve math problems. Let's try again.`,
    `Actually, in this activity, you will need to solve math problems. Let's move on!`
  ));

  tl.push(...makeCompCheck(
    2,
    `If you don't want to solve math problems, what can you do instead?`,
    ['Earn money', 'Watch funny animal videos', 'Nothing'],
    1,
    `That's right! You will choose between solving math problems for people in need and watching funny animal videos.`,
    `Actually, you will choose between solving math problems for people in need and watching funny animal videos. Let's try again.`,
    `Actually, you will choose between solving math problems for people in need and watching funny animal videos. Let's move on!`
  ));

  tl.push(...makeCompCheck(
    3,
    `Do your choices about doing math problems matter in the real world?`,
    ['Yes', 'No'],
    0,
    `That's right! Your choice to do math problems matters in the real world. Every time you solve a problem, we'll donate to a real charity that helps people in need.`,
    `Actually, your choice to do math problems matters in the real world. Every time you solve a problem, we'll donate to a real charity that helps people in need. Let's try again!`,
    `Actually, your choice to do math problems matters in the real world. Every time you solve a problem, we'll donate to a real charity that helps people in need. Let's move on!`
  ));

  // Game instructions
  tl.push({
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr">
        Great! Now that you understand the activity, let's get started!
      </div>`,
    choices: [`Let's go!`],
    button_html: BTN
  });

  // Math trial + choice trial for each question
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
      stimulus: `<div class="instr">Do you want to solve a problem or watch a funny animal video?</div>`,
      choices: ['Math', 'Video'],
      button_html: OPTION_BTN,
      data: { trial_part: 'choice', after_question_id: q.id },
      on_finish: (d) => {
        d.choice = ['Math', 'Video'][d.response];
        if (d.choice === 'Video') videoChosen = true;
      }
    };

    const isLast = (i === TOTAL - 1);

    tl.push({
      conditional_function: () => !videoChosen,
      timeline: isLast ? [mathTrial] : [mathTrial, choiceTrial]
    });
  });

  // Finished all questions without choosing Video
  tl.push({
    conditional_function: () => !videoChosen,
    timeline: [allDonePage()]
  });

  // Video choice: play animal-vid2, then All done
  tl.push({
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
          v.play().catch(() => { v.controls = true; });
        }
      },
      allDonePage()
    ]
  });

  return tl;
}

// =====================================================================
// TOKEN CONDITION
// =====================================================================
function buildTokenTimeline() {
  const tl = [];

  // ---------- Instructions ----------
  tl.push(infoPage(
    `Now, I have another short activity for you! This activity is called the <b>Token Task</b>!<br><br>
     In the Token Task, you'll get some tokens that look like this.`,
    TOKEN_PIC, 1));

  tl.push(infoPage(
    `Remember when I told you, at the beginning, that you'd get a gift card at the end of this study.
     You've already done enough to win that prize, and I will send it to your parents in just a little bit.
     Now, you will have the opportunity to win another prize.
     The more tokens you have at the end, the better the prize you can get.`,
    null, 2));

  tl.push(infoPage(
    `If you end the game with a lot of tokens, you'll get the biggest prize!`,
    BIGPRIZE_PIC, 3));

  tl.push(infoPage(
    `If you end the game with just a few tokens, you'll get a small prize.`,
    SMALLPRIZE_PIC, 4));

  tl.push(infoPage(
    `See, you'll start the game with some tokens.`,
    STARTTOKEN_PIC, 5));

  tl.push(infoPage(
    `When I ask you to make decisions about helping the person, animal, or thing in the picture,
     you'll see a picture of them and get to decide whether you want to help them by spending some of your tokens.
     Spending tokens means that you'll donate real money to help the person, animal, or thing in need,
     but any tokens you spend will be taken away from your final amount.`,
    HELPTOKEN_PIC, 6));

  tl.push(infoPage(
    `You will choose how many tokens you want to spend on each person, animal, or thing, between 0 and 5.
     You'll have enough tokens to spend 5 tokens on every person, animal, or thing,
     but any tokens you spend will be taken away from your final amount to trade in for a prize at the end.`,
    null, 7));

  tl.push(infoPage(
    `The choices you make in this activity really matter and can really affect people, animals, and things in the world.<br><br>
     Every time you spend a token, we'll donate to a real charity that helps those people, animals, and things.<br><br>
     A charity is an organization that helps people, animals, and things, like by giving them food, water,
     and clothes, keeping them safe and protected, or helping them get other things they need.`,
    CHARITY_PIC, 8));

  tl.push(infoPage(
    `That was a lot to learn! Let's make sure you understand everything so far.
     I'm going to ask you a few questions before we start.`,
    null, 9));

  // ---------- Comprehension checks ----------
  tl.push(...makeCompCheck(
    1,
    `What will you get to spend your tokens on?`,
    ['Donating to people, animals, and things', 'Watching fun videos', 'Donating to your school'],
    0,
    `That's right! You can spend your tokens on donating to people, animals, and things.`,
    `Actually, you can spend your tokens on donating to people, animals, and things. Let's try again.`,
    `Actually, you can spend your tokens on donating to people, animals, and things. Let's move on!`
  ));

  tl.push(...makeCompCheck(
    2,
    `What will you trade your tokens in for at the end?`,
    ['Money', 'A prize', 'Nothing'],
    1,
    `That's right! You will trade in your tokens at the end for a prize.`,
    `Actually, you will trade in your tokens at the end for a prize. Let's try again.`,
    `Actually, you will trade in your tokens at the end for a prize. Let's move on!`
  ));

  tl.push(...makeCompCheck(
    3,
    `Do your choices about spending your tokens matter in the real world?`,
    ['Yes', 'No'],
    0,
    `That's right! Your choices about spending your tokens matter in the real world. Every time you spend a token, we'll donate to a real charity that helps those people, animals, and things.`,
    `Actually, your choices about spending your tokens matter in the real world. Every time you spend a token, we'll donate to a real charity that helps those people, animals, and things. Let's try again!`,
    `Actually, your choices about spending your tokens matter in the real world. Every time you spend a token, we'll donate to a real charity that helps those people, animals, and things. Let's move on!`
  ));

  tl.push(...makeCompCheck(
    4,
    `What happens when you spend a token to help a person, animal, or thing?
     Do you get to keep that token to trade for a prize or do you not get to keep that token?`,
    ['Keep it', `Don't keep it`],
    1,
    `That's right! When you spend a token to help a person, animal, or thing, you do not get to keep that token to trade in for a prize.`,
    `Actually, when you spend a token to help a person, animal, or thing, you do not get to keep that token to trade in for a prize. Let's try again.`,
    `Actually, when you spend a token to help a person, animal, or thing, you do not get to keep that token to trade in for a prize. Let's move on!`
  ));

  // ---------- Start of the real task ----------
  tl.push({
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="instr">
        Great! Now that you understand the activity, let's get started!
      </div>`,
    choices: [`Let's go!`],
    button_html: BTN
  });

  // Each child sees 15 of the 31 targets, in random order
  const chosenTargets = jsPsych.randomization.sampleWithoutReplacement(TARGETS, N_TARGETS_PER_CHILD);
  jsPsych.data.addProperties({ targets_shown: chosenTargets.map(t => t.key).join(';') });

  // Button content: token picture + number
  const TOKEN_CHOICES = [0, 1, 2, 3, 4, 5].map(n =>
    `<img class="token-choice-img" src="${STIM}${n}token.png" alt="${n} tokens"><div>${n}</div>`
  );

  chosenTargets.forEach((t, i) => {
    tl.push({
      type: jsPsychHtmlButtonResponse,
      stimulus: `<div class="instr">
          <div class="q-count">${i + 1} of ${N_TARGETS_PER_CHILD}</div>
          How many of your tokens do you want to spend to help ${t.label}?<br>
          <img class="target-img" src="${STIM}${t.file}" alt="${t.key}">
        </div>`,
      choices: TOKEN_CHOICES,
      button_html: '<button class="big-btn token-btn">%choice%</button>',
      data: { trial_part: 'token_target', target: t.key, target_order: i + 1 },
      on_finish: (d) => {
        d.tokens_spent = d.response;   // button index = number of tokens (0-5)
        totalTokensSpent += d.response;
      }
    });
  });

  tl.push(allDonePage());
  return tl;
}

// =====================================================================
// START
// =====================================================================
function startStudy() {
  const condition = getCondition();
  jsPsych.data.addProperties({ condition: condition });

  const timeline = [];

  // Subject ID (both conditions)
  timeline.push({
    type: jsPsychSurveyHtmlForm,
    preamble: '<div class="q-count">Welcome!</div>',
    html: '<p style="font-size:24px">Subject ID: <input name="subject_id" type="text" required style="font-size:24px"></p>',
    button_label: 'Start',
    on_finish: (d) => {
      jsPsych.data.addProperties({ subject_id: d.response.subject_id });
    }
  });

  timeline.push(...(condition === 'math' ? buildMathTimeline() : buildTokenTimeline()));

  jsPsych.run(timeline);
}

if (typeof jatos !== 'undefined') {
  jatos.onLoad(startStudy);
} else {
  // Local testing without JATOS
  startStudy();
}