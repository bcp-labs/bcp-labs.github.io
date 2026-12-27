(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Career figures, all drawn from the real numbers ---------- */

  // 100 marks, the first 80 solid
  $('ticks').innerHTML = Array.from({ length: 100 }, (_, i) =>
    `<path class="unit ${i < 80 ? 'k' : 'f'}" style="stroke-width:3;--i:${i}" d="M${4 + i * 5.97} ${i % 10 ? 40 : 22}V92"/>`).join('');

  // 70 clinics, the first 30 solid
  $('clinics').innerHTML = Array.from({ length: 70 }, (_, i) => {
    const x = 6 + (i % 14) * 42.6, y = 8 + Math.floor(i / 14) * 37;
    return `<path class="unit ${i < 30 ? 'k' : 'f'}" style="stroke-width:2.6;--i:${i}" d="M${x} ${y + 24}v-12h8v-8h16v8h8v12zM${x + 13} ${y + 24}v-8h6v8"/>`;
  }).join('');

  // 52 heartbeats: one long line, or two rows on a phone
  const rows = innerWidth < 700 ? 2 : 1, per = 52 / rows;
  const beatRow = r => {
    let d = `M4 ${72 + r * 92}`;
    for (let i = 0; i < per; i++) {
      const h = [30, 44, 36, 56, 40, 50, 34][(i * 3 + r * 2) % 7];
      d += `h6l4 6 5-${h} 5 ${h + 8} 3-14`;
    }
    return `<path class="k" pathLength="1" style="stroke-width:3.4" d="${d}"/><path class="spark" pathLength="1000" style="stroke-width:4.4;--loop:${rows === 1 ? 12 : 7}s;--wait:${1.8 + r * 3.5}s" d="${d}"/>`;
  };
  $('beats').setAttribute('viewBox', `0 0 ${8 + per * 23} ${rows === 1 ? 90 : 182}`);
  $('beats').innerHTML = Array.from({ length: rows }, (_, r) => beatRow(r)).join('');


  document.querySelectorAll('.rack li').forEach(li => li.style.setProperty('--i', [...li.parentNode.children].indexOf(li)));

  /* ---------- Motion ---------- */

  // Everything is finished and visible by default. Motion only adds a starting state to
  // things still below the screen, and removes it again as they scroll into view.
  const root = document.documentElement;
  const canMove = !calm.matches && 'IntersectionObserver' in window;

  // Numbers count up once
  const count = el => {
    const node = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.data));
    if (!node || /th/.test(node.data)) return;
    const end = node.data, t0 = performance.now();
    el.style.minHeight = el.offsetHeight + 'px';
    const step = now => {
      const p = Math.min(1, (now - t0) / 1300), e = 1 - (1 - p) ** 3;
      node.data = p < 1 ? end.replace(/\d[\d,]*/g, n => Math.round(+n.replace(',', '') * e).toLocaleString('en-US')) : end;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // The footer line moves like a heart monitor: steady from left to right, so it
  // glides along the flat parts and snaps through each beat.
  const foot = $('endline'), footAnims = [];
  const sweep = (path, frame, from, to) => {
    const len = path.getTotalLength(), pts = [];
    let t = 0, prev = path.getPointAtLength(0);
    for (let l = 0; l <= len; l += 6) {
      const p = path.getPointAtLength(l);
      t += Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y) * .22;
      prev = p;
      pts.push([t, l / len]);
    }
    return pts.map(([k, f]) => ({ offset: from + (to - from) * k / t, strokeDashoffset: frame(f) }));
  };
  const build = () => {
    const line = $('footLine'), DRAW = 6500;
    footAnims.push(line.animate(sweep(line, f => 1 - f, 0, 1), { duration: DRAW }));
    foot.querySelectorAll('.beam').forEach(b => {
      const len = +b.style.getPropertyValue('--len');
      const keys = sweep(line, f => len - f * (1000 + len), 0, .84);
      keys.push({ offset: 1, strokeDashoffset: len - 1000 - len });
      footAnims.push(b.animate(keys, { duration: 19000, delay: DRAW + 1200, iterations: Infinity }));
    });
    playFoot();
  };
  const playFoot = () => footAnims.forEach(a => {
    const stop = root.classList.contains('still') || foot.classList.contains('hold');
    if (stop) a.pause(); else if (a.playState === 'paused') a.play();
  });

  if (canMove) {
    const below = el => el.getBoundingClientRect().top > innerHeight;
    const once = (els, start, play, amount) => {
      const io = new IntersectionObserver(list => list.forEach(e => {
        if (e.isIntersecting) { play(e.target); io.unobserve(e.target); }
      }), { threshold: amount });
      els.filter(below).forEach(el => { start(el); io.observe(el); });
    };
    once([...document.querySelectorAll('.draw')], el => el.classList.add('wait'), el => { el.classList.remove('wait'); if (el === foot) build(); }, .3);
    once([...document.querySelectorAll('.big')], () => {}, count, .8);
    once([...document.querySelectorAll('.head, .row .txt, .pair .txt, .tool .txt, .convert, .before, .skills h3, .resume article')],
      el => el.classList.add('rise'), el => { el.classList.add('risen'); el.classList.remove('rise'); }, .12);
    document.querySelectorAll('.proof dd').forEach(count);
  }

  // The pulse that travels along the line. It rests when it's off screen or paused.
  const loops = [$('scene'), $('beats'), $('endline')];
  const pauses = [...document.querySelectorAll('.pause')];
  let paused = false;
  if (canMove) {
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) e.target.classList.add('run');
      e.target.classList.toggle('hold', !e.isIntersecting);
      if (e.target === foot) playFoot();
    }), { threshold: .1 });
    loops.forEach(el => io.observe(el));

    // Each building lights up as the pulse goes by
    const line = $('heroLine'), len = line.getTotalLength(), fills = [...document.querySelectorAll('.fill path')];
    const reach = x => { let l = 0; while (l < len && line.getPointAtLength(l).x < x) l += 8; return l / len; };
    fills.forEach((f, i) => {
      const x = [340, 775, 1008, 1222][i];
      f.classList.add('glow');
      f.style.setProperty('--at', (2.4 + reach(x) * 9).toFixed(2) + 's');
    });
    $('scene').style.setProperty('--wait', '2.4s');
  }
  const sync = () => {
    root.classList.toggle('still', paused || calm.matches);
    playFoot();
    pauses.forEach(b => { b.hidden = calm.matches; b.textContent = paused ? 'Resume motion' : 'Pause motion'; });
  };
  pauses.forEach(b => b.addEventListener('click', () => { paused = !paused; sync(); }));
  calm.addEventListener('change', sync);
  sync();

  // The header shows the name once the one in the hero has scrolled away
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => document.querySelector('.bar').classList.toggle('top', e.isIntersecting)).observe($('name'));
  }

  /* ---------- Case study: choose first, then see what I did ---------- */

  const steps = [
    {
      lead: 'Your first call. The practice manager says:',
      quote: '\u201cWe have patients booked, and we still can\'t prescribe.\u201d',
      q: 'The original plan no longer fits. What happens to the timeline?',
      best: 0,
      o: [
        ['Restart the 60-day clock and agree on a new order of work', 'Everyone now has the same dates and the same first priority.'],
        ['Keep the original dates and compress what\'s left', 'The plan still starts with things they don\'t need yet.'],
        ['Promise everything will be done by Friday', 'Some steps depend on outside parties, so the promise breaks.']
      ]
    },
    {
      q: 'How do you find out what comes first?',
      best: 1,
      o: [
        ['Start the standard kickoff agenda from the top', 'It covers everything except the one thing they called about.'],
        ['Ask what matters most to them right now', 'They name it in one sentence: prescribing controlled substances.'],
        ['Offer a discount to stay', 'The price was never the problem. They still can\'t prescribe.']
      ]
    },
    {
      q: 'Before anyone can prescribe, each prescriber has to pass identity verification on a separate platform. What do you do?',
      best: 1,
      o: [
        ['Send the instructions and check back next week', 'If a prescriber gets stuck, nobody is there to help.'],
        ['Stay on the call and go through it with them', 'Questions get answered on the spot.'],
        ['Point them to the other platform\'s support', 'They\'re right back to waiting.']
      ]
    },
    {
      q: 'What do you set up first?',
      best: 2,
      o: [
        ['Every module in the standard order', 'It\'s thorough, and prescribing sits in the middle of the list.'],
        ['Billing and lab connections', 'Both matter later. Lab connections take weeks, and prescribing is still blocked.'],
        ['E-prescribing, then EPCS', 'EPCS builds on e-prescribing, and it\'s what they need to see patients.']
      ]
    }
  ];

  // A small line drawing for each choice
  const art = [
    [
      'M40 24a16 16 0 1 1-5-11.5M36 5v8h-8M24 15v10l7 4',
      'M6 24h12M12 18l6 6-6 6M42 24H30M36 18l-6 6 6 6M24 8v32',
      'M8 11h32v29H8zM8 19h32M16 7v8M32 7v8M21 35V25h7M21 30h6'
    ],
    [
      'M14 10h-3v30h26V10h-3M18 6h12v8H18zM17 22h14M17 29h14M17 35h8',
      'M6 7h27v19H19l-7 7v-7H6zM39 17h3v18h-4v6l-6-6H22M16 13q0-3 3.5-3t3.5 3q0 2-3.5 3.5M19.5 20.5v.5',
      'M24 6h17v17L23 41 6 24zM33 14v.5M17 24l7 7'
    ],
    [
      'M6 12h36v25H6zM6 13l18 14 18-14',
      'M8 28v-4a16 16 0 0 1 32 0v4M8 27h6v11h-3q-3 0-3-3zM40 27h-6v11h3q3 0 3-3zM37 38q0 4-6 4h-5',
      'M24 6v36M10 10h24l6 5-6 5H10zM38 25H16l-5 4.5 5 4.5h22z'
    ],
    [
      'M8 8h13v13H8zM27 8h13v13H27zM8 27h13v13H8zM27 27h13v13H27z',
      'M19 7h10M21 7v12L10 38q-1 3 2 3h24q3 0 2-3L27 19V7M15 30h18',
      'M12 7h24v8H12zM15 15v23q0 3 3 3h12q3 0 3-3V15M20 28h8M24 24v8'
    ]
  ];

  const did = [...$('did').children].map(li => ({ h: li.querySelector('h3').textContent, p: li.querySelector('p').textContent }));
  const beats = [...document.querySelectorAll('.beat')];
  const monitor = document.querySelector('.monitor');
  const ghosts = [...document.querySelectorAll('.ghost')];
  const marks = [...document.querySelectorAll('.marks span')];
  const light = (i, on) => { beats[i].classList.toggle('on', on); marks[i].classList.toggle('on', on); };
  let at = 0;

  // Move focus to a heading and bring it back into view if it has scrolled under the header
  const goTo = el => {
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    if (el.getBoundingClientRect().top < 180) el.scrollIntoView();
  };
  const button = (cls, text, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = text;
    b.addEventListener('click', fn);
    return b;
  };
  const ghostButton = (text, fn) => {
    const b = button('ghosty', text, fn);
    b.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 40 24" aria-hidden="true"><path d="M1 13h9l3-3 3 3 3-11 5 20 4-9h11"/></svg>');
    return b;
  };
  const para = (strong, text) => {
    const p = document.createElement('p'), s = document.createElement('strong');
    s.textContent = strong + ' ';
    p.append(s, text);
    return p;
  };

  function finish(moveFocus) {
    beats.forEach((b, i) => light(i, true));
    [...marks, ...ghosts].forEach(el => el.classList.remove('now'));
    monitor.classList.add('live', 'run');
    $('status').textContent = 'Live';
    $('play').hidden = true;
    $('did').hidden = false;
    $('result').hidden = false;
    if (moveFocus) goTo($('did').querySelector('h3'));
    if (!$('again')) {
      const b = ghostButton('Go through the decisions again', () => { start(); goTo($('q')); });
      b.id = 'again';
      $('result').after(b);
    }
    $('again').hidden = false;
  }

  function show() {
    const s = steps[at];
    $('count').innerHTML = `Decision ${at + 1} of ${steps.length} <span aria-hidden="true">${steps.map((_, i) => `<i class="${i < at ? 'past' : i === at ? 'now' : ''}"></i>`).join('')}</span>`;
    marks.forEach((m, i) => m.classList.toggle('now', i === at));
    ghosts.forEach((g, i) => g.classList.toggle('now', i === at));
    // Words arrive one at a time. The client's words get their own color.
    let n = 0;
    const words = (text, cls) => {
      const line = document.createElement('span');
      line.className = cls;
      text.split(' ').forEach((w, i) => {
        const el = document.createElement('span');
        el.className = 'word';
        el.style.setProperty('--n', n++);
        el.textContent = w;
        line.append(i ? ' ' : '', el);
      });
      return line;
    };
    $('q').replaceChildren();
    if (s.quote) {
      const lead = words(s.lead, 'lead-in');
      lead.insertAdjacentHTML('afterbegin', '<i class="voice" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i>');
      $('q').append(lead, ' ', words(s.quote, 'quote'), ' ');
    }
    $('q').append(words(s.q, 'ask'));
    $('answer').replaceChildren();
    $('next').replaceChildren(ghostButton('Show me what you did', () => finish(true)));
    $('opts').replaceChildren(...s.o.map(([label], i) => {
      const b = button('', '', () => choose(i));
      b.style.setProperty('--i', i);
      b.innerHTML = `<svg class="ink" viewBox="0 0 48 48" aria-hidden="true"><path pathLength="1" d="${art[at][i]}"/></svg><span></span>`;
      b.querySelector('span').textContent = label;
      return b;
    }));
  }

  function choose(i) {
    const s = steps[at];
    [...$('opts').children].forEach((b, k) => {
      b.disabled = true;
      if (k === i) b.classList.add('pick');
      if (k === s.best) {
        b.classList.add('mine');
        const n = document.createElement('small');
        n.textContent = i === s.best ? 'Same call I made' : 'What I did';
        b.append(n);
      }
    });
    const box = [];
    if (i !== s.best) box.push(para('Your pick:', s.o[i][1]));
    box.push(para(did[at].h, did[at].p));
    $('answer').replaceChildren(...box);
    light(at, true);
    [...marks, ...ghosts].forEach(el => el.classList.remove('now'));
    $('status').textContent = ['New plan agreed', 'Priority is clear', 'Identity verified', 'Live'][at];
    if (at === 3) monitor.classList.add('live', 'run');

    const last = at === steps.length - 1;
    const b = button('btn', last ? 'See the outcome' : 'Next decision', () => {
      if (last) return finish(true);
      at++; show(); goTo($('q'));
    });
    $('next').replaceChildren(b);
    b.focus({ preventScroll: true });
  }

  function start() {
    at = 0;
    beats.forEach((b, i) => light(i, false));
    monitor.classList.remove('live', 'run');
    $('status').textContent = 'Stalled';
    $('did').hidden = true;
    $('result').hidden = true;
    if ($('again')) $('again').hidden = true;
    $('play').hidden = false;
    show();
  }
  start();
  if (canMove) {
    $('play').classList.add('hush');
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { $('play').classList.remove('hush'); io.disconnect(); }
    }, { threshold: .35 });
    io.observe($('play'));
  }

  /* ---------- Healthcare Watch: sample Discord messages (all made up) ---------- */

  const alerts = [
    { hello: 'Did you know?', title: 'Example electronic prescribing rule', kind: 'Final rule', when: 'Effective date not listed in the record. Check the source.',
      say: 'There is a new e-prescribing rule worth a look for your office.', what: 'A made-up rule used to show the format.', who: 'Prescribers in the made-up program', src: 'Read the official rule' },
    { title: 'Example coverage reminder', kind: 'Reminder', when: 'Takes effect January 1 of a made-up year',
      say: 'You may want to check your chart notes before billing this service.', what: 'A made-up reminder used to show the format.', who: 'Clinicians billing the made-up service', src: 'Read the CMS article' },
    { title: 'A made-up same-day visit may be paid less', kind: 'Claim processing', when: 'Takes effect January 1 of a made-up year',
      say: 'Once this takes effect, you may see a lower payment on one of the two services.', what: 'Once this starts, one of two same-day services pays less.', who: 'Clinicians billing the made-up services', src: 'Official title and link' }
  ];
  const tabs = [...document.querySelectorAll('[data-a]')];
  const alertCard = i => {
    const a = alerts[i];
    $('msg').innerHTML = `<p class="from-bot">Healthcare Watch<i>APP</i><span>Today</span></p>${a.hello ? `<p class="hello">${a.hello}</p>` : ''}
      <div class="embed"><p class="dlink">${a.title}</p><p><b>${a.kind}<br>${a.when}</b></p>
      <p><b>\u{1F4AC} Say to a ${i ? 'clinician' : 'doctor'} (AI draft)</b><q>${a.say}</q></p>
      <p><b>\u{1F4DD} What changed (AI draft)</b><br>${a.what}</p>
      <p><b>\u{1F465} Who it affects (AI draft)</b><br>${a.who}</p>
      <p><b>\u{1F517} Source</b><br><span class="dlink">${a.src}</span></p>
      <small>Sample message, not a real record</small></div>`;
    tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  };
  tabs.forEach((b, i) => b.addEventListener('click', () => alertCard(i)));
  alertCard(0);

  /* ---------- Form to JSON ---------- */

  const fields = [
    { type: 'textfield', key: 'fullName', label: 'Full name', input: true },
    { type: 'datetime', key: 'dateOfBirth', label: 'Date of birth', enableTime: false, input: true },
    {
      type: 'radio', key: 'preferredContactMethod', label: 'Preferred contact method', input: true,
      values: [{ label: 'Phone', value: 'phone' }, { label: 'Email', value: 'email' }, { label: 'Text', value: 'text' }]
    },
    { type: 'signature', key: 'signature', label: 'Signature', input: true }
  ];
  const picks = [...document.querySelectorAll('[data-f]')];
  const json = i => {
    const text = JSON.stringify(fields[i], null, 2).replace(/\{\n\s+"label": ("[^"]+"),\n\s+"value": ("[^"]+")\n\s+\}/g, '{ "label": $1,\n      "value": $2 }');
    $('json').innerHTML = text.replace(/("[^"]+")(?=:)/g, '<b>$1</b>');
    picks.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  };
  let tour;
  picks.forEach((b, i) => b.addEventListener('click', () => { clearInterval(tour); json(i); }));
  json(0);
  if (canMove) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      let i = 0;
      tour = setInterval(() => {
        if (root.classList.contains('still')) return;
        json(++i % 4);
        if (i === 4) clearInterval(tour);
      }, 1700);
    }, { threshold: .6 });
    io.observe(document.querySelector('.convert'));
  }
})();
