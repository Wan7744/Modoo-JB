(() => {
  'use strict';

  /* ---------- 기본 정보 ---------- */

  // col/row: 실제 위치를 본뜬 4x4 타일 지도에서의 자리
  const TILES = [
    { id: 'gunsan', name: '군산', col: 1, row: 1, open: true },
    { id: 'iksan', name: '익산', col: 2, row: 1, open: true },
    { id: 'wanju', name: '완주', col: 3, row: 1 },
    { id: 'muju', name: '무주', col: 4, row: 1 },
    { id: 'gimje', name: '김제', col: 1, row: 2 },
    { id: 'jeonju', name: '전주', col: 2, row: 2, open: true },
    { id: 'jinan', name: '진안', col: 3, row: 2 },
    { id: 'jangsu', name: '장수', col: 4, row: 2 },
    { id: 'buan', name: '부안', col: 1, row: 3 },
    { id: 'jeongeup', name: '정읍', col: 2, row: 3 },
    { id: 'imsil', name: '임실', col: 3, row: 3 },
    { id: 'namwon', name: '남원', col: 4, row: 3 },
    { id: 'gochang', name: '고창', col: 1, row: 4 },
    { id: 'sunchang', name: '순창', col: 3, row: 4 },
  ];
  const OPEN = TILES.filter(t => t.open);
  const byId = id => TILES.find(t => t.id === id);

  const MISSIONS = [
    { id: 'eat', name: '먹기', how: '가게의 QR 찍기' },
    { id: 'go', name: '가기', how: '관광지의 QR 찍기' },
    { id: 'leave', name: '남기기', how: '방명록 한 줄 쓰기' },
  ];
  const missionOf = id => MISSIONS.find(m => m.id === id);

  const MAX_TEXT = 60;

  // 지역 그림: 전주 기와지붕, 군산 등대, 익산 석탑
  const ART = {
    jeonju: '<path d="M4 38Q22 34 32 16h36q10 18 28 22l-3 8H7z"/><path d="M29 11h42v6H29zM16 50h68v5H16zM20 58h8v30h-8zM46 58h8v30h-8zM72 58h8v30h-8zM10 90h80v6H10z"/>',
    gunsan: '<path d="M43 8h14l3 8H40zM41 19h18v11H41zM37 33h26v5H37zM40 41h20l2 12H38zM37 57h26l2 12H35zM34 73h32l2 11H32z"/><path d="M4 90q11-8 23 0t23 0 23 0 23 0v7H4z"/>',
    iksan: '<path d="M47 3h6v9h-6zM32 14h36l5 7H27zM36 24h28v8H36zM25 34h50l6 7H19zM30 44h40v10H30zM16 56h68l7 8H9zM22 67h16v18H22zM62 67h16v18H62zM44 67h12v18H44zM8 88h84v8H8z"/>',
  };
  const art = id => `<svg class="art" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">${ART[id]}</svg>`;

  /* ---------- 저장 ---------- */

  const KEY = 'modu-jeonbuk-v1';

  const spotId = (region, name) => window.SPOTS[region].find(p => p.name === name)?.id;

  // 테스트용 시작 상태: 군산 완료, 전주는 먹기만 남음, 익산은 처음부터
  const initialState = () => ({
    stamps: {
      gunsan: { eat: true, go: true, leave: true },
      jeonju: { go: true, leave: true },
      iksan: {},
    },
    // 관광지별 도장 (관광지 id)
    spots: { gunsan: { [spotId('gunsan', '은파관광지')]: true }, jeonju: { [spotId('jeonju', '한옥마을')]: true } },
    notes: [
      { region: 'gunsan', spot: '은파관광지', text: '은파호수 물빛다리 야경이 정말 예뻤어요.', sample: true },
      { region: 'jeonju', spot: '한옥마을', text: '한옥마을 골목은 아침 일찍 걸어야 제맛!', sample: true },
    ],
  });

  let memory = null; // 브라우저 저장소를 쓸 수 없을 때만 사용

  // 이전 버전에서 저장한 값을 지금 형식에 맞춘다.
  // 관광지별 방명록이 생기기 전에 저장된 예시 글에 관광지를 채운다.
  // 직접 쓴 옛 글은 어느 관광지인지 알 수 없으므로 그대로 두고 모든 관광지에서 보여 준다.
  function upgrade(s) {
    const start = initialState();
    const samples = start.notes;
    if (!s.spots) s.spots = start.spots;
    for (const n of s.notes) {
      if (n.sample && !n.spot) n.spot = samples.find(x => x.region === n.region)?.spot;
    }
    return s;
  }

  function load() {
    if (memory) return memory;
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.stamps && Array.isArray(s.notes)) return upgrade(s);
    } catch { /* 저장소가 막혔거나 값이 깨졌으면 처음 상태로 */ }
    return initialState();
  }

  // 저장에 성공하면 true. 용량이 모자라면 아무것도 바꾸지 않고 false.
  function save(state) {
    if (!memory) {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
        return true;
      } catch (e) {
        if (e && /quota/i.test(e.name)) return false;
      }
    }
    memory = state;
    return true;
  }

  const has = (s, region, mission) => Boolean(s.stamps[region] && s.stamps[region][mission]);
  const visited = (s, region, id) => Boolean(s.spots[region] && s.spots[region][id]);
  const count = (s, region) => MISSIONS.filter(m => has(s, region, m.id)).length;
  const isDone = (s, region) => count(s, region) === MISSIONS.length;
  const doneCount = s => OPEN.filter(t => isDone(s, t.id)).length;
  const couponOpen = s => doneCount(s) === OPEN.length;

  /* ---------- 도우미 ---------- */

  const $ = sel => document.querySelector(sel);
  const app = $('#app');
  const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const distance = m => (m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`);
  const mapUrl = p => `https://map.kakao.com/link/map/${encodeURIComponent(p.name.replace(/,/g, ' '))},${p.lat},${p.lng}`;
  const day = t => { const d = new Date(t); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };

  function popup({ art: html = '', title, text, actions }) {
    const box = $('#popup');
    $('#popup-art').innerHTML = html;
    $('#popup-title').textContent = title;
    $('#popup-text').textContent = text;
    $('#popup-actions').replaceChildren(...actions.map(a => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = a.label;
      b.className = a.kind || '';
      b.onclick = () => { box.close(); if (a.run) a.run(); };
      return b;
    }));
    if (!box.open) box.showModal();
  }

  const stampArt = (region, mission) =>
    `<div class="slot on fresh" data-region="${region}"><span class="seal"><b>${missionOf(mission).name}</b><i>${byId(region).name}</i></span></div>`;

  /* ---------- 도장 ---------- */

  function celebrate(region, mission) {
    const s = load();
    const name = byId(region).name;
    if (!isDone(s, region)) {
      const left = MISSIONS.filter(m => !has(s, region, m.id)).map(m => m.name).join(', ');
      popup({
        art: stampArt(region, mission),
        title: `${missionOf(mission).name} 도장을 받았어요`,
        text: `${name} 완료까지 ${left} 남았어요.`,
        actions: [{ label: '확인', kind: 'main' }],
      });
    } else if (couponOpen(s)) {
      popup({
        art: stampArt(region, mission),
        title: '세 지역을 모두 정복했어요',
        text: '2만원 쿠폰이 열렸어요.',
        actions: [
          { label: '닫기' },
          { label: '쿠폰 보기', kind: 'main', run: () => goHome('#coupon') },
        ],
      });
    } else {
      popup({
        art: stampArt(region, mission),
        title: `${name} 정복 완료`,
        text: `쿠폰까지 ${OPEN.length - doneCount(s)}개 지역 남았어요.`,
        actions: [
          { label: '닫기' },
          { label: '지도 보기', kind: 'main', run: () => goHome() },
        ],
      });
    }
  }

  // 도장을 새로 찍으면 'new', 이미 있으면 'already', 저장하지 못하면 'full'.
  // 관광지 도장은 곳마다 따로 모으고, 한 곳만 찍어도 지역의 가기 도장이 함께 찍힌다.
  function award(region, mission, spot) {
    const s = load();
    if (has(s, region, mission) && (!spot || visited(s, region, spot.id))) return 'already';
    const result = has(s, region, mission) ? 'spot' : 'new';
    s.stamps[region] = { ...s.stamps[region], [mission]: true };
    if (spot) s.spots[region] = { ...s.spots[region], [spot.id]: true };
    return save(s) ? result : 'full';
  }

  function announce(result, region, mission, spot) {
    if (result === 'new') celebrate(region, mission);
    else if (result === 'spot') {
      const s = load();
      const all = window.SPOTS[region];
      popup({
        art: stampArt(region, mission),
        title: `${spot.name} 도장을 받았어요`,
        text: `${byId(region).name} 관광지 ${all.length}곳 중 ${all.filter(p => visited(s, region, p.id)).length}곳에 도장을 찍었어요.`,
        actions: [{ label: '확인', kind: 'main' }],
      });
    }
    else if (result === 'already') {
      popup({
        art: stampArt(region, mission),
        title: '이미 받은 도장이에요',
        text: `${spot ? spot.name : byId(region).name} ${missionOf(mission).name} 도장은 벌써 찍혀 있어요.`,
        actions: [{ label: '확인', kind: 'main' }],
      });
    } else {
      popup({ title: '도장을 저장하지 못했어요', text: '브라우저 저장 공간이 가득 찼어요. 공간을 비운 뒤 다시 스캔해 주세요.', actions: [{ label: '확인', kind: 'main' }] });
    }
  }

  // QR 주소: index.html#stamp-<지역>-eat, index.html#stamp-<지역>-go-<관광지 id>
  // 관광지 id가 없는 가기 주소는 지역 도장만 찍는다
  function openQr(region, mission, id) {
    const tile = byId(region);
    const spot = id && tile && tile.open ? window.SPOTS[region].find(p => p.id === id) : undefined;
    const valid = tile && (mission === 'go' || (mission === 'eat' && !id)) && (!id || spot || !tile.open);
    // 주소를 바꿔 두어 새로고침이나 초기화 뒤에 도장이 다시 찍히지 않게 한다
    history.replaceState(null, '', valid && tile.open ? `#${region}` : '#home');
    if (!valid) {
      render();
      popup({ title: '알 수 없는 QR이에요', text: '모두의 전북 QR 코드인지 확인해 주세요.', actions: [{ label: '확인', kind: 'main' }] });
      return;
    }
    if (!tile.open) {
      render();
      popup({ title: `${tile.name}, 아직 준비 중이에요`, text: '지금은 전주, 군산, 익산에서 도장을 받을 수 있어요.', actions: [{ label: '확인', kind: 'main' }] });
      return;
    }
    const result = award(region, mission, spot);
    render();
    announce(result, region, mission, spot);
  }

  /* ---------- 홈 ---------- */

  function tileHtml(s, t) {
    const pos = `style="grid-column:${t.col};grid-row:${t.row}"`;
    if (!t.open) return `<li ${pos}><div class="tile closed"><b>${t.name}</b><small>준비 중</small></div></li>`;
    const n = count(s, t.id);
    const done = n === MISSIONS.length;
    return `<li ${pos}><a class="tile ${done ? 'done' : 'open'}" data-region="${t.id}" href="#${t.id}">
      ${art(t.id)}<b>${t.name}</b><small>${done ? '정복 완료' : `도장 ${n}/3`}</small></a></li>`;
  }

  function couponHtml(s) {
    if (couponOpen(s)) {
      return `<div class="coupon won"><p>세 지역 정복 기념</p><strong>20,000원</strong><p>모두의 전북 쿠폰</p></div>`;
    }
    const rows = OPEN.map(t => {
      const left = MISSIONS.filter(m => !has(s, t.id, m.id));
      const say = !left.length ? '완료' : left.length === 3 ? '아직 시작 전' : `${left.map(m => m.name).join(', ')} 남음`;
      return `<li data-region="${t.id}"><a href="#${t.id}"><b>${t.name}</b><span class="dots" aria-hidden="true">${MISSIONS.map(m => `<i class="${has(s, t.id, m.id) ? 'on' : ''}"></i>`).join('')}</span><span>${say}</span></a></li>`;
    }).join('');
    return `<div class="coupon"><p>전주, 군산, 익산을 모두 완료하면</p><strong>2만원 쿠폰</strong><p>${doneCount(s)}/${OPEN.length} 지역 완료</p></div>
      <ul class="todo">${rows}</ul>`;
  }

  function renderHome() {
    const s = load();
    app.innerHTML = `
      <header class="top"><div class="wrap"><h1>모두의 전북</h1><p>먹고, 가고, 남기면 한 지역 정복!</p></div></header>
      <div class="wrap home">
        <section aria-labelledby="map-title"><h2 id="map-title">전북 14개 시군</h2>
          <ul class="map">${TILES.map(t => tileHtml(s, t)).join('')}</ul></section>
        <section id="coupon" aria-labelledby="coupon-title"><h2 id="coupon-title">${couponOpen(s) ? '받은 쿠폰' : '쿠폰까지'}</h2>${couponHtml(s)}</section>
      </div>
      <footer class="wrap"><p>도장과 방명록은 이 브라우저에만 저장돼요.</p><button type="button" id="reset">초기화</button></footer>`;
    $('#reset').onclick = askReset;
  }

  function askReset() {
    popup({
      title: '처음 상태로 되돌릴까요?',
      text: '그동안 받은 도장과 직접 쓴 방명록, 사진이 모두 지워져요.',
      actions: [
        { label: '취소' },
        {
          label: '초기화', kind: 'main', run: () => {
            memory = memory && initialState();
            try { localStorage.removeItem(KEY); } catch { /* 저장소를 못 쓰는 환경 */ }
            render();
          },
        },
      ],
    });
  }

  function goHome(target) {
    history.pushState(null, '', '#home');
    render();
    if (target) $(target).scrollIntoView();
  }

  /* ---------- 지역 ---------- */

  function slotsHtml(s, region) {
    return MISSIONS.map(m => {
      const on = has(s, region, m.id);
      return `<li><button type="button" class="slot ${on ? 'on' : ''}" data-region="${region}" data-to="sec-${m.id}">
        <span class="seal"><b>${m.name}</b>${on ? `<i>${byId(region).name}</i>` : ''}</span>
        <span class="how">${on ? '완료' : m.how}</span></button></li>`;
    }).join('');
  }

  function progressText(s, region) {
    const left = MISSIONS.filter(m => !has(s, region, m.id));
    if (!left.length) return '정복 완료! 도장 3개를 모두 모았어요.';
    if (left.length === 1) return `${left[0].name}만 하면 정복 완료예요.`;
    return `도장 ${3 - left.length}/3`;
  }

  const spotHtml = p => `<li id="spot-${p.id}"><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
    <dl><div><dt>주소</dt><dd>${esc(p.addr)}</dd></div>
    <div><dt>시간</dt><dd>${p.hours ? esc(p.hours) : '방문 전 전화로 확인'}</dd></div>
    <div><dt>시설</dt><dd>주차장 ${p.parking ? '있음' : '없음'}, 화장실 ${p.toilet ? '있음' : '없음'}</dd></div></dl>
    <p class="links"><a href="${mapUrl(p)}" target="_blank" rel="noopener">지도 보기</a><a href="tel:${esc(p.tel)}">전화 ${esc(p.tel)}</a></p>
    <div class="demo" data-demo="${p.id}"></div></li>`;

  const shopHtml = p => `<li><a href="${mapUrl(p)}" target="_blank" rel="noopener"><b>${esc(p.name)}</b><span class="far">${distance(p.m)}</span><small>${esc(p.type)} · ${esc(p.addr)}</small></a></li>`;

  const shopsHtml = p => `<div><h3>식사</h3><ul class="shops">${p.meals.map(shopHtml).join('')}</ul></div>
    <div><h3>카페와 간식</h3><ul class="shops">${p.snacks.map(shopHtml).join('')}</ul></div>`;

  function notesHtml(s, region, spot) {
    const list = s.notes.filter(n => n.region === region && (!n.spot || n.spot === spot));
    if (!list.length) return '<li class="none">아직 이 관광지에 남긴 글이 없어요. 첫 줄을 남겨 보세요.</li>';
    // 사진은 앱이 직접 만든 JPEG data URL만 보여 준다
    return list.map(n => `<li>${/^data:image\/jpeg;base64,/.test(n.photo || '') ? `<img src="${esc(n.photo)}" alt="방명록에 함께 올린 사진">` : ''}
      <p>${esc(n.text)}</p><small>${n.sample ? '예시 글' : day(n.at)}${n.spot ? '' : ' · 관광지 구분 전에 쓴 글'}</small></li>`).join('');
  }

  // 현장에 가지 않고 도장을 시험해 보는 가상 QR. 찍은 뒤에는 그 자리에 도장이 남는다.
  function demoQr(s, region, id) {
    const mission = id === 'eat' ? 'eat' : 'go';
    const on = id === 'eat' ? has(s, region, 'eat') : visited(s, region, id);
    if (on) {
      return `<div class="on"><span class="seal"><b>${missionOf(mission).name}</b><i>${byId(region).name}</i></span></div>
        <div><button type="button" class="main" disabled>도장 완료</button></div>`;
    }
    const qr = qrcode(0, 'M');
    qr.addData(`MODU-JEONBUK DEMO ${region} ${id}`);
    qr.make();
    return `${qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true, alt: '체험용 가상 QR 코드' })}
      <div><button type="button" class="main" data-scan="${id}">스캔하십니까?</button><small>체험용 가상 QR이에요</small></div>`;
  }

  const spotNow = region => window.SPOTS[region][$('#near').value];

  // 입력 중인 방명록은 건드리지 않고 도장과 글 목록만 새로 그린다
  function refreshRegion(region) {
    const s = load();
    $('#slots').innerHTML = slotsHtml(s, region);
    $('#progress').textContent = progressText(s, region);
    app.querySelectorAll('[data-demo]').forEach(d => { d.innerHTML = demoQr(s, region, d.dataset.demo); });
    const all = window.SPOTS[region];
    $('#visited').textContent = `${all.length}곳 중 ${all.filter(p => visited(s, region, p.id)).length}곳 완료`;
    $('#notes').innerHTML = notesHtml(s, region, spotNow(region).name);
  }

  function renderRegion(tile) {
    const spots = window.SPOTS[tile.id];
    app.innerHTML = `
      <header class="region" data-region="${tile.id}"><div class="wrap">
        <a class="back" href="#home">전북 지도</a>
        <h1>${tile.name}</h1><p id="progress"></p>${art(tile.id)}
        <ul id="slots" class="slots"></ul></div></header>
      <div class="wrap" data-region="${tile.id}">
        <section id="sec-go"><h2>가기: ${tile.name} 관광지 ${spots.length}곳</h2>
          <p class="lead">관광지마다 QR을 찍어 도장을 모아 보세요. 한 곳만 찍어도 가기 도장을 받아요. <b id="visited"></b></p>
          <ul class="spots">${spots.map(spotHtml).join('')}</ul></section>
        <div id="sec-eat" class="by-spot">
          <div class="pick"><label for="near">관광지 선택</label>
            <select id="near">${spots.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('')}</select></div>
          <section><h2>먹기: <span id="shops-spot"></span>에서 가까운 가게</h2>
            <p class="lead">가게에 있는 QR을 찍으면 먹기 도장을 받아요. 거리는 직선거리예요.</p>
            <div class="demo" data-demo="eat"></div>
            <div id="shops" class="cols"></div></section>
          <section id="sec-leave"><h2>남기기: <span id="notes-spot"></span> 방명록</h2>
          <form id="note-form" novalidate>
            <label for="note-text">한 줄 남기기 <em>필수</em></label>
            <input id="note-text" maxlength="${MAX_TEXT}" autocomplete="off" placeholder="이곳에서 좋았던 순간을 적어 주세요" aria-describedby="note-error">
            <span class="picked"><label class="file" for="note-photo">사진 고르기 (선택)</label><input id="note-photo" type="file" accept="image/*">
            <span id="preview" hidden><img alt="고른 사진 미리보기"><button type="button" id="photo-off">사진 빼기</button></span></span>
            <p id="note-error" role="alert"></p>
            <button class="main">방명록 남기기</button>
          </form>
          <ul id="notes" class="notes"></ul></section>
        </div>
      </div>`;

    const drawSpot = () => {
      const spot = spotNow(tile.id);
      $('#shops-spot').textContent = $('#notes-spot').textContent = spot.name;
      $('#shops').innerHTML = shopsHtml(spot);
      refreshRegion(tile.id);
    };
    $('#near').onchange = drawSpot;
    drawSpot();
    $('#slots').onclick = e => {
      const b = e.target.closest('button');
      if (b) document.getElementById(b.dataset.to).scrollIntoView();
    };
    setupForm(tile.id);
  }

  /* ---------- 방명록 ---------- */

  // 저장 공간이 작으므로 긴 변 900px JPEG로 줄인다
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.72);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function setupForm(region) {
    const form = $('#note-form');
    const text = $('#note-text');
    const file = $('#note-photo');
    const preview = $('#preview');
    const error = $('#note-error');
    const submit = form.querySelector('.main');
    let photo = '';
    let job = 0; // 사진을 연달아 고르면 마지막 것만 쓴다

    const setPhoto = data => {
      photo = data;
      preview.hidden = !data;
      if (data) preview.querySelector('img').src = data;
      else file.value = '';
    };
    file.onchange = async () => {
      if (!file.files[0]) return;
      const mine = ++job;
      error.textContent = '';
      submit.disabled = true;
      try {
        const data = await shrink(file.files[0]);
        if (mine === job) setPhoto(data);
      } catch {
        if (mine === job) {
          setPhoto('');
          error.textContent = '이 사진은 열 수 없어요. JPG나 PNG 사진을 골라 주세요.';
        }
      }
      if (mine === job) submit.disabled = false;
    };
    $('#photo-off').onclick = () => { setPhoto(''); file.focus(); };
    text.oninput = () => { error.textContent = ''; text.removeAttribute('aria-invalid'); };

    form.onsubmit = e => {
      e.preventDefault();
      if (submit.disabled) return;
      const value = text.value.trim();
      if (!value) {
        error.textContent = '한 줄을 적어야 방명록을 남길 수 있어요.';
        text.setAttribute('aria-invalid', 'true');
        text.focus();
        return;
      }
      const s = load();
      const first = !has(s, region, 'leave');
      s.notes.unshift({ region, spot: spotNow(region).name, text: value, photo, at: Date.now() });
      s.stamps[region] = { ...s.stamps[region], leave: true };
      if (!save(s)) {
        error.textContent = photo
          ? '저장 공간이 부족해요. 사진을 빼고 다시 남겨 주세요.'
          : '저장 공간이 부족해서 글을 남기지 못했어요.';
        return;
      }
      text.value = '';
      setPhoto('');
      refreshRegion(region);
      if (first) celebrate(region, 'leave');
      else $('#notes').scrollIntoView({ block: 'nearest' });
    };
  }

  /* ---------- 추천 ---------- */

  const EXAMPLES = ['한옥마을에서 놀고 있는데 카페 가고 싶어', '아이랑 갈 만한 곳 추천해줘', '은파 근처에서 국밥 먹고 싶어'];
  const answer = $('#answer');
  let asking = null; // 진행 중인 질문. 새로 물으면 앞의 것은 취소한다
  let lastWant = null;

  function closeAnswer() {
    if (asking) asking.abort();
    asking = null;
    answer.hidden = true;
  }

  function showAnswer(html) {
    answer.innerHTML = `<button type="button" class="close" data-close aria-label="추천 닫기"></button><div aria-live="polite">${html}</div>`;
    answer.hidden = false;
    answer.scrollTop = 0;
  }

  const chips = list => `<p class="chips">${list.join('')}</p>`;
  const sightHtml = p => `<li><a href="#${p.region}" data-spot="${p.id}"><b>${esc(p.name)}</b><span class="far">${p.m === undefined ? byId(p.region).name : distance(p.m)}</span><small>${esc(p.desc)}</small></a></li>`;
  const pickHtml = p => shopHtml(p).replace('<small>', `<small>${esc(p.from)} 기준 · `);

  function showResult(r, question) {
    lastWant = r.want;
    const { shops = [], sights = [], choose = [] } = r;
    showAnswer(`<small>${r.ai ? 'AI 추천' : '키워드 추천'} · ${esc(question)}</small><h2>${esc(r.text)}</h2>
      ${shops.length ? `<ul class="shops">${shops.map(pickHtml).join('')}</ul><small>업종과 직선거리로 고른 결과예요. 영업 여부는 지도에서 확인해 주세요.</small>` : ''}
      ${sights.length ? `<ul class="shops">${sights.map(sightHtml).join('')}</ul>` : ''}
      ${choose.length ? `${shops.length ? '<h3>다른 관광지 근처에서 찾기</h3>' : ''}${chips(choose.map(p => `<button type="button" data-place="${p.id}">${esc(p.name)}</button>`))}` : ''}`);
  }

  const here = () => {
    const t = current();
    return t ? { region: t.id, place: spotNow(t.id).id } : {};
  };

  async function askFor(question) {
    if (asking) asking.abort();
    const mine = asking = new AbortController();
    showAnswer(`<small>${esc(question)}</small><h2>추천할 곳을 찾고 있어요</h2>`);
    const r = await window.Recommend.ask(question, here(), mine.signal);
    if (asking !== mine) return;
    asking = null;
    showResult(r, question);
  }

  function setupAsk() {
    const input = $('#ask-text');
    $('#ask-form').onsubmit = e => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) { showExamples(); input.focus(); return; }
      input.dataset.last = q;
      askFor(q);
    };
    const showExamples = () => showAnswer(`<h2>이렇게 물어보세요</h2>${chips(EXAMPLES.map(t => `<button type="button" data-example>${t}</button>`))}`);
    input.onfocus = () => { if (answer.hidden && !input.value) showExamples(); };
    answer.onclick = e => {
      const b = e.target.closest('button, a[data-spot]');
      if (!b) return;
      if (b.matches('[data-close]')) closeAnswer();
      else if (b.matches('[data-example]')) {
        input.value = input.dataset.last = b.textContent;
        askFor(b.textContent);
      } else if (b.dataset.place) {
        const want = { ...lastWant, place: b.dataset.place };
        showResult({ want, ai: false, ...window.Recommend.pick(want) }, input.dataset.last);
      } else if (b.dataset.spot) {
        e.preventDefault();
        const region = b.hash.slice(1);
        closeAnswer();
        if (!current() || current().id !== region) {
          history.pushState(null, '', `#${region}`);
          render();
        }
        document.getElementById(`spot-${b.dataset.spot}`).scrollIntoView();
      }
    };
    $('#ask').onkeydown = e => { if (e.key === 'Escape') closeAnswer(); };
  }

  /* ---------- 화면 전환 ---------- */

  const current = () => {
    const t = byId(location.hash.slice(1));
    return t && t.open ? t : null;
  };

  function render() {
    const tile = current();
    document.title = tile ? `${tile.name} - 모두의 전북` : '모두의 전북';
    if (tile) renderRegion(tile);
    else renderHome();
    window.scrollTo(0, 0);
  }

  function route() {
    const box = $('#popup');
    if (box.open) box.close();
    closeAnswer();
    const qr = /^#stamp-([a-z]+)-([a-z]+)(?:-([0-9a-f]{8}))?$/.exec(location.hash);
    if (qr) openQr(qr[1], qr[2], qr[3]);
    else {
      render();
      app.focus({ preventScroll: true });
    }
  }

  // 가상 QR의 스캔 버튼
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-scan]');
    const tile = current();
    if (!b || !tile) return;
    const spot = window.SPOTS[tile.id].find(p => p.id === b.dataset.scan);
    const mission = spot ? 'go' : 'eat';
    const result = award(tile.id, mission, spot);
    refreshRegion(tile.id);
    announce(result, tile.id, mission, spot);
  });

  window.addEventListener('hashchange', route);
  // QR은 보통 새 탭에서 열리므로 먼저 열어 둔 탭도 맞춰 준다
  window.addEventListener('storage', e => {
    if (e.key !== KEY && e.key !== null) return;
    const tile = current();
    if (tile) refreshRegion(tile.id);
    else renderHome();
  });
  setupAsk();
  route();
})();
