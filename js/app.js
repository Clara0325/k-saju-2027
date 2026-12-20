/* ==========================================================================
   K-Saju 2027 — UI controller
   ========================================================================== */
(function () {
  'use strict';

  var E = window.KSAJU;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var PROFILE_KEY = 'ksaju2027_profile_v1';
  var LEADS_KEY = 'ksaju2027_leads_v1';
  var state = { chart: null, compatChart: null };

  var PLAN_INFO = {
    single: {
      key: 'single',
      name: 'Full 2027 Destiny Report',
      short: 'Full Report',
      price: '$19.90',
      url: function () { return (typeof CHECKOUT_URL_SINGLE !== 'undefined' && CHECKOUT_URL_SINGLE) ? CHECKOUT_URL_SINGLE : ''; },
      features: [
        '12 monthly readings — wealth, career & love for every month of 2027',
        'Your power months & rest months, ranked from actual month pillars',
        'Lucky-element strategy (개운): colors, direction, numbers & weekly habits',
        'Ten Gods deep dive — how 2027’s 丁未 energy speaks to your Day Master',
        'Branch-bond notes: which months harmonise or challenge your Day pillar',
        'Delivered as a private personalised web report'
      ]
    },
    bundle: {
      key: 'bundle',
      name: '2027 Destiny + Compatibility Bundle',
      short: 'Destiny + Compatibility Bundle',
      price: '$39.00',
      url: function () { return (typeof CHECKOUT_URL_BUNDLE !== 'undefined' && CHECKOUT_URL_BUNDLE) ? CHECKOUT_URL_BUNDLE : ''; },
      features: [
        'Everything in the Full 2027 Destiny Report',
        'Full Compatibility (궁합) reading for two charts — up to 3 pairings',
        'Day Master & Day branch synastry with element-exchange breakdown',
        '2027 relationship timing for your pair: best months to commit, travel or talk',
        'A guided “how to use your charts together” playbook'
      ]
    }
  };

  /* ---------------------------------------------------------------- */
  /* Helpers                                                           */
  /* ---------------------------------------------------------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  function storageGet(key, fallback) {
    try { var raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
  function loadLeads() { return storageGet(LEADS_KEY, []); }
  function saveLead(payload) {
    var leads = loadLeads();
    leads.push(payload);
    storageSet(LEADS_KEY, leads.slice(-50));
  }

  function formatBirthDate(y, m, d) {
    try {
      return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    } catch (e) { return y + '-' + m + '-' + d; }
  }

  /* ---------------------------------------------------------------- */
  /* Init                                                              */
  /* ---------------------------------------------------------------- */
  function init() {
    populateHourSelects();
    restoreProfile();
    bindEvents();
    $('#year').textContent = String(new Date().getFullYear());
    setupReveal();
  }

  function populateHourSelects() {
    var optionsHtml = '<option value="unknown">Unknown — I only know my date</option>' +
      E.HOUR_SLOTS.map(function (h) {
        return '<option value="' + h.branch + '">' + esc(h.label) + ' · ' + esc(h.time) + '</option>';
      }).join('');
    $('#birth-hour').innerHTML = optionsHtml;
    $('#birth-hour').value = 'unknown';

    var compatHtml = '<option value="unknown">Unknown — date only</option>' + E.HOUR_SLOTS.map(function (h) {
      return '<option value="' + h.branch + '">' + esc(h.label) + ' · ' + esc(h.time) + '</option>';
    }).join('');
    $('#compat-hour').innerHTML = compatHtml;
    $('#compat-hour').value = 'unknown';
  }

  function restoreProfile() {
    var p = storageGet(PROFILE_KEY, null);
    if (!p) return;
    if (p.name) $('#name').value = p.name;
    if (p.birthDate) $('#birth-date').value = p.birthDate;
    if (p.hourBranch !== undefined && p.hourBranch !== null) {
      var v = p.hourBranch === null ? 'unknown' : String(p.hourBranch);
      if ($('#birth-hour').querySelector('option[value="' + v + '"]')) $('#birth-hour').value = v;
    }
    if (p.gender) {
      var radio = document.querySelector('input[name="gender"][value="' + p.gender + '"]');
      if (radio) radio.checked = true;
    }
  }

  function saveProfile() {
    var genderEl = document.querySelector('input[name="gender"]:checked');
    var hourVal = $('#birth-hour').value;
    storageSet(PROFILE_KEY, {
      name: $('#name').value.trim(),
      birthDate: $('#birth-date').value,
      hourBranch: hourVal === 'unknown' ? null : Number(hourVal),
      gender: genderEl ? genderEl.value : 'prefer-not'
    });
  }

  function bindEvents() {
    $('#saju-form').addEventListener('submit', onSubmitSaju);
    $('#compat-form').addEventListener('submit', onSubmitCompat);

    document.addEventListener('click', function (e) {
      var buy = e.target.closest('.buy-btn');
      if (buy) {
        e.preventDefault();
        handleBuy(buy.getAttribute('data-plan'));
        return;
      }
      if (e.target.closest('[data-modal-close]')) closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#modal-root').hidden) closeModal();
    });
  }

  function setupReveal() {
    if (!('IntersectionObserver' in window)) {
      $$('.reveal').forEach(function (el) { el.classList.add('in-view'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in-view');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  }

  /* ---------------------------------------------------------------- */
  /* Main saju form                                                    */
  /* ---------------------------------------------------------------- */
  function onSubmitSaju(e) {
    e.preventDefault();
    var errorEl = $('#form-error');
    errorEl.hidden = true;

    var name = $('#name').value.trim();
    var birthDate = $('#birth-date').value;
    var hourVal = $('#birth-hour').value;
    var genderEl = document.querySelector('input[name="gender"]:checked');
    var gender = genderEl ? genderEl.value : 'prefer-not';

    if (!birthDate) {
      showFormError(errorEl, 'Please choose your birth date to cast your chart.');
      return;
    }

    var chart;
    try {
      chart = E.computeChart({
        name: name,
        birthDate: birthDate,
        hourBranch: hourVal === 'unknown' ? null : Number(hourVal),
        gender: gender
      });
    } catch (err) {
      showFormError(errorEl, err && err.message ? err.message : 'Please check your birth date and try again.');
      return;
    }

    state.chart = chart;
    state.compatChart = null;
    saveProfile();
    renderResults(chart);

    var results = $('#results');
    results.hidden = false;
    var resultTitle = $('#result-title');
    if (resultTitle) resultTitle.setAttribute('tabindex', '-1');
    window.setTimeout(function () {
      results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }

  function showFormError(el, message) {
    el.textContent = message;
    el.hidden = false;
  }

  function activateReveals(root) {
    $$('.reveal', root).forEach(function (el, i) {
      window.setTimeout(function () { el.classList.add('in-view'); }, 40 + i * 70);
    });
  }

  /* ---------------------------------------------------------------- */
  /* Results rendering                                                 */
  /* ---------------------------------------------------------------- */
  function renderResults(chart) {
    var dm = chart.dayMaster;
    var arch = dm.archetype;

    /* Header */
    $('#result-greeting').innerHTML = chart.name
      ? 'Prepared for <strong>' + esc(chart.name) + '</strong> — born ' + esc(formatBirthDate(chart.y, chart.m, chart.d)) + '.'
      : 'Born ' + esc(formatBirthDate(chart.y, chart.m, chart.d)) + '. Here is what your chart says about the year ahead.';

    var hourText = chart.hourSlot
      ? chart.hourSlot.roman + ' Hour ' + chart.hourSlot.label.split(' ').pop() + ' · ' + chart.hourSlot.time
      : 'Hour unknown';
    var metaHtml = [
      '<span class="meta-chip"><i class="meta-dot"></i>' + esc(formatBirthDate(chart.y, chart.m, chart.d)) + '</span>',
      '<span class="meta-chip"><i class="meta-dot"></i>' + esc(hourText) + '</span>',
      '<span class="meta-chip"><i class="meta-dot"></i>Saju year ' + chart.sajuYear + ' · ' + esc(chart.pillars.year.stem.roman) + ' ' + esc(chart.pillars.year.branch.animal) + '</span>',
      '<span class="meta-chip meta-chip-gold"><i class="meta-dot"></i>' + esc(dm.displayName) + '</span>'
    ].join('');
    $('#result-meta').innerHTML = metaHtml;

    /* Pillars */
    $('#pillars-grid').innerHTML = renderPillars(chart);

    /* Archetype */
    $('#archetype-card').innerHTML = renderArchetype(chart);

    /* Elements */
    $('#radar-chart').innerHTML = radarSvg(chart.elements.surfacePct);
    renderElementBars(chart);
    renderStrength(chart);

    /* Themes */
    $('#themes-intro').innerHTML = '2027 is <strong>丁未 — the Year of the Fire Goat</strong>. For a ' + esc(dm.displayName) +
      ' chart it arrives as <strong>' + esc(chart.year2027.stemTenGod.en) + '</strong> (' + chart.year2027.stemTenGod.han +
      ') on a <strong>' + esc(chart.year2027.branchTenGod.en) + '</strong> branch. Here is what to ride — and what to watch.';
    $('#themes-grid').innerHTML = arch.themes.map(function (t, i) {
      return '<article class="theme-card">' +
        '<span class="theme-num">0' + (i + 1) + '</span>' +
        '<h4>' + esc(t.title) + '</h4>' +
        '<p>' + esc(t.text) + '</p>' +
        '</article>';
    }).join('');

    /* Free teaser of the full report */
    $('#teaser-card').innerHTML = renderTeaser(chart);

    /* Reset compatibility */
    $('#compat-result').hidden = true;
    $('#compat-result').innerHTML = '';
    $('#compat-error').hidden = true;
    $('#compat-form').reset();
    populateHourSelects();

    activateReveals($('#results'));
  }

  function renderPillars(chart) {
    var order = ['year', 'month', 'day', 'hour'];
    var titles = { year: 'Year', month: 'Month', day: 'Day', hour: 'Hour' };
    var subs = { year: 'Roots & Ancestry', month: 'Career & Path', day: 'Self & Partner', hour: 'Future & Legacy' };
    return order.map(function (key) {
      var p = chart.pillars[key];
      var title = titles[key], sub = subs[key];
      var isDay = key === 'day';
      var cls = 'pillar-card' + (isDay ? ' pillar-day' : '') + (!p ? ' pillar-unknown' : '');
      var badge = isDay ? '<span class="day-badge">DAY MASTER</span>' : '';
      var head = '<div class="pillar-head"><span class="pillar-role">' + title + '</span><span class="pillar-sub">' + sub + '</span></div>';
      if (!p) {
        return '<article class="' + cls + '">' + head +
          '<div class="pillar-empty"><span class="char han">?</span><p>Hour unknown</p><span>Add a birth window next time to reveal your Hour pillar.</span></div>' +
          '</article>';
      }
      var stemEl = E.ELEM_INFO[p.stem.element];
      var branchEl = E.ELEM_INFO[p.branch.element];
      var hidden = p.hiddenStems.map(function (hs) {
        return '<span class="hidden-tag" title="' + esc(hs.tenGod.en) + '">' + hs.stem.han + ' <em>' + esc(hs.tenGod.en) + '</em></span>';
      }).join('');
      return '<article class="' + cls + '">' + badge + head +
        '<div class="pillar-chars">' +
          '<div class="char-block">' +
            '<span class="char han" aria-label="' + esc(p.stem.pinyin + ' ' + p.stem.polarity + ' ' + p.stem.element) + '">' + p.stem.han + '</span>' +
            '<span class="char-roman">' + esc(p.stem.roman) + '</span>' +
            '<span class="char-sub">' + esc(p.stem.polarity + ' ' + p.stem.element) + '</span>' +
            '<span class="el-pill" style="--el-color:' + stemEl.color + '">' + stemEl.han + ' ' + esc(p.stem.element) + '</span>' +
            '<span class="tengod-pill">' + esc(p.stemTenGod.en) + ' <em>' + p.stemTenGod.han + '</em></span>' +
          '</div>' +
          '<div class="char-divider" aria-hidden="true"></div>' +
          '<div class="char-block">' +
            '<span class="char han" aria-label="' + esc(p.branch.pinyin + ' ' + p.branch.animal) + '">' + p.branch.han + '</span>' +
            '<span class="char-roman">' + esc(p.branch.roman) + '</span>' +
            '<span class="char-sub">' + esc(p.branch.polarity + ' ' + p.branch.element) + ' · ' + esc(p.branch.animal) + '</span>' +
            '<span class="el-pill" style="--el-color:' + branchEl.color + '">' + branchEl.han + ' ' + esc(p.branch.element) + '</span>' +
            '<span class="tengod-pill">' + esc(p.branchMainTenGod.en) + ' <em>' + p.branchMainTenGod.han + '</em></span>' +
          '</div>' +
        '</div>' +
        '<div class="pillar-hidden"><span class="hidden-label">Hidden stems</span><div class="hidden-list">' + hidden + '</div></div>' +
        '</article>';
    }).join('');
  }

  function renderArchetype(chart) {
    var dm = chart.dayMaster, arch = dm.archetype;
    return '<div class="arch-eyebrow">YOUR DAY MASTER · 일간</div>' +
      '<div class="arch-main">' +
        '<div class="arch-seal" aria-hidden="true">' +
          '<span class="arch-han">' + dm.stem.han + '</span>' +
          '<span class="arch-el">' + esc(dm.polarity) + ' ' + esc(dm.element) + '</span>' +
        '</div>' +
        '<div class="arch-copy">' +
          '<h3>' + esc(dm.displayName) + '</h3>' +
          '<p class="arch-tagline">' + esc(arch.tagline) + '</p>' +
          '<p class="arch-desc">' + esc(arch.description) + '</p>' +
          '<div class="chip-row">' + arch.keywords.map(function (k) { return '<span class="chip">' + esc(k) + '</span>'; }).join('') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="arch-duo">' +
        '<div class="arch-duo-item"><span class="mini-label">Superpower</span><p>' + esc(arch.superpower) + '</p></div>' +
        '<div class="arch-duo-item"><span class="mini-label">Growth edge</span><p>' + esc(arch.growthEdge) + '</p></div>' +
      '</div>';
  }

  function radarSvg(pct) {
    var cx = 190, cy = 162, R = 92;
    var order = E.ELEM_CYCLE;
    function pt(i, r) {
      var a = (-90 + i * 72) * Math.PI / 180;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }
    function poly(r) {
      return order.map(function (e, i) { var p = pt(i, r); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    }
    var svg = '<svg viewBox="0 0 380 332" class="radar-svg" role="img" aria-label="Five Elements radar chart">';
    svg += '<defs><radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0%" stop-color="#d9b36a" stop-opacity="0.35"/>' +
      '<stop offset="100%" stop-color="#d9b36a" stop-opacity="0.05"/>' +
      '</radialGradient></defs>';
    [0.25, 0.5, 0.75, 1].forEach(function (f) {
      svg += '<polygon points="' + poly(R * f) + '" class="radar-ring' + (f === 1 ? ' radar-ring-outer' : '') + '"/>';
    });
    order.forEach(function (e, i) {
      var p = pt(i, R);
      svg += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" class="radar-spoke"/>';
    });
    var dataPts = order.map(function (e, i) {
      var v = Math.max(7, pct[e] || 0);
      return pt(i, R * v / 100);
    });
    svg += '<polygon points="' + dataPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" class="radar-area"/>';
    dataPts.forEach(function (p, i) {
      var e = order[i];
      svg += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.6" class="radar-dot" style="fill:' + E.ELEM_INFO[e].color + '"/>';
    });
    order.forEach(function (e, i) {
      var p = pt(i, R + 27);
      var anchor = Math.abs(p[0] - cx) < 14 ? 'middle' : (p[0] > cx ? 'start' : 'end');
      var info = E.ELEM_INFO[e];
      svg += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 3).toFixed(1) + '" text-anchor="' + anchor + '" class="radar-label-han" fill="' + info.color + '">' + info.han + '</text>';
      svg += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 12).toFixed(1) + '" text-anchor="' + anchor + '" class="radar-label-en">' + info.en + ' ' + (pct[e] || 0) + '%</text>';
    });
    svg += '</svg>';
    return svg;
  }

  function renderElementBars(chart) {
    var el = chart.elements;
    $('#element-bars').innerHTML = E.ELEM_CYCLE.map(function (e) {
      var info = E.ELEM_INFO[e];
      var pct = el.surfacePct[e] || 0;
      return '<div class="el-row">' +
        '<div class="el-row-head">' +
          '<span class="el-name"><span class="el-dot" style="background:' + info.color + '"></span>' + info.han + ' ' + info.en + '</span>' +
          '<span class="el-val">' + pct + '% <small>×' + el.surface[e] + '</small></span>' +
        '</div>' +
        '<div class="el-bar"><i style="width:' + pct + '%;background:linear-gradient(90deg,' + info.color + '88,' + info.color + ')"></i></div>' +
        '</div>';
    }).join('');
    $('#element-summary').textContent = el.sentence;
  }

  function renderStrength(chart) {
    var s = chart.strength;
    $('#strength-value').textContent = s.label + ' · ' + s.score + '/100';
    $('#strength-marker').style.left = s.score + '%';
    $('#strength-note').textContent = s.note;

    var fav = chart.favorable;
    var favHtml = fav.map(function (e, i) {
      var info = E.ELEM_INFO[e];
      return '<span class="fav-chip" style="--el-color:' + info.color + '">' +
        '<span class="fav-han">' + info.han + '</span>' + info.en +
        (i === 0 ? '<em>primary</em>' : '<em>support</em>') + '</span>';
    }).join('');
    if (chart.avoid && chart.avoid[0]) {
      var av = E.ELEM_INFO[chart.avoid[0]];
      favHtml += '<span class="fav-chip fav-chip-avoid" style="--el-color:' + av.color + '"><span class="fav-han">' + av.han + '</span>' + av.en + '<em>go easy</em></span>';
    }
    $('#favorable-chips').innerHTML = favHtml;
    $('#favorable-note').textContent = 'Cultivate ' + fav[0] + (fav[1] && fav[1] !== fav[0] ? ' and ' + fav[1] : '') +
      ' — these are the energies that bring your ' + chart.dayMaster.polarity + ' ' + chart.dayMaster.element +
      ' Day Master into balance.' + (chart.avoid && chart.avoid[0] ? ' Too much ' + chart.avoid[0] + ' can tip the scale.' : '');
  }

  function scoreRow(label, value) {
    return '<div class="tm-score"><span class="tm-score-label">' + label + '</span>' +
      '<div class="tm-score-bar"><i style="width:' + value + '%"></i></div>' +
      '<span class="tm-score-val">' + value + '</span></div>';
  }

  function renderTeaser(chart) {
    var m = chart.report2027.powerMonth;
    return '<div class="teaser-inner">' +
      '<div class="teaser-label"><span class="teaser-dot"></span>FREE PREVIEW · ONE OF 12 MONTHS</div>' +
      '<h3>Your highest-energy month of 2027: <em>' + esc(m.month) + '</em></h3>' +
      '<div class="teaser-grid">' +
        '<div class="teaser-month-tile">' +
          '<span class="tm-range">' + esc(m.range) + '</span>' +
          '<span class="tm-han">' + m.pillarHan + '</span>' +
          '<span class="tm-roman">' + esc(m.pillarRoman) + ' Month</span>' +
        '</div>' +
        '<div class="teaser-body">' +
          '<p class="tm-phrase">' + esc(m.phrase) + '</p>' +
          '<p class="tm-bond">' + esc(m.bondNote) + '</p>' +
          '<div class="tm-scores">' +
            scoreRow('Wealth', m.wealth) + scoreRow('Career', m.career) + scoreRow('Love', m.love) +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="teaser-foot">' +
        '<p>The full report reads <strong>all 12 months</strong> — ranked power &amp; rest months, your lucky-element strategy and Ten Gods guidance.</p>' +
        '<button type="button" class="btn btn-gold buy-btn" data-plan="single">Unlock all 12 months — $19.90</button>' +
      '</div>' +
      '</div>';
  }

  /* ---------------------------------------------------------------- */
  /* Compatibility teaser                                              */
  /* ---------------------------------------------------------------- */
  function onSubmitCompat(e) {
    e.preventDefault();
    var errEl = $('#compat-error');
    errEl.hidden = true;
    if (!state.chart) return;

    var date = $('#compat-date').value;
    var hourVal = $('#compat-hour').value;
    var name = $('#compat-name').value.trim();
    if (!date) { showFormError(errEl, 'Please choose their birth date.'); return; }

    var chartB;
    try {
      chartB = E.computeChart({ name: name, birthDate: date, hourBranch: hourVal === 'unknown' ? null : Number(hourVal), gender: 'prefer-not' });
    } catch (err) {
      showFormError(errEl, err && err.message ? err.message : 'Please check their birth date.');
      return;
    }
    state.compatChart = chartB;
    var comp = E.computeCompatibility(state.chart, chartB);
    renderCompat(comp, chartB);
  }

  function partRow(label, part) {
    return '<div class="compat-part">' +
      '<div class="cp-head"><span>' + label + '</span><span class="cp-val">' + part.score + '/' + part.max + '</span></div>' +
      '<div class="cp-bar"><i style="width:' + Math.round(part.score / part.max * 100) + '%"></i></div>' +
      '<p>' + esc(part.note) + '</p>' +
      '</div>';
  }

  function renderCompat(comp, chartB) {
    var box = $('#compat-result');
    box.hidden = false;
    box.innerHTML = '<div class="compat-top">' +
      '<div class="compat-ring" style="--p:' + comp.score + '"><span>' + comp.score + '</span><small>/100</small></div>' +
      '<div class="compat-top-copy">' +
        '<span class="compat-band">' + esc(comp.band) + '</span>' +
        '<h4>' + esc(comp.summary) + '</h4>' +
        '<p class="compat-who">' + esc(state.chart.name || 'You') + ' × ' + esc(chartB.name || 'Partner') +
          ' · ' + esc(state.chart.dayMaster.displayName.split(' — ')[0]) + ' + ' + esc(chartB.dayMaster.displayName.split(' — ')[0]) + '</p>' +
      '</div>' +
    '</div>' +
    '<div class="compat-parts">' +
      partRow('Day Master relation', comp.parts.dm) +
      partRow('Day branch harmony', comp.parts.branch) +
      partRow('Element exchange', comp.parts.elements) +
    '</div>' +
    '<div class="compat-locked">' +
      '<div><strong>Want the full Compatibility reading?</strong>' +
      '<p>3 pairings, 2027 relationship timing and a two-chart playbook — part of the $39 Bundle.</p></div>' +
      '<button type="button" class="btn btn-gold buy-btn" data-plan="bundle">Unlock Bundle — $39.00</button>' +
    '</div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---------------------------------------------------------------- */
  /* Checkout / notify modal                                           */
  /* ---------------------------------------------------------------- */
  function handleBuy(planKey) {
    var plan = PLAN_INFO[planKey];
    if (!plan) return;
    var url = plan.url();
    if (url) {
      window.open(url, '_blank', 'noopener');
      return;
    }
    openModal(plan);
  }

  function openModal(plan) {
    var root = $('#modal-root');
    var card = $('#modal-card');
    var leads = loadLeads();
    var savedEmail = leads.length ? (leads[leads.length - 1].email || '') : '';
    var chart = state.chart;
    var personal = chart
      ? '<p class="modal-personal">Reading for <strong>' + esc(chart.name || 'your chart') + '</strong> · ' + esc(chart.dayMaster.displayName) + '</p>'
      : '';

    card.innerHTML =
      '<button class="modal-close" type="button" data-modal-close aria-label="Close dialog">×</button>' +
      '<p class="modal-eyebrow">K-SAJU 2027 · EARLY ACCESS</p>' +
      '<h3 id="modal-title">' + esc(plan.name) + '</h3>' +
      '<p class="modal-price">' + esc(plan.price) + ' <small>one-time</small></p>' +
      personal +
      '<p class="modal-lead">Secure checkout is being connected. Leave your email and we’ll send your private checkout link the moment it opens — plus a launch-day discount.</p>' +
      '<ul class="modal-list">' +
        plan.features.slice(0, 4).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') +
        (plan.features.length > 4 ? '<li class="modal-more">+ ' + (plan.features.length - 4) + ' more inside the report</li>' : '') +
      '</ul>' +
      '<form id="modal-form" class="modal-form" novalidate>' +
        '<label for="modal-email">Email address</label>' +
        '<input id="modal-email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="' + esc(savedEmail) + '" required>' +
        '<p id="modal-error" class="form-error" role="alert" hidden></p>' +
        '<button type="submit" class="btn btn-gold btn-block">Notify me when checkout opens</button>' +
      '</form>' +
      '<p class="modal-fine">No spam — one email when checkout goes live. Your birth details never leave this browser.</p>';

    root.hidden = false;
    document.body.classList.add('modal-open');

    var form = $('#modal-form');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var errEl = $('#modal-error');
      errEl.hidden = true;
      var email = $('#modal-email').value.trim();
      if (!isEmail(email)) {
        errEl.textContent = 'Please enter a valid email address.';
        errEl.hidden = false;
        return;
      }
      var payload = {
        email: email,
        plan: plan.key,
        planName: plan.name,
        price: plan.price,
        createdAt: new Date().toISOString(),
        source: 'k-saju-2027'
      };
      saveLead(payload);

      var finish = function (remoteOk) {
        showModalSuccess(card, email, plan, remoteOk);
      };

      if (typeof LEAD_ENDPOINT !== 'undefined' && LEAD_ENDPOINT) {
        fetch(LEAD_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (res) {
          if (!res.ok) throw new Error('bad status');
          finish(true);
        }).catch(function () { finish(false); });
      } else {
        finish(false);
      }
    });

    window.setTimeout(function () {
      var input = $('#modal-email');
      if (input) input.focus();
    }, 80);
  }

  function showModalSuccess(card, email, plan, remoteOk) {
    card.innerHTML =
      '<button class="modal-close" type="button" data-modal-close aria-label="Close dialog">×</button>' +
      '<div class="modal-success">' +
        '<div class="success-seal" aria-hidden="true">✓</div>' +
        '<p class="modal-eyebrow">YOU’RE ON THE LIST</p>' +
        '<h3 id="modal-title">Checkout link coming soon</h3>' +
        '<p class="modal-lead">We’ll email <strong>' + esc(email) + '</strong> your private ' + esc(plan.short) + ' checkout link the moment it opens — with your launch-day discount.</p>' +
        '<p class="modal-fine">' + (remoteOk
          ? 'Your request has been received.'
          : 'Your request is saved on this device — email delivery is still being connected.') + '</p>' +
        '<button type="button" class="btn btn-gold btn-block" data-modal-close>Close</button>' +
      '</div>';
    var first = card.querySelector('[data-modal-close]');
    if (first) first.focus();
  }

  function closeModal() {
    $('#modal-root').hidden = true;
    document.body.classList.remove('modal-open');
    $('#modal-card').innerHTML = '';
  }

  /* ---------------------------------------------------------------- */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
