// 도장, 관광지 그림, 아이콘. 모두 코드로 그린 SVG라 이미지 파일이 필요 없다.
window.Art = (() => {
  'use strict';

  const ICON = {
    eat: '<path d="M30 47h40c0 14-8 22-20 22S30 61 30 47zM25 47h50M42 38c-4-5 4-7 0-13M52 38c-4-5 4-7 0-13M62 38c-4-5 4-7 0-13"/>',
    go: '<path d="M50 70C38 55 33 48 33 40a17 17 0 0 1 34 0c0 8-5 15-17 30z"/><circle cx="50" cy="40" r="6.5"/>',
    leave: '<path d="M32 66l3-13 26-26 10 10-26 26zM55 33l10 10M50 68h20"/>',
  };
  // 도장마다 같은 자리에 찍히는 잉크 자국
  const GRAIN = [[22, 38], [30, 74], [38, 22], [47, 88], [58, 17], [66, 82], [79, 30], [84, 58], [17, 56], [74, 70], [27, 52], [62, 26], [88, 44], [40, 80], [71, 21]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${0.6 + (i % 3) * 0.35}"/>`).join('');
  const RAYS = Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI / 12, r = i % 2 ? 66 : 70;
    return `M${(50 + 58 * Math.cos(a)).toFixed(1)} ${(50 + 58 * Math.sin(a)).toFixed(1)}L${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join('');

  // name, sub 는 미리 이스케이프한 글자여야 한다
  function stamp({ icon, name, sub, on = true, rays = false, tilt = -8 }) {
    const size = name.length > 6 ? 9.2 : name.length > 4 ? 11 : 13;
    return `<svg class="stamp ${on ? 'inked' : 'blank'}" viewBox="${rays ? '-24 -24 148 148' : '0 0 100 100'}" aria-hidden="true">
      ${rays ? `<path class="rays" d="${RAYS}"/>` : ''}<g ${on ? `transform="rotate(${tilt} 50 50)"` : ''}>
      <circle class="disc" cx="50" cy="50" r="49"/><circle class="ring" cx="50" cy="50" r="44.5"/><circle class="ring thin" cx="50" cy="50" r="42"/>
      <g class="line" transform="translate(13 1) scale(.74)">${ICON[icon]}</g>
      <text x="50" y="68" font-size="${size}" font-weight="700">${name}</text><text x="50" y="80" font-size="8.5">${sub}</text>
      ${on ? `<g class="grain">${GRAIN}</g>` : ''}</g></svg>`;
  }

  const SKY = '#dbe8f7', MINT = '#cfe9e0', CREAM = '#fdf0da', PEACH = '#ffe0c8';
  const GREEN = '#7db59a', DEEP = '#4f8f70', RED = '#c44729', BROWN = '#5b4030', WOOD = '#c98f60', SLATE = '#4a5661', WATER = '#9fcbdc';
  const r = (x, y, w, h, c, q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${q}"/>`;
  const c = (x, y, q, f) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`;
  const p = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
  const l = (d, s, w = 2) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const tree = (x, y, q, f = DEEP) => l(`M${x} ${y + q}V${y + q * 2}`, BROWN, 3) + `<ellipse cx="${x}" cy="${y}" rx="${q * 0.8}" ry="${q * 1.1}" fill="${f}"/>`;
  const roof = (x, y, w, h) => p(`M${x} ${y + h}q${w * 0.17}-${h * 0.2} ${w * 0.25}-${h}h${w * 0.5}q${w * 0.08} ${h * 0.8} ${w * 0.25} ${h}l-3 5H${x + 3}z`, SLATE);

  const SCENE = {
    한옥마을: r(0, 0, 100, 100, SKY) + c(80, 20, 9, CREAM) + r(0, 74, 100, 26, WOOD) + tree(12, 46, 14) + r(50, 48, 42, 28, CREAM) + roof(43, 32, 56, 15) + r(14, 56, 46, 24, CREAM) + roof(6, 38, 62, 17) + r(20, 62, 12, 18, BROWN) + r(38, 62, 14, 11, WATER) + r(68, 56, 12, 20, BROWN),
    경기전: r(0, 0, 100, 100, MINT) + r(0, 80, 100, 20, GREEN) + tree(8, 54, 14) + tree(92, 54, 14) + r(30, 58, 40, 22, CREAM) + roof(23, 44, 54, 13) + r(44, 63, 12, 17, BROWN) + l('M24 86V18M76 86V18M18 26h64M18 36h64', RED, 5) + l('M34 26V12M42 26V12M50 26V8M58 26V12M66 26V12', RED, 2.5),
    덕진공원: r(0, 0, 100, 100, MINT) + tree(16, 20, 13) + tree(84, 20, 13) + r(0, 42, 100, 58, WATER) + p('M4 82a19 7 0 1 0 38 0l-19-3z', DEEP) + p('M58 90a19 7 0 1 0 38 0l-19-3z', DEEP) + l('M50 92V62', DEEP, 3) + p('M50 66C28 64 26 50 28 42c10 2 18 10 22 24zM50 66c22-2 24-16 22-24-10 2-18 10-22 24z', '#ee9fb4') + p('M50 66C36 54 40 36 50 28c10 8 14 26 0 38z', '#f8cbdf'),
    전주동물원: r(0, 0, 100, 100, PEACH) + c(82, 18, 9, '#fff') + r(0, 78, 100, 22, GREEN) + tree(10, 50, 14) + p('M34 50q2-18 24-18t26 22v28H72V68H52v14H40V66q-6-2-6-16z', '#8d9aa3') + c(38, 48, 15, '#9caab3') + p('M44 40q14-2 13 13-9 8-14-1z', '#7f8c95') + l('M27 54q-8 14-1 22', '#9caab3', 7) + c(33, 45, 2, '#1c1c1e'),
    전주수목원: r(0, 0, 100, 100, SKY) + r(0, 72, 100, 28, GREEN) + tree(18, 40, 18) + tree(82, 38, 19) + p('M28 80V52q22-30 44 0v28z', '#eef7f4') + l('M28 80V52q22-30 44 0v28zM39 80V42M50 80V37M61 80V42M28 60h44', DEEP, 2) + c(12, 86, 4, RED) + c(88, 88, 4, '#ee9fb4') + c(76, 90, 3, CREAM),
    전라감영: r(0, 0, 100, 100, PEACH) + r(0, 82, 100, 18, WOOD) + r(18, 76, 64, 8, '#d9d3c6') + l('M26 76V54M42 76V54M58 76V54M74 76V54', RED, 5) + roof(10, 40, 80, 13) + r(32, 28, 36, 12, CREAM) + l('M36 40V28M50 40V28M64 40V28', RED, 3) + roof(24, 13, 52, 14),
    금마관광지: r(0, 0, 100, 100, SKY) + c(20, 20, 9, CREAM) + p('M0 66q26-30 54-8t46-6v48H0z', GREEN) + p('M40 100q26-16 8-28t8-14q-4 10 12 18t-2 24z', CREAM) + tree(22, 56, 14) + tree(80, 48, 17) + l('M60 84h24M62 84v7M82 84v7M60 77h24', BROWN, 3),
    미륵사지관광지: r(0, 0, 100, 100, MINT) + r(0, 82, 100, 18, GREEN) + p('M0 82q22-24 44-10t56-10v20z', DEEP) + ['M24 84h52v-6H24z', 'M32 78h36V66H32z', 'M22 66h56l-6-6H28z', 'M36 60h28V50H36z', 'M27 50h46l-6-6H33z', 'M40 44h20v-8H40z', 'M32 36h36l-6-6H38z', 'M47 30h6V16h-6z'].map((d, i) => p(d, i % 2 ? '#c9c4b8' : '#ddd8cc')).join('') + r(45, 67, 10, 11, SLATE),
    '왕궁보석테마 관광지': r(0, 0, 100, 100, '#f8dbe8') + r(0, 78, 100, 22, '#9e3f73') + p('M20 42 34 24h32l14 18-30 38z', '#5fa9c9') + p('M34 24l6 18h20l6-18z', '#a9d8ea') + p('M40 42h20L50 80z', '#83c3dc') + p('M20 42l14-18 6 18z', '#83c3dc') + l('M14 20v10M9 25h10M86 54v8M82 58h8', '#fff', 2.5),
    웅포관광지: r(0, 0, 100, 100, PEACH) + c(74, 28, 12, '#f39a6b') + p('M0 48q30-18 56-4t44-6v24H0z', GREEN) + r(0, 56, 100, 16, WATER) + r(0, 70, 100, 30, WOOD) + p('M14 88 42 48l28 40z', RED) + p('M42 48l28 40h12L50 48z', '#9f3720') + p('M33 88l9-26 9 26z', BROWN),
    은파관광지: r(0, 0, 100, 100, SKY) + r(0, 60, 100, 40, WATER) + l('M0 62q50-34 100 0', RED, 5) + l('M20 52v14M40 45v20M60 45v20M80 52v14', RED, 2.5) + l('M14 100q2-30 14-52M18 74q-8-8-12-16', BROWN, 5) + c(28, 36, 16, '#f8cbdf') + c(12, 48, 12, '#ee9fb4') + c(44, 24, 12, '#ee9fb4') + c(16, 26, 14, '#f8cbdf') + c(62, 78, 2, '#fff') + c(78, 86, 2, '#fff') + c(48, 88, 2, '#fff'),
    금강호관광지: r(0, 0, 100, 100, PEACH) + c(28, 34, 13, '#f39a6b') + r(0, 62, 100, 38, WATER) + p('M0 62q24-14 50-4t50-6v12H0z', SLATE) + l('M44 30q7-9 13 0 6-9 13 0M66 46q5-7 10 0 5-7 10 0M62 16q5-6 9 0 4-6 9 0', '#1c1c1e', 3) + l('M12 100V74M20 100V66M28 100V76', WOOD, 3) + r(18, 60, 4, 13, BROWN, 2) + r(10, 68, 4, 12, BROWN, 2) + r(26, 70, 4, 12, BROWN, 2),
  };
  const scene = name => `<svg class="scene" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENE[name] || SCENE.금마관광지}</svg>`;

  // 업종별 음식 그림
  const steam = l('M42 30c-4-5 4-7 0-13M54 30c-4-5 4-7 0-13', '#3a3230', 3);
  const table = r(0, 0, 100, 100, SKY) + r(0, 62, 100, 38, WOOD) + l('M0 74h100M0 88h100', '#b57c4e', 1.5);
  const bowl = inner => table + inner + p('M20 50h60c0 20-10 32-30 32S20 70 20 50z', CREAM) + l('M20 50h60c0 20-10 32-30 32S20 70 20 50z', '#3a3230', 3);
  const plate = inner => table + '<ellipse cx="50" cy="74" rx="40" ry="11" fill="#fff"/>' + inner;
  const DISH = {
    cup: table + '<ellipse cx="50" cy="76" rx="36" ry="9" fill="#fff"/>' + l('M68 46h6q10 0 8 10-2 10-15 9', '#3a3230', 4) + p('M28 42h42v20q0 14-14 14H42q-14 0-14-14z', CREAM) + l('M28 42h42v20q0 14-14 14H42q-14 0-14-14z', '#3a3230', 4) + steam,
    bread: plate(p('M22 70V54q-8-16 12-18h34q20 2 12 18v16z', '#e0a868') + l('M22 70V54q-8-16 12-18h34q20 2 12 18v16zM40 44v8M52 44v8M64 44v8', '#3a3230', 3)),
    ice: table + p('M28 54h44l-8 28H36z', '#a9d8ea') + c(38, 46, 13, CREAM) + c(62, 46, 13, '#ee9fb4') + c(50, 34, 13, '#fff') + c(50, 19, 4, RED),
    rice: bowl('<ellipse cx="50" cy="48" rx="26" ry="13" fill="#fff"/>' + c(40, 42, 5, RED) + c(60, 42, 5, DEEP) + c(50, 39, 6, '#ffcf5c') + steam),
    noodle: bowl(l('M30 48q5-10 10 0t10 0 10 0 10 0M34 42q5-8 10 0t10 0 10 0', '#f3d9a4', 5) + l('M58 46 78 14M66 47 86 18', BROWN, 3)),
    grill: table + '<ellipse cx="50" cy="68" rx="38" ry="15" fill="#3a3230"/>' + l('M22 62h56M18 69h64M24 76h52', '#8d867c', 2) + p('M28 60q8-8 18-2t14 0l-4 9q-8 4-14-1t-14 2z', RED) + p('M54 70q8-7 18-2l-4 7q-8 2-14 0z', '#e08a68') + steam,
    chicken: plate(p('M30 66q-6-24 18-28 22 0 20 20-4 14-24 14z', '#d98a3d') + l('M66 50l14-12', CREAM, 7) + c(82, 34, 5, CREAM) + c(80, 41, 4, CREAM)),
    pizza: plate(p('M20 44q30-20 60 0L50 80z', '#ffcf5c') + p('M16 46q34-26 68 0l-5 6q-29-20-58 0z', WOOD) + c(42, 52, 5, RED) + c(59, 53, 5, RED) + c(50, 66, 4, RED)),
    burger: plate(p('M24 50q2-20 26-20t26 20z', '#e0a868') + r(22, 50, 56, 6, GREEN, 3) + r(24, 55, 52, 8, '#7a4630', 3) + r(24, 63, 52, 10, '#e0a868', 4)),
    fish: plate(p('M18 60q24-24 48-2l14-12v28L66 62q-24 20-48-2z', '#83b6c9') + c(30, 57, 2.5, '#3a3230') + l('M42 50q6 9 0 18', '#3a3230', 2)),
  };
  const KIND = [[/카페/, 'cup'], [/빵|떡|토스트/, 'bread'], [/아이스/, 'ice'], [/국수|냉면|면 요리|마라|베트남|중국/, 'noodle'], [/돼지|소고기|곱창|족발/, 'grill'], [/치킨|닭/, 'chicken'], [/피자/, 'pizza'], [/버거/, 'burger'], [/회|해산물|복/, 'fish']];
  const dishOf = type => DISH[(KIND.find(([re]) => re.test(type)) || [0, 'rice'])[1]];
  const wrap = inner => `<svg class="scene" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
  const dish = type => wrap(dishOf(type));
  const isCafe = type => /카페|빵|떡|토스트|아이스/.test(type);
  const store = type => wrap(r(0, 0, 100, 100, MINT) + c(86, 14, 8, CREAM) + tree(8, 46, 16) + tree(94, 50, 15) + r(0, 84, 100, 16, GREEN) + r(18, 36, 64, 50, CREAM)
    + r(32, 18, 36, 20, RED, 3) + `<g fill="none" stroke="#fef7ed" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" transform="translate(37 14) scale(.26)">${isCafe(type) ? '<path d="M28 42h42v20q0 14-14 14H42q-14 0-14-14zM70 46h6q8 0 6 9-2 8-13 7M42 32c-4-5 4-7 0-13M56 32c-4-5 4-7 0-13"/>' : ICON.eat}</g>`
    + [0, 1, 2, 3, 4, 5].map(i => p(`M${14 + i * 12} 42h12v10a6 6 0 0 1-12 0z`, i % 2 ? '#fff' : RED)).join('') + r(24, 62, 26, 16, WATER, 1) + l('M24 62h26v16H24z', BROWN, 2) + r(58, 60, 15, 26, BROWN));

  const BUS = '<svg viewBox="0 0 60 44" fill="currentColor" aria-hidden="true"><path d="M6 6h46q3 0 4 4l2 14v12H4V10q0-4 2-4zm3 5v9h9v-9zm13 0v9h9v-9zm13 0v9h9v-9zm12 0 1 9h6l-2-9z" fill-rule="evenodd"/><circle cx="17" cy="37" r="6"/><circle cx="45" cy="37" r="6"/></svg>';
  const FLAG = '<svg viewBox="0 0 60 50" fill="currentColor" aria-hidden="true"><path d="M22 4h4v36h-4zM26 6q10-5 16 0t12 1v17q-8 4-13 0t-15 1z"/><ellipse cx="24" cy="42" rx="13" ry="4" fill="none" stroke="currentColor" stroke-width="3"/></svg>';

  return { stamp, scene, dish, store, BUS, FLAG };
})();
