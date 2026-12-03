/* upgrade.js — index.html 의 기존 스크립트 뒤에 실행되는 추가 기능 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* 0. 건너뛰기 링크 */
  document.body.insertAdjacentHTML('afterbegin', '<a class="skip" href="#models">본문으로 건너뛰기</a>');

  /* 1. 스크롤 진행 바 */
  const bar = document.createElement('div');
  bar.className = 'prog';
  document.body.append(bar);
  const progress = () => {
    const h = document.documentElement;
    bar.style.transform = 'scaleX(' + scrollY / (h.scrollHeight - innerHeight || 1) + ')';
  };
  addEventListener('scroll', progress, { passive: true });
  progress();

  /* 2. 현재 섹션 메뉴 강조 + 햄버거 접근성 */
  const links = $$('.menu a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('#top,#models,#etron,#technology,#drive').forEach(s => spy.observe(s));
  const burger = $('#burger');
  burger.setAttribute('aria-expanded', 'false');
  burger.addEventListener('click', () => burger.setAttribute('aria-expanded', burger.classList.contains('open')));

  /* 3. 숫자 카운트업 (2.5s, 925hp 처럼 숫자로 시작하는 값만) */
  function count(el) {
    const node = [...el.childNodes].find(n => n.nodeType === 3 && /^[\d.]+/.test(n.textContent.trim()));
    if (!node || reduce || el.dataset.done) return;
    el.dataset.done = 1;
    const m = node.textContent.trim().match(/^([\d.]+)(.*)$/);
    const end = parseFloat(m[1]), dec = (m[1].split('.')[1] || '').length, t0 = performance.now();
    (function step(t) {
      const p = Math.min((t - t0) / 1400, 1);
      node.textContent = (end * (1 - Math.pow(1 - p, 3))).toFixed(dec) + m[2];
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { count(e.target); cio.unobserve(e.target); }
  }), { threshold: .6 });
  $$('.stats b').forEach(b => cio.observe(b));
  if (matchMedia('(hover:none)').matches) $$('.spec b').forEach(b => cio.observe(b));

  /* 4. 모델 상세 모달 */
  const extra = [
    [['구동', 'quattro 전동 AWD'], ['파워트레인', '듀얼 모터 전기'], ['변속기', '후륜 2단 자동'], ['최고속도', '250 km/h (제한)']],
    [['구동', 'quattro AWD'], ['파워트레인', '4.0 TFSI V8 마일드 하이브리드'], ['변속기', '8단 tiptronic'], ['최고속도', '250 km/h (제한)']],
    [['구동', 'quattro AWD'], ['파워트레인', '3.0 TFSI V6 마일드 하이브리드'], ['변속기', '8단 tiptronic'], ['최고속도', '250 km/h (제한)']]
  ];
  const dlg = document.createElement('dialog');
  dlg.className = 'dlg';
  dlg.setAttribute('aria-labelledby', 'dT');
  dlg.innerHTML = '<button class="x" aria-label="닫기">×</button><div class="dg"><div class="dp"><img alt=""></div>' +
    '<div class="di"><div class="eyebrow"></div><h3 id="dT"></h3><p></p><div class="ds"></div><dl></dl>' +
    '<button class="btn go" type="button">Request a Test Drive</button></div></div>';
  document.body.append(dlg);
  const $d = s => $(s, dlg);

  function openModal(card, i) {
    const img = $('img', card), name = $('h3', card).textContent;
    $d('img').src = img.src.replace('w=1400', 'w=1000');
    $d('img').alt = img.alt;
    $d('.eyebrow').textContent = $('.tag', card).textContent;
    $d('#dT').textContent = name;
    $d('.di>p').textContent = $('.meta p', card).textContent;
    $d('.ds').innerHTML = $('.spec', card).innerHTML;
    $d('dl').innerHTML = extra[i].map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('');
    dlg.dataset.model = name;
    dlg.showModal();
    document.body.classList.add('lock');
  }
  $d('.x').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => document.body.classList.remove('lock'));
  $d('.go').onclick = () => {
    dlg.close();
    const sel = $('#form select');
    sel.value = dlg.dataset.model;
    $('#drive').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };

  $$('.card').forEach((card, i) => {
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', $('h3', card).textContent + ' 상세 보기');
    $('.meta', card).insertAdjacentHTML('beforeend', '<span class="more">자세히 보기 +</span>');
    card.addEventListener('click', () => openModal(card, i));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(card, i); }
    });
    const nums = $$('.spec b', card), run = () => nums.forEach(count);
    card.addEventListener('mouseenter', run, { once: true });
    card.addEventListener('focusin', run, { once: true });
  });
  $('#models .lead').textContent += ' 클릭하면 상세 정보를 볼 수 있어요.';

  /* 5. 시승 신청 폼: 날짜 추가 + 검증 + 토스트 */
  const form = $('#form');
  form.noValidate = true;
  const [sel, nm, em] = $$('.field', form);
  const dt = document.createElement('input');
  dt.className = 'field';
  dt.type = 'date';
  dt.setAttribute('aria-label', '희망 시승일');
  dt.min = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  em.after(dt);

  const rules = [
    [sel, v => v, '시승할 모델을 선택해 주세요.'],
    [nm, v => v.trim().length >= 2, '이름을 2자 이상 입력해 주세요.'],
    [em, v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), '이메일 형식을 확인해 주세요. 예: name@example.com'],
    [dt, v => v && v >= dt.min, '오늘 이후의 희망 시승일을 선택해 주세요.']
  ].map(([el, ok, text]) => {
    const msg = document.createElement('div');
    msg.className = 'msg';
    el.after(msg);
    const check = () => {
      const good = !!ok(el.value);
      el.classList.toggle('err', !good);
      el.setAttribute('aria-invalid', !good);
      msg.textContent = good ? '' : text;
      return good;
    };
    el.addEventListener('input', () => el.classList.contains('err') && check());
    el.addEventListener('change', () => el.classList.contains('err') && check());
    return { el, check };
  });

  function toast(text) {
    let t = $('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.append(t);
    }
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), 4200);
  }

  // 기존 submit 핸들러보다 먼저 실행(capture)해서 대체한다.
  form.addEventListener('submit', e => {
    e.preventDefault();
    e.stopImmediatePropagation();
    const results = rules.map(r => r.check());
    const firstBad = results.indexOf(false);
    if (firstBad > -1) { rules[firstBad].el.focus(); return; }
    // 실제 접수가 필요하면 여기에 연결: fetch('https://formspree.io/f/<ID>', { method: 'POST', body: new FormData(form) })
    toast('시승 요청이 접수되었습니다. (데모 폼이라 실제로 전송되지는 않아요)');
    form.reset();
    rules.forEach(r => { r.el.classList.remove('err'); r.el.removeAttribute('aria-invalid'); });
    $$('.msg', form).forEach(m => m.textContent = '');
  }, true);
})();
