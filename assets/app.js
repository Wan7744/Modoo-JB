(() => {
  'use strict';

  /* ---------- 기본 정보 ---------- */

  const TILES = [
    { id: 'gunsan', name: '군산', open: true },
    { id: 'jeonju', name: '전주', open: true },
    { id: 'iksan', name: '익산', open: true },
    { id: 'wanju', name: '완주' },
    { id: 'muju', name: '무주' },
    { id: 'gimje', name: '김제' },
    { id: 'jinan', name: '진안' },
    { id: 'jangsu', name: '장수' },
    { id: 'buan', name: '부안' },
    { id: 'jeongeup', name: '정읍' },
    { id: 'imsil', name: '임실' },
    { id: 'namwon', name: '남원' },
    { id: 'gochang', name: '고창' },
    { id: 'sunchang', name: '순창' },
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

  const { stamp, scene, dish, store, BUS, FLAG } = window.Art;
  const M = window.MAP;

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
      { region: 'jeonju', spot: '전주수목원', text: '숲에 오는 기분', sample: true },
      { region: 'jeonju', spot: '덕진공원', text: '연못 가득 핀 연꽃을 보며 쉬어 가기 좋아요.', sample: true },
      { region: 'jeonju', spot: '전주동물원', text: '동물 친구들 앞에서 아이가 한참을 웃었어요.', sample: true },
      { region: 'gunsan', spot: '은파관광지', text: '벚꽃 필 때 다시 오고 싶은 길이에요.', sample: true },
      { region: 'gunsan', spot: '금강호관광지', text: '철새 떼가 한꺼번에 날아오르는 모습이 장관이에요.', sample: true },
      { region: 'iksan', spot: '미륵사지관광지', text: '넓은 절터에 서 있으니 마음이 차분해졌어요.', sample: true },
      { region: 'iksan', spot: '왕궁보석테마 관광지', text: '전시실 보석이 하나하나 반짝여서 눈이 즐거웠어요.', sample: true },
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
    // 나중에 추가한 예시 글도 이미 쓰던 사람에게 보이게 한다
    for (const x of samples) {
      if (!s.notes.some(n => n.sample && n.region === x.region && n.text === x.text)) s.notes.push(x);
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
  const allDone = s => doneCount(s) === OPEN.length;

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

  // 도장에 새길 짧은 이름
  const shortName = p => p.name.replace(/\s*관광지$/, '');
  const missionStamp = (region, mission, more) =>
    stamp({ icon: mission, name: missionOf(mission).name, sub: byId(region).name, ...more });
  const stampArt = (region, mission, spot) => `<div class="fresh" data-region="${region}">${spot
    ? stamp({ icon: 'go', name: esc(shortName(spot)), sub: byId(region).name, rays: true })
    : missionStamp(region, mission, { rays: true })}</div>`;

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
    } else if (allDone(s)) {
      popup({
        art: stampArt(region, mission),
        title: '세 지역을 모두 여행했어요',
        text: '스탬프판을 모두 채웠어요.',
        actions: [
          { label: '닫기' },
          { label: '내 도장 보기', kind: 'main', run: () => goTo('#stamps') },
        ],
      });
    } else {
      popup({
        art: stampArt(region, mission),
        title: `${name} 여행 완료`,
        text: `이제 ${OPEN.length - doneCount(s)}개 지역이 남았어요.`,
        actions: [
          { label: '닫기' },
          { label: '지도 보기', kind: 'main', run: () => goTo('#home') },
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
        art: stampArt(region, mission, spot),
        title: `${spot.name} 도장을 받았어요`,
        text: `${byId(region).name} 관광지 ${all.length}곳 중 ${all.filter(p => visited(s, region, p.id)).length}곳에 도장을 찍었어요.`,
        actions: [{ label: '확인', kind: 'main' }],
      });
    }
    else if (result === 'already') {
      popup({
        art: stampArt(region, mission, spot),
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

  // 첫 화면: 앱 주소로 바로 들어왔을 때만 나온다
  function renderIntro() {
    app.innerHTML = `<div class="intro">
      <div class="wrap hero"><div>
        <h1>모두의<br>전북</h1>
        <p>전북의 가게와 관광지를 다니며 도장을 모으고, 그곳에 한 줄을 남겨 보세요.</p></div>
        <div class="fan">
          <div data-region="jeonju">${missionStamp('jeonju', 'eat', { tilt: -9 })}</div>
          <div data-region="gunsan">${missionStamp('gunsan', 'go', { tilt: 7 })}</div>
          <div data-region="iksan">${missionStamp('iksan', 'leave', { tilt: 8 })}</div>
          <div data-region="jeonju">${missionStamp('jeonju', 'go', { tilt: -5 })}</div></div>
        <a class="pill dark" href="#home">도장 찍으러 가기</a></div>
      <div class="band"><div class="wrap"><h2>먹고, 가고, 남기면<br>한 지역 여행 완료</h2>
        <p>전주, 군산, 익산을 돌며 스탬프판을 채워 보세요.</p></div></div></div>`;
  }

  // 제목 아래에는 후기 하나를 무작위로 보여 준다. 화면을 옮길 때마다 바뀌고 같은 글이 잇따르지 않는다.
  let lastQuote = '';
  function randomQuote(s) {
    const pool = s.notes.filter(n => n.text !== lastQuote);
    const n = pool[Math.floor(Math.random() * pool.length)] || s.notes[0];
    lastQuote = n.text;
    return `“${esc(n.text)}” <span>${esc(n.spot ? shortName({ name: n.spot }) : byId(n.region).name)}</span>`;
  }

  const topHtml = (tab, s) => `<header class="top"><div class="wrap"><h1>모두의 전북</h1><p class="random">${randomQuote(s)}</p>
    <nav class="tabs" aria-label="화면 선택"><a href="#home" ${tab === 'home' ? 'aria-current="page"' : ''}>지도</a><a href="#stamps" ${tab === 'stamps' ? 'aria-current="page"' : ''}>내 도장</a></nav></div></header>`;

  function tileHtml(s, t) {
    const [x, y] = M.shapes[t.id].at;
    const pos = `style="left:${(x / M.w * 100).toFixed(1)}%;top:${(y / M.h * 100).toFixed(1)}%"`;
    if (!t.open) return `<li ${pos}><span class="tile closed">${t.name}<span class="sr"> 준비 중</span></span></li>`;
    const done = isDone(s, t.id);
    const n = s.notes.filter(x => x.region === t.id).length;
    return `<li ${pos}><a class="tile ${done ? 'done' : 'open'}" data-region="${t.id}" href="#${t.id}">
      <b>${n}</b><span>${t.name}</span><span class="sr">후기 ${n}개, ${done ? '여행 완료' : '도장을 모으는 중'}</span></a></li>`;
  }

  function areaHtml(s, t) {
    const kind = !t.open ? 'soon' : isDone(s, t.id) ? 'won' : 'now';
    return `<path class="area ${kind}" ${t.open ? `data-region="${t.id}"` : ''} d="${M.shapes[t.id].d}"/>`;
  }

  function renderHome() {
    const s = load();
    // 테두리가 가려지지 않게 열린 지역을 나중에 그린다
    const areas = [...TILES].sort((a, b) => Boolean(a.open) - Boolean(b.open));
    app.innerHTML = `${topHtml('home', s)}
      <section class="sea" aria-label="전북 14개 시군 지도"><div class="land">
        <svg viewBox="-3 -3 ${M.w + 6} ${M.h + 6}" aria-hidden="true">${areas.map(t => areaHtml(s, t)).join('')}</svg>
        <ul class="map">${TILES.map(t => tileHtml(s, t)).join('')}</ul></div>
        <p class="note">숫자는 예시 글을 포함한 후기 수, 회색은 준비 중인 지역이에요. 경계: 통계청 2018</p></section>`;
    $('.land svg').onclick = e => {
      const area = e.target.closest('[data-region]');
      if (area) location.hash = area.dataset.region;
    };
  }

  function renderStamps() {
    const s = load();
    const got = OPEN.reduce((n, t) => n + count(s, t.id), 0);
    const all = OPEN.length * MISSIONS.length;
    const won = allDone(s);
    const spots = OPEN.flatMap(t => window.SPOTS[t.id].map(p => ({ ...p, region: t.id })));
    // 길이 이어지도록 가운데 줄은 오른쪽에서 왼쪽으로 놓는다
    const board = OPEN.map((t, row) => MISSIONS.map((m, i) => {
      const on = has(s, t.id, m.id);
      const col = row % 2 ? 3 - i : i + 1;
      return `<li class="${i < 2 ? (row % 2 ? 'to-left' : 'to-right') : 'to-down'}" style="grid-area:${row + 2}/${col}" data-region="${t.id}">
        <a href="#${t.id}" aria-label="${t.name} ${m.name} ${on ? '도장 받음' : '아직 비어 있음'}">${missionStamp(t.id, m.id, { on, tilt: i * 7 - 8 })}</a></li>`;
    }).join('')).join('');
    app.innerHTML = `${topHtml('stamps', s)}
      <div class="wrap board-page">
        <section><div class="score"><strong>${got} / ${all}</strong><b>${won ? '모두 채웠어요!' : `${all - got}개 남았어요`}</b></div>
        <ol class="board"><li class="end to-down" style="grid-area:1/1">${BUS}<b>출발</b></li>${board}
          <li class="end" style="grid-area:5/3">${FLAG}<b>도착</b></li>
          <li class="finish ${won ? 'won' : ''}" style="grid-area:5/1/6/3">${won
            ? '<strong>스탬프판 완성!</strong><span>세 지역을 모두 여행했어요</span>'
            : `<strong>${doneCount(s)}/${OPEN.length} 지역 여행</strong><span>아직 둘러볼 지역이 ${OPEN.length - doneCount(s)}곳 남았어요</span>`}</li></ol></section>
        <section><div class="score"><strong>${spots.filter(p => visited(s, p.region, p.id)).length} / ${spots.length}</strong><b>관광지 도장</b></div>
        <ul class="collect">${spots.map((p, i) => {
          const on = visited(s, p.region, p.id);
          return `<li data-region="${p.region}"><a href="#${p.region}" data-spot="${p.id}" aria-label="${esc(p.name)} ${on ? '도장 받음' : '아직 비어 있음'}">${stamp({ icon: 'go', name: esc(shortName(p)), sub: byId(p.region).name, on, tilt: (i % 3) * 7 - 8 })}</a></li>`;
        }).join('')}</ul></section>
        <footer><p>도장과 방명록은 이 브라우저에만 저장돼요.</p><button type="button" id="reset">초기화</button></footer></div>`;
    $('#reset').onclick = askReset;
    $('.collect').onclick = e => {
      const a = e.target.closest('[data-spot]');
      if (!a) return;
      e.preventDefault();
      openSpot(a.hash.slice(1), a.dataset.spot);
    };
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

  function goTo(hash) {
    history.pushState(null, '', hash);
    render();
  }

  // 지역 화면을 열고 그 관광지 카드로 이동한다
  function openSpot(region, id) {
    if (!current() || current().id !== region) goTo(`#${region}`);
    chooseSpot(region, id);
    document.getElementById(`spot-${id}`).scrollIntoView({ inline: 'center' });
  }

  /* ---------- 지역 ---------- */

  /* 관광지 지도 */

  let target = null; // 추천에서 '지도에서 보기'를 누른 가게나 관광지
  let zoom = null; // 묶음을 눌러 확대했을 때 보여 줄 관광지 id들

  const chooseSpot = (region, id) => {
    $('#near').value = window.SPOTS[region].findIndex(p => p.id === id);
    $('#near').onchange();
  };

  function drawMap(s, region) {
    const box = $('#spot-map');
    const W = box.clientWidth, H = box.clientHeight;
    const spots = window.SPOTS[region].map(p => ({ p, x: (p.lng - M.x0) * M.kx, y: (M.y1 - p.lat) * M.ky }));
    const shop = target && target.type ? { p: target, x: (target.lng - M.x0) * M.kx, y: (M.y1 - target.lat) * M.ky } : null;
    const shown = shop ? [shop, ...spots.filter(o => o.p.id === target.spot)] : zoom ? spots.filter(o => zoom.includes(o.p.id)) : spots;
    const xs = shown.map(o => o.x), ys = shown.map(o => o.y);
    const mid = v => (Math.min(...v) + Math.max(...v)) / 2, span = v => Math.max(...v) - Math.min(...v);
    // 핀과 이름표가 잘리거나 아래 버튼에 가리지 않을 만큼 여백을 둔다
    const k = Math.min((Math.min(W, 760) - 150) / Math.max(span(xs), .3), (H - 220) / Math.max(span(ys), .3), 600);
    const tx = W / 2 - mid(xs) * k, ty = H / 2 - 20 - mid(ys) * k;

    // 겹치는 관광지는 하나로 묶는다
    const groups = [];
    const mark = shop && { x: shop.x * k + tx, y: shop.y * k + ty };
    for (const o of spots) {
      const at = { x: o.x * k + tx, y: o.y * k + ty };
      if (mark && Math.hypot(mark.x - at.x, mark.y - at.y) < 74) continue;
      const near = groups.find(g => Math.hypot(g.x - at.x, g.y - at.y) < 74);
      if (near) near.list.push(o.p);
      else if (at.x > 0 && at.x < W && at.y > 0 && at.y < H) groups.push({ ...at, list: [o.p] });
    }
    const pins = groups.map(g => {
      const pos = `style="left:${g.x.toFixed(1)}px;top:${g.y.toFixed(1)}px"`;
      const p = g.list[0];
      if (g.list.length > 1) {
        return `<li ${pos}><button type="button" class="bunch" data-bunch="${g.list.map(x => x.id).join(' ')}"><b>${g.list.length}</b><span>${esc(shortName(p))} 외 ${g.list.length - 1}곳</span></button></li>`;
      }
      const n = s.notes.filter(x => x.region === region && x.spot === p.name).length;
      return `<li ${pos}><button type="button" class="pin ${visited(s, region, p.id) ? 'got' : ''} ${target && target.id === p.id ? 'here' : ''}" data-pin="${p.id}"><i>${scene(p.name)}</i>${n ? `<b>${n}<span class="sr">개의 글</span></b>` : ''}<span>${esc(shortName(p))}</span></button></li>`;
    }).join('') + (mark ? `<li style="left:${mark.x.toFixed(1)}px;top:${mark.y.toFixed(1)}px"><a class="pin here" href="${mapUrl(target)}" target="_blank" rel="noopener"><i>${store(target.type)}</i><span>${esc(target.name)}</span></a></li>` : '');
    box.innerHTML = `<svg aria-hidden="true"><g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(3)})">${TILES.map(t => `<path class="${t.id === region ? 'mine' : 'other'}" d="${M.shapes[t.id].d}"/>`).join('')}</g></svg>
      <ul>${pins}</ul>${shop ? `<a class="pill outside" href="${mapUrl(target)}" target="_blank" rel="noopener">카카오맵</a>` : ''}${zoom || shop ? `<button type="button" class="pill back" data-all>${byId(region).name} 전체</button>` : '<a class="pill back" href="#home">전북 전체</a>'}`;
  }

  function slotsHtml(s, region) {
    return MISSIONS.map((m, i) => {
      const on = has(s, region, m.id);
      return `<li><button type="button" class="slot ${on ? 'on' : ''}" data-to="sec-${m.id}">
        ${missionStamp(region, m.id, { on, tilt: i * 7 - 9 })}<span class="how">${on ? '완료' : m.how}</span></button></li>`;
    }).join('');
  }

  function progressText(s, region) {
    const left = MISSIONS.filter(m => !has(s, region, m.id));
    if (!left.length) return '여행 완료! 도장 3개를 모두 모았어요.';
    if (left.length === 1) return `${left[0].name}만 하면 여행 완료예요.`;
    return `도장 ${3 - left.length}/3`;
  }

  const spotHtml = p => `<li id="spot-${p.id}" class="card"><div class="head">${scene(p.name)}<div><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p></div></div>
    <dl><div><dt>주소</dt><dd>${esc(p.addr)}</dd></div>
    <div><dt>시간</dt><dd>${p.hours ? esc(p.hours) : '방문 전 전화로 확인'}</dd></div>
    <div><dt>시설</dt><dd>주차장 ${p.parking ? '있음' : '없음'}, 화장실 ${p.toilet ? '있음' : '없음'}</dd></div></dl>
    <p class="links"><a href="${mapUrl(p)}" target="_blank" rel="noopener">지도 보기</a><a href="tel:${esc(p.tel)}">전화 ${esc(p.tel)}</a></p>
    <div class="demo" data-demo="${p.id}"></div></li>`;

  const shopHtml = p => `<li><a href="${mapUrl(p)}" target="_blank" rel="noopener"><b>${esc(p.name)}</b><span class="far">${distance(p.m)}</span><small>${esc(p.type)} · ${esc(p.addr)}</small></a></li>`;

  const shopsHtml = p => `<div class="card"><h3>식사</h3><ul class="shops">${p.meals.map(shopHtml).join('')}</ul></div>
    <div class="card"><h3>카페와 간식</h3><ul class="shops">${p.snacks.map(shopHtml).join('')}</ul></div>`;

  function notesHtml(s, region, spot) {
    const list = s.notes.filter(n => n.region === region && (!n.spot || n.spot === spot));
    if (!list.length) return '<li class="none">아직 이 관광지에 남긴 글이 없어요. 첫 줄을 남겨 보세요.</li>';
    // 사진은 앱이 직접 만든 JPEG data URL만 보여 준다
    return list.map(n => `<li class="card ${n.sample ? '' : 'mine'}">${/^data:image\/jpeg;base64,/.test(n.photo || '') ? `<img src="${esc(n.photo)}" alt="방명록에 함께 올린 사진">` : scene(spot)}
      <div><p>${esc(n.text)}</p><small>${n.spot ? esc(shortName({ name: n.spot })) : '관광지 구분 전에 쓴 글'} · ${n.sample ? '예시 글' : `${day(n.at)} · 내가 쓴 글`}</small></div></li>`).join('');
  }

  // 현장에 가지 않고 도장을 시험해 보는 가상 QR. 찍은 뒤에는 그 자리에 도장이 남는다.
  function demoQr(s, region, id) {
    const mission = id === 'eat' ? 'eat' : 'go';
    const on = id === 'eat' ? has(s, region, 'eat') : visited(s, region, id);
    if (on) {
      const spot = window.SPOTS[region].find(p => p.id === id);
      return `${spot ? stamp({ icon: 'go', name: esc(shortName(spot)), sub: byId(region).name }) : missionStamp(region, mission)}
        <div class="on"><button type="button" class="main" disabled>도장 완료</button></div>`;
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
    drawMap(s, region);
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
      <header class="top"><div class="wrap"><h1>${tile.name}, 다녀간 사람들</h1><p id="progress"></p></div></header>
      <div id="spot-map" class="spot-map" data-region="${tile.id}"></div>
      <div class="sheet" data-region="${tile.id}"><div class="wrap">
        <ul id="slots" class="slots card"></ul>
        <section id="sec-go"><h2>가기: ${tile.name} 관광지 ${spots.length}곳</h2>
          <p class="lead">관광지마다 QR을 찍어 도장을 모아 보세요. 한 곳만 찍어도 가기 도장을 받아요. <b id="visited"></b></p>
          <ul class="spots swipe">${spots.map(spotHtml).join('')}</ul></section>
        <div id="sec-eat" class="by-spot">
          <div class="pick"><label for="near">관광지 선택</label>
            <select id="near">${spots.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('')}</select></div>
          <section><h2>먹기: <span id="shops-spot"></span>에서 가까운 가게</h2>
            <p class="lead">가게에 있는 QR을 찍으면 먹기 도장을 받아요. 거리는 직선거리예요.</p>
            <div class="demo" data-demo="eat"></div>
            <div id="shops" class="swipe"></div></section>
          <section id="sec-leave"><h2>남기기: <span id="notes-spot"></span> 방명록</h2>
          <form id="note-form" class="card" novalidate>
            <label for="note-text">다음 사람에게 어떤 말을 해주고 싶나요? <em>필수</em></label>
            <input id="note-text" maxlength="${MAX_TEXT}" autocomplete="off" placeholder="이곳에서 좋았던 순간을 적어 주세요" aria-describedby="note-error">
            <span class="picked"><label class="file" for="note-photo">사진 고르기 (선택)</label><input id="note-photo" type="file" accept="image/*">
            <span id="preview" hidden><img alt="고른 사진 미리보기"><button type="button" id="photo-off">사진 빼기</button></span></span>
            <p id="note-error" role="alert"></p>
            <button class="main">방명록 남기기</button>
          </form>
          <ul id="notes" class="notes"></ul></section>
        </div>
      </div></div>`;
    zoom = target = null;
    drawMap(load(), tile.id);
    $('#spot-map').onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      target = null;
      if (b.dataset.pin) return openSpot(tile.id, b.dataset.pin);
      zoom = b.dataset.bunch ? b.dataset.bunch.split(' ') : null;
      drawMap(load(), tile.id);
      $('#spot-map .back').focus({ preventScroll: true });
    };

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

  const EXAMPLES = ['한옥마을에서 놀고 있는데 카페 가고 싶어', '아이랑 갈 만한 곳 추천해줘', '은파 근처에서 국밥 먹고 싶어', '숲에 있는 기분을 느끼고 싶어.'];
  const answer = $('#answer');
  let asking = null; // 진행 중인 질문. 새로 물으면 앞의 것은 취소한다
  let lastWant = null;

  function closeAnswer() {
    if (asking) asking.abort();
    asking = null;
    answer.hidden = true;
    $('#ask-form').hidden = false;
  }

  // picked: 추천 한 곳을 보여 줄 때는 검색창 대신 '지도에서 보기' 버튼을 둔다
  function showAnswer(html, picked = false) {
    $('#ask-form').hidden = picked;
    answer.classList.toggle('picked-one', picked);
    answer.innerHTML = `<button type="button" class="close" data-close aria-label="추천 닫기"></button><div aria-live="polite">${html}</div>`;
    answer.hidden = false;
    answer.scrollTop = 0;
  }

  const chips = list => `<p class="chips">${list.join('')}</p>`;
  let lastItems = [];
  let lastResult = null;

  const chooseHtml = (list, title) => (list.length ? `${title ? `<h3>${title}</h3>` : ''}${chips(list.map(p => `<button type="button" data-place="${p.id}">${esc(p.name)}</button>`))}` : '');

  function showResult(r, question) {
    lastWant = r.want;
    lastResult = { ...r, question };
    lastItems = r.shops && r.shops.length ? r.shops : r.sights || [];
    if (lastItems.length) showPick(0);
    else showAnswer(`<h2>${esc(r.text)}</h2><p class="quote">“${esc(question)}”</p>${chooseHtml(r.choose || [])}`);
  }

  // 그 관광지의 후기 두 개. 추천할 때 실제로 참고한 후기(cited)가 있으면 그것만 보여 준다.
  function reviewsFor(p, spot, question) {
    const all = load().notes.filter(n => n.region === spot.region && n.spot === spot.name);
    const used = all.filter(n => p.reviews.includes(n.text));
    const closest = n => window.Recommend.common(question, n.text).length;
    return used.length ? { cited: true, notes: used.slice(0, 3) }
      : { cited: false, notes: all.sort((a, b) => closest(b) - closest(a)).slice(0, 2) };
  }

  // 질문과 겹친 낱말에 밑줄을 긋는다
  function marked(text, question) {
    const words = window.Recommend.common(question, text);
    if (!words.length) return esc(text);
    // 낱말은 한글, 영문, 숫자뿐이라 정규식에 그대로 써도 안전하다
    return text.split(new RegExp(`(${words.join('|')})`, 'i')).map((t, i) => (i % 2 ? `<mark>${esc(t)}</mark>` : esc(t))).join('');
  }

  // 추천 한 곳: 그림, 고른 이유, 방명록, 다른 후보
  function showPick(index) {
    const { ai, question, choose = [] } = lastResult;
    const p = lastItems[index];
    const spot = p.type ? OPEN.flatMap(t => window.SPOTS[t.id].map(x => ({ ...x, region: t.id }))).find(x => x.id === p.spot) : p;
    const figure = (svg, caption) => `<figure>${svg}<figcaption>${esc(caption)}</figcaption></figure>`;
    const near = kind => spot[kind][0];
    const pictures = p.type
      ? [figure(store(p.type), p.addr), figure(dish(p.type), p.type), figure(scene(spot.name), `${spot.name}에서 ${distance(p.m)}`)]
      : [figure(scene(p.name), p.addr), figure(dish(near('meals').type), `근처 식사: ${near('meals').name}`), figure(dish(near('snacks').type), `근처 카페·간식: ${near('snacks').name}`)];
    const { cited, notes } = reviewsFor(p, spot, question);
    const others = lastItems.map((x, i) => (i === index ? '' : `<li><button type="button" data-pick="${i}">${x.type ? store(x.type) : scene(x.name)}<b>${esc(x.name)}</b><span class="far">${x.m === undefined ? byId(x.region).name : distance(x.m)}</span></button></li>`)).join('');
    showAnswer(`<h2>${esc(p.name)}, 어때요?</h2><p class="quote">“${esc(question)}”</p>
      <div class="pictures" tabindex="0" role="group" aria-label="그림">${pictures.join('')}</div>
      <div class="card why"><h3>${ai ? 'AI가 고른 이유' : '이곳을 고른 이유'}</h3><p>${esc(p.why)}</p></div>
      <div class="card reviews"><h3>${cited ? '참고한 후기' : `${esc(shortName(spot))} 후기`}</h3>
        ${notes.length ? notes.map(n => `<blockquote><p>“${marked(n.text, question)}”</p><small>${esc(shortName(spot))} · ${n.sample ? '예시 글' : `${day(n.at)} · 내가 쓴 글`}</small></blockquote>`).join('') : '<p class="none">아직 남겨진 후기가 없어서 후기는 참고하지 못했어요.</p>'}</div>
      ${others ? `<h3>다른 추천</h3><ul class="card others">${others}</ul>` : ''}
      ${chooseHtml(choose, '다른 관광지 근처에서 찾기')}
      <small id="how-found">${ai ? '추천은 AI가 했어요.' : 'AI가 연결되지 않아 키워드로 찾은 결과예요.'} 그림은 예시예요.${notes.length ? ' 색칠된 후기는 방명록 원문이에요.' : ''}${p.type ? ' 영업 여부는 지도에서 확인해 주세요.' : ''}</small>
      <div class="cta"><button type="button" class="main" data-map="${index}">지도에서 보기</button></div>`, true);
  }

  // 지역 지도에 추천한 곳을 표시한다
  function showOnMap(p) {
    const region = p.type ? OPEN.find(t => window.SPOTS[t.id].some(x => x.id === p.spot)).id : p.region;
    closeAnswer();
    if (!current() || current().id !== region) goTo(`#${region}`);
    chooseSpot(region, p.type ? p.spot : p.id);
    target = p;
    if (!p.type) {
      const far = x => Math.hypot(x.lat - p.lat, (x.lng - p.lng) * 0.81);
      zoom = [...window.SPOTS[region]].sort((a, b) => far(a) - far(b)).slice(0, 3).map(x => x.id);
    }
    drawMap(load(), region);
    window.scrollTo(0, 0);
  }

  const here = () => {
    const t = current();
    return t ? { region: t.id, place: spotNow(t.id).id } : {};
  };

  async function askFor(question) {
    if (asking) asking.abort();
    const mine = asking = new AbortController();
    showAnswer(`<h2>추천할 곳을 찾고 있어요</h2><p class="quote">“${esc(question)}”</p><p class="busy">후기와 관광지, 근처 가게를 살펴보며 고르는 중이에요</p>`);
    const r = await window.Recommend.ask(question, here(), load().notes, mine.signal);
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
      const b = e.target.closest('button');
      if (!b) return;
      if (b.matches('[data-close]')) closeAnswer();
      else if (b.matches('[data-pick]')) showPick(Number(b.dataset.pick));
      else if (b.matches('[data-map]')) showOnMap(lastItems[b.dataset.map]);
      else if (b.matches('[data-example]')) {
        input.value = input.dataset.last = b.textContent;
        askFor(b.textContent);
      } else if (b.dataset.place) {
        const want = { ...lastWant, place: b.dataset.place };
        showResult({ want, ai: false, ...window.Recommend.pick(want) }, input.dataset.last);
      }
    };
    $('#ask').onkeydown = e => { if (e.key === 'Escape') closeAnswer(); };
  }

  /* ---------- 화면 전환 ---------- */

  const current = () => {
    const t = byId(location.hash.slice(1));
    return t && t.open ? t : null;
  };

  function draw(tile) {
    const intro = !location.hash;
    if (tile) renderRegion(tile);
    else if (intro) renderIntro();
    else if (location.hash === '#stamps') renderStamps();
    else renderHome();
    $('#ask').hidden = intro;
    document.body.classList.toggle('sea-page', Boolean($('.sea')));
  }

  function render() {
    const tile = current();
    document.title = tile ? `${tile.name} - 모두의 전북` : '모두의 전북';
    draw(tile);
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
    else draw(null);
  });
  window.addEventListener('resize', () => { if (current()) drawMap(load(), current().id); });
  setupAsk();
  route();
})();
