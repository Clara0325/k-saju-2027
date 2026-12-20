/* ==========================================================================
   K-Saju 2027 — Korean Four Pillars (Saju) Engine
   --------------------------------------------------------------------------
   Pure client-side, dependency-free implementation of the Korean Manseoryeok
   (만세력) principles:
     • Year pillar  — changes at Lichun (立春, solar longitude 315°)
     • Month pillar — 12 solar-term (節) boundaries + Five Tigers rule
     • Day pillar   — Julian Day Number sexagenary cycle
     • Hour pillar  — 12 two-hour birth periods (시진) + Five Rats rule
     • Five Elements (오행) distribution, Day Master strength & favorable element
     • Ten Gods (십신), 2027 丁未 monthly forecast, 2-chart compatibility
   Solar-term instants are computed from the apparent solar longitude
   (Meeus low-precision method, accurate to within a few minutes).
   Birth date/time is interpreted in Korean Standard Time (UTC+9), the
   standard convention for saju.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* 1. Core tables                                                      */
  /* ------------------------------------------------------------------ */

  var ELEM_CYCLE = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
  var ELEM_INDEX = { Wood: 0, Fire: 1, Earth: 2, Metal: 3, Water: 4 };
  var ELEM_INFO = {
    Wood:  { en: 'Wood',  han: '木', ko: '목', color: '#74c08d', blurb: 'growth, vision & flexibility' },
    Fire:  { en: 'Fire',  han: '火', ko: '화', color: '#e7775f', blurb: 'passion, visibility & courage' },
    Earth: { en: 'Earth', han: '土', ko: '토', color: '#d9ad63', blurb: 'stability, trust & nourishment' },
    Metal: { en: 'Metal', han: '金', ko: '금', color: '#cfd6e2', blurb: 'precision, principle & refinement' },
    Water: { en: 'Water', han: '水', ko: '수', color: '#6f9be6', blurb: 'wisdom, flow & intuition' }
  };

  var STEMS = [
    { han: '甲', ko: '갑', pinyin: 'Jiǎ',  roman: 'Jia',  element: 'Wood',  polarity: 'Yang' },
    { han: '乙', ko: '을', pinyin: 'Yǐ',   roman: 'Yi',   element: 'Wood',  polarity: 'Yin'  },
    { han: '丙', ko: '병', pinyin: 'Bǐng', roman: 'Bing', element: 'Fire',  polarity: 'Yang' },
    { han: '丁', ko: '정', pinyin: 'Dīng', roman: 'Ding', element: 'Fire',  polarity: 'Yin'  },
    { han: '戊', ko: '무', pinyin: 'Wù',   roman: 'Wu',   element: 'Earth', polarity: 'Yang' },
    { han: '己', ko: '기', pinyin: 'Jǐ',   roman: 'Ji',   element: 'Earth', polarity: 'Yin'  },
    { han: '庚', ko: '경', pinyin: 'Gēng', roman: 'Geng', element: 'Metal', polarity: 'Yang' },
    { han: '辛', ko: '신', pinyin: 'Xīn',  roman: 'Xin',  element: 'Metal', polarity: 'Yin'  },
    { han: '壬', ko: '임', pinyin: 'Rén',  roman: 'Ren',  element: 'Water', polarity: 'Yang' },
    { han: '癸', ko: '계', pinyin: 'Guǐ',  roman: 'Gui',  element: 'Water', polarity: 'Yin'  }
  ];

  var BRANCHES = [
    { han: '子', ko: '자', pinyin: 'Zǐ',   roman: 'Zi',   animal: 'Rat',     element: 'Water', polarity: 'Yang' },
    { han: '丑', ko: '축', pinyin: 'Chǒu', roman: 'Chou', animal: 'Ox',      element: 'Earth', polarity: 'Yin'  },
    { han: '寅', ko: '인', pinyin: 'Yín',  roman: 'Yin',  animal: 'Tiger',   element: 'Wood',  polarity: 'Yang' },
    { han: '卯', ko: '묘', pinyin: 'Mǎo',  roman: 'Mao',  animal: 'Rabbit',  element: 'Wood',  polarity: 'Yin'  },
    { han: '辰', ko: '진', pinyin: 'Chén', roman: 'Chen', animal: 'Dragon',  element: 'Earth', polarity: 'Yang' },
    { han: '巳', ko: '사', pinyin: 'Sì',   roman: 'Si',   animal: 'Snake',   element: 'Fire',  polarity: 'Yin'  },
    { han: '午', ko: '오', pinyin: 'Wǔ',   roman: 'Wu',   animal: 'Horse',   element: 'Fire',  polarity: 'Yang' },
    { han: '未', ko: '미', pinyin: 'Wèi',  roman: 'Wei',  animal: 'Goat',    element: 'Earth', polarity: 'Yin'  },
    { han: '申', ko: '신', pinyin: 'Shēn', roman: 'Shen', animal: 'Monkey',  element: 'Metal', polarity: 'Yang' },
    { han: '酉', ko: '유', pinyin: 'Yǒu',  roman: 'You',  animal: 'Rooster', element: 'Metal', polarity: 'Yin'  },
    { han: '戌', ko: '술', pinyin: 'Xū',   roman: 'Xu',   animal: 'Dog',     element: 'Earth', polarity: 'Yang' },
    { han: '亥', ko: '해', pinyin: 'Hài',  roman: 'Hai',  animal: 'Pig',     element: 'Water', polarity: 'Yin'  }
  ];

  /* Hidden stems (지장간) for each Earthly Branch, ordered main → minor */
  var HIDDEN_STEMS = [
    [9],          // 子 癸
    [5, 9, 7],    // 丑 己 癸 辛
    [0, 2, 4],    // 寅 甲 丙 戊
    [1],          // 卯 乙
    [4, 1, 9],    // 辰 戊 乙 癸
    [2, 4, 6],    // 巳 丙 戊 庚
    [3, 5],       // 午 丁 己
    [5, 3, 1],    // 未 己 丁 乙
    [6, 8, 4],    // 申 庚 壬 戊
    [7],          // 酉 辛
    [4, 7, 3],    // 戌 戊 辛 丁
    [8, 0]        // 亥 壬 甲
  ];

  /* 12 two-hour birth periods (시진). value = branch index */
  var HOUR_SLOTS = [
    { branch: 0,  label: 'Zi Hour 子時',  time: '23:00 – 01:00', roman: 'Zi'   },
    { branch: 1,  label: 'Chou Hour 丑時', time: '01:00 – 03:00', roman: 'Chou' },
    { branch: 2,  label: 'Yin Hour 寅時',  time: '03:00 – 05:00', roman: 'Yin'  },
    { branch: 3,  label: 'Mao Hour 卯時',  time: '05:00 – 07:00', roman: 'Mao'  },
    { branch: 4,  label: 'Chen Hour 辰時', time: '07:00 – 09:00', roman: 'Chen' },
    { branch: 5,  label: 'Si Hour 巳時',   time: '09:00 – 11:00', roman: 'Si'   },
    { branch: 6,  label: 'Wu Hour 午時',   time: '11:00 – 13:00', roman: 'Wu'   },
    { branch: 7,  label: 'Wei Hour 未時',  time: '13:00 – 15:00', roman: 'Wei'  },
    { branch: 8,  label: 'Shen Hour 申時', time: '15:00 – 17:00', roman: 'Shen' },
    { branch: 9,  label: 'You Hour 酉時',  time: '17:00 – 19:00', roman: 'You'  },
    { branch: 10, label: 'Xu Hour 戌時',   time: '19:00 – 21:00', roman: 'Xu'   },
    { branch: 11, label: 'Hai Hour 亥時',  time: '21:00 – 23:00', roman: 'Hai'  }
  ];

  var TEN_GODS = {
    companion:        { en: 'Companion',        han: '比肩', ko: '비견', cat: 'social'   },
    robWealth:        { en: 'Rob Wealth',       han: '劫財', ko: '겁재', cat: 'social'   },
    eatingGod:        { en: 'Eating God',       han: '食神', ko: '식신', cat: 'output'   },
    hurtingOfficer:   { en: 'Hurting Officer',  han: '傷官', ko: '상관', cat: 'output'   },
    indirectWealth:   { en: 'Indirect Wealth',  han: '偏財', ko: '편재', cat: 'wealth'   },
    directWealth:     { en: 'Direct Wealth',    han: '正財', ko: '정재', cat: 'wealth'   },
    sevenKillings:    { en: 'Seven Killings',   han: '偏官', ko: '편관', cat: 'officer'  },
    directOfficer:    { en: 'Direct Officer',   han: '正官', ko: '정관', cat: 'officer'  },
    indirectResource: { en: 'Indirect Resource', han: '偏印', ko: '편인', cat: 'resource' },
    directResource:   { en: 'Direct Resource',  han: '正印', ko: '정인', cat: 'resource' }
  };

  var CATEGORY_LABEL = {
    social:   'Allies & Rivals',
    output:   'Expression & Craft',
    wealth:   'Wealth & Resources',
    officer:  'Career & Authority',
    resource: 'Learning & Renewal'
  };

  /* ------------------------------------------------------------------ */
  /* 2. Content library — Day Master archetypes & 2027 themes            */
  /* ------------------------------------------------------------------ */

  var ARCHETYPES = [
    {
      title: 'The Wayfinder Oak',
      tagline: 'Tall, steady and born to lead toward the light.',
      description: 'Like a great oak on a ridge, you grow toward the light and expect others to follow. You lead through vision and principle, and you would rather build something lasting than chase a quick win.',
      keywords: ['Vision', 'Leadership', 'Integrity', 'Persistence'],
      superpower: 'People trust your long view — you turn ideals into structures that hold.',
      growthEdge: 'Bending without breaking; not every branch needs your full strength.',
      themes: [
        { title: 'Voice that pays',        text: '2027’s Hurting Officer energy turns your ideas into visible expression. Publish, pitch, teach — income follows clarity.' },
        { title: 'Harvest with structure', text: 'The Goat year carries Direct Wealth for you: wrap a clear offer and a disciplined budget around your growth.' },
        { title: 'Prune to grow',          text: 'Avoid scattering across too many branches. Choose two deep roots and let the rest go.' }
      ]
    },
    {
      title: 'The Graceful Vine',
      tagline: 'Flexible, perceptive and quietly unstoppable.',
      description: 'You are the climbing vine — adaptable, charming and resilient. You read a room in seconds and turn obstacles into routes that others miss.',
      keywords: ['Adaptability', 'Charm', 'Intuition', 'Resilience'],
      superpower: 'You make hard things feel easy by finding the path of least resistance.',
      growthEdge: 'Choosing your own trellis instead of adapting to everyone else’s.',
      themes: [
        { title: 'Create from delight',      text: 'An Eating God year rewards craft, flavour and play. Share your art, writing or a signature experience.' },
        { title: 'Openings in motion',       text: 'Indirect Wealth arrives through people and invitations — say yes to the right ones.' },
        { title: 'Choose one strong trellis', text: 'Attach your energy to one powerful partner or platform; support makes your growth accelerate.' }
      ]
    },
    {
      title: 'The Radiant Pioneer',
      tagline: 'Warm, brave and impossible to ignore.',
      description: 'You are the sun at noon — generous, bold and energizing. You light up rooms, start movements and bring warmth to everything you touch.',
      keywords: ['Charisma', 'Initiative', 'Warmth', 'Optimism'],
      superpower: 'You give people courage just by stepping forward first.',
      growthEdge: 'Pacing the flame — rest is part of your leadership.',
      themes: [
        { title: 'Shared spotlight, bigger stage', text: 'Rob Wealth energy asks you to team up with bold peers. Co-host, partner, share credit — your reach multiplies.' },
        { title: 'Say more, shine brighter',       text: 'The Goat branch activates Hurting Officer: go public with your idea, take the stage, press publish.' },
        { title: 'Guard your flame',               text: 'In excitement-led weeks, watch pace and spending. Deliberate rest keeps you radiant.' }
      ]
    },
    {
      title: 'The Candlelight Mystic',
      tagline: 'Quiet fire, deep intuition, lasting warmth.',
      description: 'You are a lantern in the dark — focused, intuitive and deeply thoughtful. You notice what others overlook, and your quiet devotion moves people more than volume ever could.',
      keywords: ['Intuition', 'Depth', 'Devotion', 'Insight'],
      superpower: 'You illuminate exactly the thing people didn’t know they were looking for.',
      growthEdge: 'Trusting your own light instead of waiting for permission.',
      themes: [
        { title: 'Your year, your terms',     text: 'A Companion year puts you at the centre. Claim your name, raise your rate, take up your space.' },
        { title: 'Make it tangible',          text: 'Eating God invites you to turn insight into something people can taste, touch or read.' },
        { title: 'One flame, not ten candles', text: 'Focus your energy on one deep commitment; you shine brightest when you are not scattered.' }
      ]
    },
    {
      title: 'The Mountain Keeper',
      tagline: 'Steady, dependable and quietly powerful.',
      description: 'You are the mountain — calm, reliable and quietly strong. People anchor themselves to you; you think in decades and build things that outlast trends.',
      keywords: ['Stability', 'Trust', 'Endurance', 'Provision'],
      superpower: 'You create safety that lets others do their best work.',
      growthEdge: 'Letting others carry some of the weight you’ve been holding.',
      themes: [
        { title: 'Learning that compounds', text: 'Direct Resource brings mentors, studies and credentials. Invest in one skill that raises your price.' },
        { title: 'Stand on solid ground',   text: 'The Goat branch brings strong allies and partners. Build your team or alliance with care.' },
        { title: 'Rest is infrastructure',  text: 'Take the load off deliberately; your body is the foundation everything else rests on.' }
      ]
    },
    {
      title: 'The Nurturing Garden',
      tagline: 'Warm, accommodating and full of quiet life.',
      description: 'You are fertile soil — warm, accommodating and nurturing. You notice what others overlook, and your patience turns small seeds into something that feeds many.',
      keywords: ['Nurture', 'Patience', 'Harmony', 'Care'],
      superpower: 'You make people feel at home and help good things grow.',
      growthEdge: 'Fertilizing your own soil before tending everyone else’s.',
      themes: [
        { title: 'Hidden teacher, sudden insight', text: 'Indirect Resource opens unconventional learning — a mentor, a book or a retreat arrives at just the right moment.' },
        { title: 'Friend or competitor?',          text: 'Rob Wealth brings a lively social network. Share resources clearly so generosity doesn’t become exhaustion.' },
        { title: 'Grow what feeds you',            text: 'Say no to tasks that only drain. Design a quiet routine that restores your own soil.' }
      ]
    },
    {
      title: 'The Unyielding Blade',
      tagline: 'Decisive, principled and forged for hard truths.',
      description: 'You are forged steel — decisive, principled and unafraid of hard truths. You cut through noise, make the call others avoid, and hold a standard few can match.',
      keywords: ['Decisiveness', 'Honor', 'Courage', 'Precision'],
      superpower: 'Crisis sharpens you; you bring clarity when others freeze.',
      growthEdge: 'Tempering steel — softness is strength too.',
      themes: [
        { title: 'Authority earned',       text: 'Direct Officer brings recognition, titles and responsibility. Step into the role you’ve been preparing for.' },
        { title: 'Upgrade the instrument', text: 'Direct Resource supports credentials and training. Sharpen your skill set while the spotlight is on you.' },
        { title: 'Sharpen, don’t snap',    text: 'Structure your time, delegate and protect sleep; a bright blade needs deliberate rest.' }
      ]
    },
    {
      title: 'The Jewel Artisan',
      tagline: 'Refined, discerning and quietly exacting.',
      description: 'You are a cut gem — refined, discerning and elegant. You have an eye for quality that turns ordinary things into something people treasure.',
      keywords: ['Elegance', 'Discernment', 'Craft', 'Poise'],
      superpower: 'You spot the detail that changes everything.',
      growthEdge: 'Perfection is a standard, not a cage.',
      themes: [
        { title: 'Pressure into polish',  text: 'Seven Killings brings high-stakes challenges that refine you. Choose the hard task that makes you shine.' },
        { title: 'Researcher’s edge',     text: 'Indirect Resource gives intuition and research shortcuts. Trust your unusual angle.' },
        { title: 'Keep your circle gilded', text: 'Limit who gets access to your energy. Protect your standards and your privacy.' }
      ]
    },
    {
      title: 'The Ocean Seeker',
      tagline: 'Expansive, curious and endlessly resourceful.',
      description: 'You are the open sea — expansive, curious and endlessly resourceful. You see connections across worlds and move with a current that rarely stops.',
      keywords: ['Vision', 'Freedom', 'Flow', 'Network'],
      superpower: 'You connect people and ideas that never knew they belonged together.',
      growthEdge: 'Channels turn an ocean into power.',
      themes: [
        { title: 'Flow into value',      text: 'Direct Wealth makes 2027 a money-building year. Turn your network and ideas into clear offers and contracts.' },
        { title: 'Structure sets you free', text: 'Direct Officer brings deadlines and roles that channel your broad vision into real results.' },
        { title: 'Deep water, not flood',   text: 'Choose focus over endless options; the ocean is most powerful moving in one direction.' }
      ]
    },
    {
      title: 'The Midnight Rain',
      tagline: 'Soft, penetrating and quietly renewing.',
      description: 'You are rain at midnight — gentle, intuitive and full of hidden life. You sense the unspoken, dream in patterns, and renew whatever you touch.',
      keywords: ['Empathy', 'Imagination', 'Subtlety', 'Renewal'],
      superpower: 'You understand people before they finish speaking.',
      growthEdge: 'Boundaries keep your compassion sustainable.',
      themes: [
        { title: 'Unseen openings',       text: 'Indirect Wealth brings surprising income from side streams, creative work or people who believe in you.' },
        { title: 'Courage under pressure', text: 'Seven Killings pushes you to face a challenge you’ve avoided. Discipline turns pressure into a breakthrough.' },
        { title: 'Rest in your own rhythm', text: 'Protect quiet hours for intuition; your best ideas arrive when you stop pushing.' }
      ]
    }
  ];

  /* Lucky-element strategies (개운 전략) for the paid report */
  var ELEMENT_LUCK = {
    Wood: {
      colors: 'Jade green, teal & fresh leaf',
      direction: 'East',
      numbers: '3 & 8',
      style: 'Natural fibres, green accents, a plant or wood on your desk.',
      habit: 'Morning walks among trees, reading, stretching — grow something living.',
      week: 'Start new projects on Thursday mornings and let them grow all month.'
    },
    Fire: {
      colors: 'Cinnabar red, coral & warm gold',
      direction: 'South',
      numbers: '2 & 7',
      style: 'Warm lamplight, a red or coral accent near where you work.',
      habit: 'Sunlight within an hour of waking, lively company, movement that raises your pulse.',
      week: 'Schedule visibility — pitches, posts, meetings — in the bright middle of the day.'
    },
    Earth: {
      colors: 'Hanji cream, ochre & terracotta',
      direction: 'Centre & Southwest',
      numbers: '5 & 0',
      style: 'Ceramics, linen, warm neutral tones and a tidy, grounded space.',
      habit: 'Slow meals, journaling, tidying your space, steady daily routines.',
      week: 'Anchor big decisions on quiet mornings; build in a buffer day each week.'
    },
    Metal: {
      colors: 'Ivory, silver & crisp white',
      direction: 'West',
      numbers: '4 & 9',
      style: 'Minimal lines, metal accents, one clear focal point per room.',
      habit: 'Declutter, breathe deeply, plan the week with precision, lift weights.',
      week: 'Make the tough call early in the week, then protect a clean evening.'
    },
    Water: {
      colors: 'Midnight indigo, black & deep blue',
      direction: 'North',
      numbers: '1 & 6',
      style: 'Deep blue textiles, glass, mirror or a small fountain nearby.',
      habit: 'Hydrate, swim or bathe, meditate before bed, protect deep sleep.',
      week: 'Reserve one slow evening; your intuition solves in the dark what effort can’t.'
    }
  };

  var STRENGTH_LABELS = {
    strong:   { label: 'Strong',   note: 'Your Day Master carries plenty of support — lead by expressing and directing it outward.' },
    balanced: { label: 'Balanced', note: 'Your Day Master sits in a flexible middle ground — you adapt well and thrive on variety.' },
    gentle:   { label: 'Gentle',   note: 'Your Day Master is lightly supported — build strength through learning, allies and steady rhythm.' }
  };

  var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ------------------------------------------------------------------ */
  /* 3. Calendar & solar-term math                                       */
  /* ------------------------------------------------------------------ */

  function mod(n, m) { return ((n % m) + m) % m; }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function round(n) { return Math.round(n); }

  function julianDayNumber(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  /* Julian date (UTC) from a civil datetime in KST (UTC+9) */
  function jdFromKST(y, m, d, hour, minute) {
    var ms = Date.UTC(y, m - 1, d, hour || 0, minute || 0) - 9 * 3600 * 1000;
    return ms / 86400000 + 2440587.5;
  }

  function solarApparentLongitude(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var Mr = mod(M, 360) * Math.PI / 180;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
          + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
          + 0.000289 * Math.sin(3 * Mr);
    var trueLon = L0 + C;
    var omega = 125.04 - 1934.136 * T;
    var app = trueLon - 0.00569 - 0.00478 * Math.sin(omega * Math.PI / 180);
    return mod(app, 360);
  }

  /* Instant (JD, UTC) when the sun reaches targetLon (0–360°) in the given year */
  function findSolarTermJD(year, targetLon) {
    var doyGuess = mod(targetLon - 285, 360) / 360 * 365.2422;
    var jd = Date.UTC(year, 0, 1) / 86400000 + 2440587.5 + doyGuess;
    for (var i = 0; i < 12; i++) {
      var lon = solarApparentLongitude(jd);
      var diff = mod(targetLon - lon + 180, 360) - 180;
      if (Math.abs(diff) < 1e-6) break;
      jd += diff / 0.98564736;
    }
    return jd;
  }

  /* 12 month-starting solar terms (節), keyed to their month branch:
     立春→寅(2), 驚蟄→卯(3), 清明→辰(4), 立夏→巳(5), 芒種→午(6), 小暑→未(7),
     立秋→申(8), 白露→酉(9), 寒露→戌(10), 立冬→亥(11), 大雪→子(0), 小寒→丑(1) */
  var TERM_TARGETS  = [315, 345, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285];
  var TERM_BRANCHES = [2,   3,   4,  5,  6,  7,   8,   9,   10,  11,  0,   1];

  function termList(year) {
    var out = [];
    for (var i = 0; i < 12; i++) {
      out.push({ branch: TERM_BRANCHES[i], jd: findSolarTermJD(year, TERM_TARGETS[i]), year: year, idx: i });
    }
    return out;
  }

  function kstDateFromJD(jd) {
    return new Date((jd - 2440587.5) * 86400000 + 9 * 3600 * 1000);
  }

  /* ------------------------------------------------------------------ */
  /* 4. Pillar calculations                                              */
  /* ------------------------------------------------------------------ */

  function tenGod(dayStemIdx, otherStemIdx) {
    var d = STEMS[dayStemIdx], o = STEMS[otherStemIdx];
    var de = ELEM_INDEX[d.element], oe = ELEM_INDEX[o.element];
    var samePolarity = d.polarity === o.polarity;
    if (de === oe) return samePolarity ? 'companion' : 'robWealth';
    if (oe === (de + 1) % 5) return samePolarity ? 'eatingGod' : 'hurtingOfficer';
    if (oe === (de + 2) % 5) return samePolarity ? 'indirectWealth' : 'directWealth';
    if (oe === (de + 3) % 5) return samePolarity ? 'sevenKillings' : 'directOfficer';
    return samePolarity ? 'indirectResource' : 'directResource';
  }

  function fiveTigerStem(yearStem) {
    /* 寅-month stem for a given year stem: 甲/己→丙, 乙/庚→戊, 丙/辛→庚, 丁/壬→壬, 戊/癸→甲 */
    return ((Math.floor(yearStem % 5)) * 2 + 2) % 10;
  }

  function monthStemFor(yearStem, monthBranch) {
    var offset = mod(monthBranch - 2, 12); /* months count from 寅 */
    return mod(fiveTigerStem(yearStem) + offset, 10);
  }

  function hourStemFor(dayStem, hourBranch) {
    /* Five Rats rule: 甲己→甲子, 乙庚→丙子, 丙辛→戊子, 丁壬→庚子, 戊癸→壬子 */
    return mod((dayStem % 5) * 2 + hourBranch, 10);
  }

  /* Determine year (by Lichun), month branch (by solar term) and pillars */
  function resolveCalendar(y, m, d, hour, minute) {
    var birthJD = jdFromKST(y, m, d, hour, minute);
    var lichunJD = findSolarTermJD(y, 315);
    var sajuYear = birthJD >= lichunJD ? y : y - 1;

    /* Collect terms spanning previous/current/next year and pick latest ≤ birth */
    var terms = termList(y - 1).concat(termList(y), termList(y + 1));
    terms.sort(function (a, b) { return a.jd - b.jd; });
    var chosen = null;
    for (var i = 0; i < terms.length; i++) {
      if (terms[i].jd <= birthJD) chosen = terms[i]; else break;
    }
    if (!chosen) chosen = terms[0];

    var yearStem = mod(sajuYear - 4, 10);
    var yearBranch = mod(sajuYear - 4, 12);
    var monthBranch = chosen.branch;
    var monthStem = monthStemFor(yearStem, monthBranch);
    var jdn = julianDayNumber(y, m, d);
    var dayStem = mod(jdn + 9, 10);
    var dayBranch = mod(jdn + 1, 12);

    return {
      birthJD: birthJD,
      sajuYear: sajuYear,
      yearStem: yearStem, yearBranch: yearBranch,
      monthStem: monthStem, monthBranch: monthBranch,
      dayStem: dayStem, dayBranch: dayBranch,
      dayIndex: mod(jdn + 49, 60),
      termYear: chosen.year
    };
  }

  function hourForTerms(hourBranch) {
    if (hourBranch === null || hourBranch === undefined) return 12;
    return hourBranch === 0 ? 0 : hourBranch * 2;
  }

  /* ------------------------------------------------------------------ */
  /* 5. Chart calculation                                                */
  /* ------------------------------------------------------------------ */

  function makePillar(stemIdx, branchIdx, dayStem, role) {
    var stem = STEMS[stemIdx];
    var branch = BRANCHES[branchIdx];
    var hidden = HIDDEN_STEMS[branchIdx];
    return {
      role: role,
      stemIndex: stemIdx,
      branchIndex: branchIdx,
      stem: stem,
      branch: branch,
      stemTenGod: TEN_GODS[tenGod(dayStem, stemIdx)],
      stemTenGodKey: tenGod(dayStem, stemIdx),
      branchMainTenGod: TEN_GODS[tenGod(dayStem, hidden[0])],
      branchMainTenGodKey: tenGod(dayStem, hidden[0]),
      hiddenStems: hidden.map(function (s) {
        return { stem: STEMS[s], tenGod: TEN_GODS[tenGod(dayStem, s)], tenGodKey: tenGod(dayStem, s) };
      }),
      element: stem.element,
      branchElement: branch.element
    };
  }

  function computeChart(input) {
    input = input || {};
    var raw = String(input.birthDate || '').trim();
    var match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!match) throw new Error('Please enter your birth date as YYYY-MM-DD.');
    var y = parseInt(match[1], 10), m = parseInt(match[2], 10), d = parseInt(match[3], 10);
    if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
      throw new Error('Please enter a valid birth date between 1900 and 2100.');
    }
    var test = new Date(Date.UTC(y, m - 1, d));
    if (test.getUTCFullYear() !== y || test.getUTCMonth() !== m - 1 || test.getUTCDate() !== d) {
      throw new Error('That date doesn’t exist — please check the day and month.');
    }
    var hourBranch = (input.hourBranch === null || input.hourBranch === undefined || input.hourBranch === '' || input.hourBranch === 'unknown')
      ? null : Number(input.hourBranch);
    if (hourBranch !== null && (isNaN(hourBranch) || hourBranch < 0 || hourBranch > 11)) hourBranch = null;

    var cal = resolveCalendar(y, m, d, hourForTerms(hourBranch), 0);

    /* Four pillars */
    var yearPillar  = makePillar(cal.yearStem,  cal.yearBranch,  cal.dayStem, 'Year');
    var monthPillar = makePillar(cal.monthStem, cal.monthBranch, cal.dayStem, 'Month');
    var dayPillar   = makePillar(cal.dayStem,   cal.dayBranch,   cal.dayStem, 'Day');
    var hourPillar  = null;
    if (hourBranch !== null) {
      hourPillar = makePillar(hourStemFor(cal.dayStem, hourBranch), hourBranch, cal.dayStem, 'Hour');
    }

    /* Five elements — surface counts (visible stems + branches) */
    var surface = { Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0 };
    var pillarsList = [yearPillar, monthPillar, dayPillar];
    if (hourPillar) pillarsList.push(hourPillar);
    pillarsList.forEach(function (p) {
      surface[p.stem.element] += 1;
      surface[p.branch.element] += 1;
    });
    var totalSurface = pillarsList.length * 2;
    var surfacePct = {};
    ELEM_CYCLE.forEach(function (e) { surfacePct[e] = round(surface[e] / totalSurface * 100); });

    /* Weighted element energy for Day Master strength (stems + hidden stems + season) */
    var weighted = { Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0 };
    function addStemW(s, wt) { weighted[STEMS[s].element] += wt; }
    function addBranchHiddenW(b, wMain, wSec, wThird) {
      var hs = HIDDEN_STEMS[b];
      hs.forEach(function (s, i) {
        weighted[STEMS[s].element] += (i === 0 ? wMain : i === 1 ? wSec : wThird);
      });
    }
    addStemW(cal.yearStem, 1);     addBranchHiddenW(cal.yearBranch, 1.2, 0.35, 0.15);
    addStemW(cal.monthStem, 1);    addBranchHiddenW(cal.monthBranch, 1.2, 0.35, 0.15);
    weighted[BRANCHES[cal.monthBranch].element] += 0.8; /* seasonal command */
    addStemW(cal.dayStem, 1);      addBranchHiddenW(cal.dayBranch, 1.2, 0.35, 0.15);
    if (hourPillar) { addStemW(hourPillar.stemIndex, 1); addBranchHiddenW(hourPillar.branchIndex, 1.2, 0.35, 0.15); }

    var wTotal = 0;
    ELEM_CYCLE.forEach(function (e) { wTotal += weighted[e]; });
    var weightedPct = {};
    ELEM_CYCLE.forEach(function (e) { weightedPct[e] = round(weighted[e] / wTotal * 100); });

    var dayStemIdx = cal.dayStem;
    var dm = STEMS[dayStemIdx];
    var dmElemIdx = ELEM_INDEX[dm.element];
    var resourceElem = ELEM_CYCLE[(dmElemIdx + 4) % 5];
    var outputElem   = ELEM_CYCLE[(dmElemIdx + 1) % 5];
    var wealthElem   = ELEM_CYCLE[(dmElemIdx + 2) % 5];
    var officerElem  = ELEM_CYCLE[(dmElemIdx + 3) % 5];

    var supportRatio = (weighted[dm.element] + weighted[resourceElem]) / wTotal;
    var strengthScore = round(supportRatio * 100);
    var strengthKey = supportRatio >= 0.56 ? 'strong' : supportRatio <= 0.42 ? 'gentle' : 'balanced';

    /* Favorable (용신) & avoid elements */
    var favorable, avoid;
    if (strengthKey === 'gentle') {
      favorable = [resourceElem, dm.element];
      avoid = [officerElem];
    } else if (strengthKey === 'strong') {
      var primary = weighted[outputElem] <= weighted[wealthElem] ? outputElem : wealthElem;
      var secondary = primary === outputElem ? wealthElem : outputElem;
      favorable = [primary, secondary];
      avoid = [dm.element];
    } else {
      /* Balanced: cultivate the quietest element */
      var weakest = ELEM_CYCLE.slice().sort(function (a, b) { return weighted[a] - weighted[b]; })[0];
      var strongest = ELEM_CYCLE.slice().sort(function (a, b) { return weighted[b] - weighted[a]; })[0];
      favorable = [weakest, weakest === outputElem ? resourceElem : outputElem];
      avoid = [strongest];
    }
    /* Deduplicate favorable list */
    favorable = favorable.filter(function (v, i, arr) { return arr.indexOf(v) === i; });

    /* Surface balance summary */
    var sortedSurf = ELEM_CYCLE.slice().sort(function (a, b) { return surface[b] - surface[a]; });
    var dominant = sortedSurf[0];
    var lightest = sortedSurf[sortedSurf.length - 1];
    var elementSentence;
    if (surface[dominant] - surface[lightest] <= 1) {
      elementSentence = 'Your five elements are unusually even — ' + dominant + ' and ' + lightest + ' both hold ' + surfacePct[dominant] + '%.';
    } else {
      elementSentence = ELEM_INFO[dominant].en + ' leads your chart at ' + surfacePct[dominant] + '%, while ' + ELEM_INFO[lightest].en + ' is the quietest at ' + surfacePct[lightest] + '%.';
    }

    var archetype = ARCHETYPES[dayStemIdx];
    var year2027StemTenGodKey = tenGod(dayStemIdx, 3);                 /* 2027 丁 */
    var year2027BranchTenGodKey = tenGod(dayStemIdx, HIDDEN_STEMS[7][0]); /* 未 main qi 己 */

    var chart = {
      name: (input.name || '').trim(),
      gender: input.gender || '',
      birthDate: raw,
      y: y, m: m, d: d,
      hourBranch: hourBranch,
      hourSlot: hourBranch === null ? null : HOUR_SLOTS[hourBranch],
      sajuYear: cal.sajuYear,
      pillars: {
        year: yearPillar,
        month: monthPillar,
        day: dayPillar,
        hour: hourPillar
      },
      dayMaster: {
        stemIndex: dayStemIdx,
        stem: dm,
        element: dm.element,
        polarity: dm.polarity,
        elementIdx: dmElemIdx,
        title: archetype.title,
        displayName: dm.polarity + ' ' + dm.element + ' — ' + archetype.title,
        archetype: archetype
      },
      elements: {
        surface: surface,
        surfacePct: surfacePct,
        weighted: weighted,
        weightedPct: weightedPct,
        dominant: dominant,
        lightest: lightest,
        sentence: elementSentence
      },
      strength: {
        key: strengthKey,
        label: STRENGTH_LABELS[strengthKey].label,
        note: STRENGTH_LABELS[strengthKey].note,
        score: strengthScore
      },
      favorable: favorable,
      avoid: avoid,
      relations: {
        resource: resourceElem,
        output: outputElem,
        wealth: wealthElem,
        officer: officerElem
      },
      year2027: {
        stem: STEMS[3],
        branch: BRANCHES[7],
        label: '丁未 · Year of the Fire Goat',
        stemTenGod: TEN_GODS[year2027StemTenGodKey],
        stemTenGodKey: year2027StemTenGodKey,
        branchTenGod: TEN_GODS[year2027BranchTenGodKey],
        branchTenGodKey: year2027BranchTenGodKey
      }
    };

    chart.report2027 = compute2027Report(chart);
    return chart;
  }

  /* ------------------------------------------------------------------ */
  /* 6. 2027 monthly report (used for the free teaser & the full report) */
  /* ------------------------------------------------------------------ */

  /* Months Jan–Dec 2027 start at these solar terms (KST): 小寒 … 大雪 */
  var MONTH_START_TARGETS = [285, 315, 345, 15, 45, 75, 105, 135, 165, 195, 225, 255];

  var MONTH_PHRASES = {
    wealth:   'Money momentum — invoice, renew, negotiate or launch an offer.',
    officer:  'Career momentum — take responsibility and let your title catch up.',
    output:   'Your voice travels — publish, pitch, present or create.',
    resource: 'Study & restore — learning, mentors and quiet refills pay off.',
    social:   'Allies and rivals arrive together — choose your circle with care.'
  };

  var BOND_NOTES = {
    harmony:   'A six-harmony bond with your Day branch supports big moves.',
    clash:     'A push-and-pull month — slow down decisions and stay rested.',
    triad:     'Part of a strong triad with your Day branch — allies align.',
    resonance: 'Echoes your Day branch — personal choices feel louder this month.',
    neutral:   'Steady, neutral month — your own rhythm sets the pace.'
  };

  function branchBond(a, b) {
    if (a === b) return 'resonance';
    var diff = mod(a - b, 12);
    if (diff === 6) return 'clash';
    var harmonyPairs = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
    for (var i = 0; i < harmonyPairs.length; i++) {
      var p = harmonyPairs[i];
      if ((a === p[0] && b === p[1]) || (a === p[1] && b === p[0])) return 'harmony';
    }
    var triads = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
    for (var t = 0; t < triads.length; t++) {
      if (triads[t].indexOf(a) !== -1 && triads[t].indexOf(b) !== -1) return 'triad';
    }
    return 'neutral';
  }

  function monthPillarForDate(y, m, d, hour, minute) {
    var cal = resolveCalendar(y, m, d, hour, minute);
    return { stem: cal.monthStem, branch: cal.monthBranch };
  }

  function monthProfile(chart, monthStemIdx, monthBranchIdx) {
    var dm = chart.dayMaster.stemIndex;
    var cat = { social: 0, output: 0, wealth: 0, officer: 0, resource: 0 };
    function addCat(key, w) { cat[TEN_GODS[key].cat] += w; }
    addCat(tenGod(dm, monthStemIdx), 1.0);
    var hs = HIDDEN_STEMS[monthBranchIdx];
    hs.forEach(function (s, i) { addCat(tenGod(dm, s), i === 0 ? 1.5 : i === 1 ? 0.6 : 0.3); });
    var total = 0;
    Object.keys(cat).forEach(function (k) { total += cat[k]; });
    var shares = {};
    Object.keys(cat).forEach(function (k) { shares[k] = cat[k] / total; });

    var bond = branchBond(monthBranchIdx, chart.pillars.day.branchIndex);
    var bonus = bond === 'harmony' ? 5 : bond === 'triad' ? 3 : bond === 'clash' ? -5 : 0;

    var wealth = round(42 + 46 * shares.wealth + 20 * shares.output - 12 * shares.officer - 10 * shares.resource + bonus);
    var career = round(40 + 44 * shares.officer + 26 * shares.output + 14 * shares.resource - 12 * shares.social + bonus);
    var love = round(44 + 26 * shares.social + 20 * shares.resource + 14 * shares.output + 8 * shares.wealth
      - (bond === 'clash' ? 12 : 0) + (bond === 'harmony' ? 10 : 0) + (bond === 'resonance' ? 4 : 0));
    wealth = clamp(wealth, 20, 98);
    career = clamp(career, 20, 98);
    love = clamp(love, 20, 98);

    var dominantCat = 'social', domVal = -1;
    Object.keys(shares).forEach(function (k) { if (shares[k] > domVal) { domVal = shares[k]; dominantCat = k; } });

    return {
      shares: shares,
      dominantCategory: dominantCat,
      dominantLabel: CATEGORY_LABEL[dominantCat],
      wealth: wealth, career: career, love: love,
      overall: round((wealth + career + love) / 3),
      bond: bond,
      bondNote: BOND_NOTES[bond],
      phrase: MONTH_PHRASES[dominantCat]
    };
  }

  function compute2027Report(chart) {
    var months = [];
    for (var i = 0; i < 12; i++) {
      var monthNum = i + 1;
      /* mid-month noon KST gives the month pillar for that solar month */
      var mp = monthPillarForDate(2027, monthNum, 15, 12, 0);
      var startJD = findSolarTermJD(2027, MONTH_START_TARGETS[i]);
      var endJD = i < 11 ? findSolarTermJD(2027, MONTH_START_TARGETS[i + 1]) : findSolarTermJD(2028, 285);
      var sd = kstDateFromJD(startJD), ed = kstDateFromJD(endJD);
      var prof = monthProfile(chart, mp.stem, mp.branch);
      months.push({
        index: i,
        month: MONTH_NAMES[i],
        range: MONTH_NAMES[sd.getUTCMonth()].slice(0, 3) + ' ' + sd.getUTCDate() + ' – ' + MONTH_NAMES[ed.getUTCMonth()].slice(0, 3) + ' ' + ed.getUTCDate(),
        pillarStem: STEMS[mp.stem],
        pillarBranch: BRANCHES[mp.branch],
        pillarHan: STEMS[mp.stem].han + BRANCHES[mp.branch].han,
        pillarRoman: STEMS[mp.stem].roman + ' ' + BRANCHES[mp.branch].roman,
        wealth: prof.wealth,
        career: prof.career,
        love: prof.love,
        overall: prof.overall,
        bond: prof.bond,
        bondNote: prof.bondNote,
        phrase: prof.phrase,
        dominantCategory: prof.dominantCategory,
        dominantLabel: prof.dominantLabel
      });
    }
    var byOverall = months.slice().sort(function (a, b) { return b.overall - a.overall; });
    var byWealth = months.slice().sort(function (a, b) { return b.wealth - a.wealth; });
    var byCareer = months.slice().sort(function (a, b) { return b.career - a.career; });
    var byLove = months.slice().sort(function (a, b) { return b.love - a.love; });

    var primaryLuck = ELEMENT_LUCK[chart.favorable[0]];
    var secondaryLuck = ELEMENT_LUCK[chart.favorable[1] || chart.favorable[0]];

    return {
      months: months,
      powerMonth: byOverall[0],
      restMonth: byOverall[byOverall.length - 1],
      bestWealthMonth: byWealth[0],
      bestCareerMonth: byCareer[0],
      bestLoveMonth: byLove[0],
      lucky: {
        primaryElement: chart.favorable[0],
        secondaryElement: chart.favorable[1] || chart.favorable[0],
        primaryLuck: primaryLuck,
        secondaryLuck: secondaryLuck
      }
    };
  }

  /* ------------------------------------------------------------------ */
  /* 7. Compatibility (궁합) — two-chart synastry teaser & full score     */
  /* ------------------------------------------------------------------ */

  function computeCompatibility(chartA, chartB) {
    var dmA = chartA.dayMaster, dmB = chartB.dayMaster;
    var eA = dmA.elementIdx, eB = dmB.elementIdx;

    /* 1) Day Master element relation (0–30) */
    var dmScore, dmNote;
    if (eA === eB) {
      dmScore = 22 + (dmA.stem.polarity !== dmB.stem.polarity ? 4 : 0);
      dmNote = 'Same element — you understand each other instinctively, though you may compete for the same spotlight.';
    } else if ((eA + 1) % 5 === eB || (eB + 1) % 5 === eA) {
      dmScore = 28;
      dmNote = 'One of you naturally feeds the other’s element — a generative, encouraging bond.';
    } else if ((eA + 2) % 5 === eB || (eB + 2) % 5 === eA) {
      dmScore = 15;
      dmNote = 'A controlling dynamic — strong sparks and strong wills; respect turns friction into drive.';
    } else {
      dmScore = 23;
      dmNote = 'Complementary elements — different instincts that quietly support each other.';
    }

    /* 2) Day branch harmony (0–30) */
    var bond = branchBond(chartA.pillars.day.branchIndex, chartB.pillars.day.branchIndex);
    var branchScore = bond === 'harmony' ? 30 : bond === 'triad' ? 26 : bond === 'resonance' ? 22 : bond === 'neutral' ? 16 : 7;
    var branchNote = {
      harmony: 'Your Day branches form a six-harmony pair — an ease that feels almost familiar.',
      triad: 'Your Day branches belong to the same triad — shared values and a common direction.',
      resonance: 'Your Day branches echo each other — you mirror one another’s rhythms.',
      neutral: 'Your Day branches are neutral — the bond is built by choices, not fate.',
      clash: 'Your Day branches clash — differences are vivid; patience and space turn this into growth.'
    }[bond];

    /* 3) Element complementarity (0–40): how well each chart supplies the other's favorable elements */
    function supply(chart, other) {
      /* share of `other`'s visible elements that match `chart`'s favorable elements */
      var fav = chart.favorable;
      var pct = other.elements.surfacePct;
      var prim = pct[fav[0]] || 0;
      var sec = (fav[1] && fav[1] !== fav[0]) ? (pct[fav[1]] || 0) : 0;
      return clamp(Math.round(prim + sec), 0, 100);
    }
    var supplyA = supply(chartA, chartB);
    var supplyB = supply(chartB, chartA);
    var elemScore = clamp(Math.round((supplyA + supplyB) / 2 * 0.5), 6, 40);
    var elemNote = 'Your charts supply ' + supplyA + '% and ' + supplyB + '% of what the other needs — '
      + (elemScore >= 30 ? 'a naturally nourishing exchange of elements.' : elemScore >= 22 ? 'a helpful, gentle elemental balance.' : 'some gaps to cover with conscious support.');

    var total = clamp(Math.round(dmScore + branchScore + elemScore), 0, 100);
    var band, summary;
    if (total >= 80) { band = 'Rare Harmony'; summary = 'Your charts feed each other’s missing elements — a rare, easy harmony.'; }
    else if (total >= 68) { band = 'Strong Match'; summary = 'Strong natural sync: you balance each other’s energy with little effort.'; }
    else if (total >= 55) { band = 'Warm Balance'; summary = 'Warm and workable — the bond grows as you communicate openly.'; }
    else if (total >= 42) { band = 'Growing Together'; summary = 'Different rhythms — friction here is a teacher, not a verdict.'; }
    else { band = 'High Friction, High Growth'; summary = 'High friction, high growth: patience turns sparks into warmth.'; }

    return {
      score: total,
      band: band,
      summary: summary,
      parts: {
        dm: { score: dmScore, max: 30, note: dmNote },
        branch: { score: branchScore, max: 30, note: branchNote },
        elements: { score: elemScore, max: 40, note: elemNote }
      },
      labelA: (chartA.name || 'You') + ' → ' + (chartB.name || 'Partner'),
      labelB: (chartB.name || 'Partner') + ' → ' + (chartA.name || 'You')
    };
  }

  /* ------------------------------------------------------------------ */
  /* 8. Export                                                           */
  /* ------------------------------------------------------------------ */

  var KSAJU = {
    ELEM_CYCLE: ELEM_CYCLE,
    ELEM_INDEX: ELEM_INDEX,
    ELEM_INFO: ELEM_INFO,
    STEMS: STEMS,
    BRANCHES: BRANCHES,
    HIDDEN_STEMS: HIDDEN_STEMS,
    HOUR_SLOTS: HOUR_SLOTS,
    TEN_GODS: TEN_GODS,
    CATEGORY_LABEL: CATEGORY_LABEL,
    ARCHETYPES: ARCHETYPES,
    ELEMENT_LUCK: ELEMENT_LUCK,
    STRENGTH_LABELS: STRENGTH_LABELS,
    MONTH_NAMES: MONTH_NAMES,
    tenGod: tenGod,
    computeChart: computeChart,
    computeCompatibility: computeCompatibility,
    findSolarTermJD: findSolarTermJD,
    julianDayNumber: julianDayNumber
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = KSAJU;
  global.KSAJU = KSAJU;
})(typeof window !== 'undefined' ? window : this);
