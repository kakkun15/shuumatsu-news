/* 第七管区 緊急放送網：画面の乗っ取り。
   js/*.js はすべて同じ広さの名前を共有する（index.html の読み込み順に実行）。名前の重複に注意。 */
/* ================= 画面の乗っ取り（操作しなくても自動で終わる） ================= */
const takeEl = $('take'), tc = $('takeCam'), tx2 = tc.getContext('2d');
const take = { busy: false, timers: [], mode: '', t0: 0, frame: 0 };
const canTake = () => prefs.take && !reduced && !take.busy;
function T(ms, fn) { take.timers.push(setTimeout(fn, ms)); }
function takeShow(cls, big, sub, top) {
  takeEl.className = 'take ' + cls; takeEl.hidden = false;
  $('takeBig').textContent = big || ''; $('takeSub').textContent = sub || ''; $('takeTop').textContent = top || '';
}
function takeEnd(text) {
  take.timers.forEach(clearTimeout); take.timers = []; take.busy = false; take.mode = '';
  takeEl.hidden = true; clearInterval(take.frame);
  app.classList.remove('mirror');
  if (text) note(text, 9000);
  if (Math.random() < 0.6) { let p; soon(2500, () => { p = post(uniq(() => R(C.REACT.take)())); }); react('takeRe', null, 6000, () => p); }
  setTimeout(takeAuto, ri(240000, 600000));
}
function takeFrames(fn) { clearInterval(take.frame); fn(); take.frame = setInterval(fn, 90); }
function staticFrame() {
  const im = tx2.createImageData(tc.width, tc.height), p = im.data;
  for (let i = 0; i < p.length; i += 4) { const v = 30 + Math.random() * 120; p[i] = v * 0.92; p[i + 1] = v; p[i + 2] = v * 0.9; p[i + 3] = 255; }
  tx2.putImageData(im, 0, 0);
}
function roomFrame() {                                  // 登録のない室内カメラ：画面を見ている人影を、うしろから
  const e = (Date.now() - take.t0) / 1000, w = tc.width, hgt = tc.height;
  tx2.fillStyle = '#12181a'; tx2.fillRect(0, 0, w, hgt);
  tx2.fillStyle = '#1c2426'; tx2.fillRect(0, hgt - 34, w, 34);
  const gl = tx2.createRadialGradient(120, 56, 4, 120, 56, 90); gl.addColorStop(0, 'rgba(120,190,170,.5)'); gl.addColorStop(1, 'rgba(120,190,170,0)');
  tx2.fillStyle = gl; tx2.fillRect(0, 0, w, hgt);
  tx2.fillStyle = '#9fd6c4'; tx2.fillRect(96, 40, 48, 30); tx2.fillStyle = '#0d1414'; tx2.fillRect(99, 43, 42, 24);   // この受信機
  tx2.fillStyle = '#030505';                               // 座っている人（あなた）
  tx2.beginPath(); tx2.ellipse(120, 78, 9, 10, 0, 0, 7); tx2.fill(); tx2.beginPath(); tx2.moveTo(98, hgt); tx2.lineTo(102, 94); tx2.quadraticCurveTo(120, 84, 138, 94); tx2.lineTo(142, hgt); tx2.fill();
  if (e > 2.5) {                                           // うしろに、もうひとり。少しずつ近づく
    const k = Math.min(1, (e - 2.5) / 5), x = 196 - k * 44, s = 0.8 + k * 0.7;
    tx2.globalAlpha = Math.min(1, (e - 2.5) / 1.5);
    tx2.beginPath(); tx2.ellipse(x, hgt - 62 * s, 8 * s, 10 * s, 0, 0, 7); tx2.fill(); tx2.beginPath(); tx2.moveTo(x - 20 * s, hgt); tx2.lineTo(x - 16 * s, hgt - 46 * s); tx2.quadraticCurveTo(x, hgt - 56 * s, x + 16 * s, hgt - 46 * s); tx2.lineTo(x + 20 * s, hgt); tx2.fill();
    tx2.globalAlpha = 1;
  }
  grain(tx2, w, hgt, 40, true);
}
/* 音を鳴らせるときだけ鳴らす（よその家・配給所のカメラ用） */
function camSound(fn) { if (ac && G && ac.state === 'running' && !unseen()) { try { fn(ac.currentTime + 0.02); } catch (e) {} } }

/* よその家のカメラ：知らない人の住戸。棚の上の物が、ひとりでに落ちる */
function houseFrame() {
  const e = (Date.now() - take.t0) / 1000, w = tc.width, hgt = tc.height, v = take.v;
  tx2.fillStyle = '#0e1211'; tx2.fillRect(0, 0, w, hgt);
  tx2.fillStyle = '#161b19'; tx2.fillRect(0, 96, w, hgt - 96);                       // 床
  tx2.fillStyle = '#232c28'; tx2.fillRect(20, 20, 42, 34);                            // 窓（外の薄明かり）
  tx2.fillStyle = '#0e1211'; tx2.fillRect(40, 20, 2, 34); tx2.fillRect(20, 36, 42, 2);
  tx2.fillStyle = '#1a201e'; tx2.fillRect(178, 30, 34, 66);                           // 奥の扉
  if (v.door && e > v.fall + 2.2) {                                                    // 落ちたあと、扉が少しずつ開く
    const k = Math.min(1, (e - v.fall - 2.2) / 3.5); tx2.fillStyle = '#020303'; tx2.fillRect(180, 31, 2 + k * 9, 64);
  }
  tx2.fillStyle = '#2b322f'; tx2.fillRect(86, 54, 62, 3);                             // 棚
  tx2.fillStyle = '#4d5551'; tx2.fillRect(92, 45, 6, 9); tx2.fillRect(104, 41, 5, 13); tx2.fillRect(114, 48, 10, 6);
  if (v.sleeper) {                                                                     // 床で眠っている人。最後まで動かない
    tx2.fillStyle = '#1f2523'; tx2.fillRect(24, 110, 74, 10);
    tx2.fillStyle = '#070909'; tx2.beginPath(); tx2.ellipse(62, 110, 28, 6, 0, 0, 7); tx2.fill();
    tx2.beginPath(); tx2.ellipse(32, 108, 6, 5, 0, 0, 7); tx2.fill();
  }
  if (v.kettle) {                                                                      // コンロのやかん：誰も止めない
    tx2.fillStyle = '#20262a'; tx2.fillRect(120, 82, 52, 14);                         // コンロ台
    const on = e < v.off;
    if (on) for (let i = 0; i < 5; i++) { tx2.fillStyle = Math.random() < 0.5 ? '#3d6fb8' : '#5c8fd6'; tx2.fillRect(132 + i * 6, 79 - Math.random() * 3, 3, 3); }   // 青い火
    tx2.fillStyle = '#6f7774'; tx2.beginPath(); tx2.ellipse(146, 72, 15, 9, 0, 0, 7); tx2.fill();                     // やかん
    tx2.fillRect(158, 66, 10, 3); tx2.fillStyle = '#4e5552'; tx2.fillRect(140, 60, 12, 3);
    if (on && e > 1.5) {                                                                 // 湯気：だんだん激しく
      const k = Math.min(1, (e - 1.5) / (v.off - 1.5));
      tx2.fillStyle = `rgba(200,210,205,${0.15 + 0.35 * k})`;
      for (let i = 0; i < 3 + k * 9; i++) { const a = (e * 2 + i * 0.37) % 1; tx2.beginPath(); tx2.arc(170 + a * 20 + Math.sin(e * 5 + i) * 3, 64 - a * 34, 2 + a * 5 * (0.5 + k), 0, 7); tx2.fill(); }
    }
  }
  let x = 140, y = 48, lying = false;                                                  // 落ちるコップ
  if (e < v.fall && e > v.fall - 1.4) x += Math.sin(e * 40) * 0.8 * (1 - (v.fall - e) / 1.4);   // 落ちる直前、小さく揺れる
  if (e >= v.fall) {
    const tt = e - v.fall; x += Math.min(tt, 0.4) * 22; y = Math.min(102, 48 + 0.5 * 520 * tt * tt);
    if (y >= 102) { lying = true; x += Math.min(14, (tt - 0.42) * 10); if (!v.landed) { v.landed = true; camSound(t => { thud(t, 0.35); noiseHit(t + 0.01, G.master, { len: 0.12, vol: 0.18, bp: 2400, q: 2 }); noiseHit(t + 0.16, G.master, { len: 0.05, vol: 0.08, bp: 2800, q: 3 }); }); } }
  }
  if (v.kettle) x = -99;                                                               // やかんの回は、コップは出さない
  tx2.fillStyle = '#7d8580';
  if (lying) tx2.fillRect(x, y + 1, 9, 5); else tx2.fillRect(x, y, 6, 7);
  if (Math.floor(e * 2) % 2) { tx2.fillStyle = '#b33'; tx2.fillRect(w - 12, 6, 4, 4); }   // 録画中の印
  grain(tx2, w, hgt, 44, true);
}

/* やかんの音：ガスのしゅーっという音と、笛のピーッ。笛はどんどん高く大きくなり、限界の手前で、ぷつっと止まる。
   火を止めた人は映らない */
function kettleSound(t, sec) {
  const end = t + sec, nodes = [];
  const gs = ac.createBufferSource(), gf = ac.createBiquadFilter(), gg = ac.createGain();             // ガス
  gs.buffer = G.white; gs.loop = true; gf.type = 'bandpass'; gf.frequency.value = 5200; gf.Q.value = 0.6;
  gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(0.05, t + 0.4); gg.gain.setValueAtTime(0.05, end); gg.gain.linearRampToValueAtTime(0.0001, end + 0.02);
  gs.connect(gf); gf.connect(gg); gg.connect(G.master); gs.start(t); gs.stop(end + 0.1); nodes.push(gs);
  const w0 = t + 2.5, o = ac.createOscillator(), o2 = ac.createOscillator(), wg = ac.createGain(), vib = ac.createOscillator(), vd = ac.createGain();
  o.type = 'sine'; o2.type = 'sine';
  o.frequency.setValueAtTime(1150, w0); o.frequency.exponentialRampToValueAtTime(2600, end);         // どんどん上がる
  o2.frequency.setValueAtTime(1150 * 2.01, w0); o2.frequency.exponentialRampToValueAtTime(2600 * 2.01, end);
  vib.frequency.value = 6.5; vd.gain.value = 18; vib.connect(vd); vd.connect(o.frequency); vd.connect(o2.frequency);   // 笛のゆらぎ
  const g2 = ac.createGain(); g2.gain.value = 0.18; o2.connect(g2); g2.connect(wg); o.connect(wg);
  wg.gain.setValueAtTime(0.0001, w0); wg.gain.linearRampToValueAtTime(0.015, w0 + 1.2);              // 最初は弱く、かすれて
  for (let x = w0 + 1.2; x < end - 0.2; x += 0.35) wg.gain.linearRampToValueAtTime(Math.min(0.2, 0.015 + 0.19 * Math.pow((x - w0) / (end - w0), 1.6)) * (0.85 + Math.random() * 0.3), x);
  wg.gain.setValueAtTime(wg.gain.value || 0.2, end - 0.01); wg.gain.linearRampToValueAtTime(0.0001, end + 0.015);   // ぷつっ
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
  wg.connect(hp); hp.connect(G.master); hp.connect(G.conv);
  [o, o2, vib].forEach(n => { n.start(w0); n.stop(end + 0.1); nodes.push(n); });
  noiseHit(end, G.master, { len: 0.06, vol: 0.12, bp: 1500, q: 2 });                                // つまみを回す、かちっ
  return nodes;
}

/* 配給所のカメラ：受取台を真上から。知らない誰かが、配給の包みを開ける。
   中身はカビ・液体・ぐちょぐちょした何かのどれか（重なることもある）。毒かどうかは分からないまま、映像が途切れる */
function breadFrame() {
  const e = (Date.now() - take.t0) / 1000, w = tc.width, hgt = tc.height, v = take.v, rnd = mulberry(v.seed);
  tx2.fillStyle = '#121513'; tx2.fillRect(0, 0, w, hgt);
  tx2.fillStyle = '#2a2925'; tx2.fillRect(18, 26, 204, 109);                          // 受取台
  tx2.fillStyle = '#34322d'; for (let i = 0; i < 9; i++) tx2.fillRect(18, 34 + i * 12, 204, 1);
  const cx = 120, cy = 72, open = Math.max(0, Math.min(1, (e - 2.2) / 2.2)), k = Math.max(0, Math.min(1, (e - 3) / 4));
  if (open > 0.3) {                                                                    // 中身（パン）
    tx2.fillStyle = '#a07e4e'; tx2.fillRect(cx - 27, cy - 14, 54, 28);
    tx2.fillStyle = '#8a6a3f'; tx2.fillRect(cx - 27, cy + 9, 54, 5); tx2.fillRect(cx - 27, cy - 14, 3, 28);
    if (v.goo) {                                                                       // 割れ目の中に、ぐちょぐちょした何か。かすかに脈打つ
      const pu = 1 + Math.sin(e * 3.1) * 0.1;
      tx2.fillStyle = '#3b2a2a'; tx2.beginPath(); tx2.ellipse(cx - 2, cy - 1, 17 * pu, 8 * pu, 0.15, 0, 7); tx2.fill();
      tx2.fillStyle = '#5e3f38'; tx2.beginPath(); tx2.ellipse(cx - 6, cy - 2, 7 * pu, 3.5 * pu, 0, 0, 7); tx2.fill();
      tx2.fillStyle = '#4a3631'; tx2.beginPath(); tx2.ellipse(cx + 7, cy + 2, 5 * pu, 3 * pu, 0.5, 0, 7); tx2.fill();
      tx2.fillStyle = 'rgba(215,205,185,.5)'; tx2.fillRect(cx - 4, cy - 4, 3, 1); tx2.fillRect(cx + 6, cy, 2, 1);   // ぬめりの照り返し
    }
    if (v.mold) {                                                                      // カビが、見ているうちに増える
      for (let i = 0; i < 26; i++) {
        const mx = cx - 25 + rnd() * 50, my = cy - 12 + rnd() * 24, r = (1 + rnd() * 3.2) * (0.35 + k * 0.9);
        tx2.fillStyle = rnd() < 0.5 ? '#56664a' : '#c3c9b0'; tx2.beginPath(); tx2.arc(mx, my, r, 0, 7); tx2.fill();
      }
    }
  }
  const flap = open * 22;                                                              // 包み紙が左右に開く
  tx2.fillStyle = '#857b6a'; tx2.fillRect(cx - 31 - flap, cy - 17, 31, 34); tx2.fillRect(cx + flap, cy - 17, 31, 34);
  tx2.fillStyle = '#6f6656'; tx2.fillRect(cx - 1 - flap, cy - 17, 1, 34); tx2.fillRect(cx + flap, cy - 17, 1, 34);
  if (v.liquid && open > 0.3) {                                                        // 包み紙の上にまで、濁った液体がにじみ出て、台に垂れる
    tx2.fillStyle = 'rgba(70,64,24,.9)'; tx2.beginPath(); tx2.ellipse(cx + 10, cy + 8, 12 + k * 30, 5 + k * 12, 0.15, 0, 7); tx2.fill();
    tx2.fillStyle = 'rgba(52,48,18,.95)'; tx2.fillRect(cx + 12, cy + 14, 3, 6 + k * 22); tx2.fillRect(cx + 26, cy + 12, 2, 4 + k * 14);
    tx2.fillStyle = 'rgba(210,210,170,.45)'; tx2.fillRect(cx + 2 + k * 8, cy + 5, 7, 1); tx2.fillRect(cx + 20, cy + 10, 4, 1);
  }
  const reach = Math.min(1, e / 1.6), stop = e > 4.6 && e < 7.2;                       // 手：下の両端から伸びてきて、紙の端をつまむ
  let lift = 0; if (e > 7.2) lift = Math.min(1, (e - 7.2) / 1.2) * (v.drop ? -0.4 : 1);
  const shake = stop ? Math.sin(e * 9) * 0.7 : 0;                                      // 止まっているあいだ、手が小さく震える
  [[-1, 0], [1, lift]].forEach(([sd, up]) => {
    const gx = cx + sd * (31 + flap) - sd * 4, gy = hgt + 30 - reach * (hgt + 30 - cy) - up * 34 + shake;   // 指先の位置
    const bx = cx + sd * 86, by = hgt + 10;                                            // 腕の付け根（画面の外）
    tx2.fillStyle = '#8b7a6c';
    tx2.beginPath(); tx2.moveTo(bx - 9, by); tx2.lineTo(bx + 9, by); tx2.lineTo(gx + sd * 10 + 6, gy + 14); tx2.lineTo(gx + sd * 10 - 6, gy + 14); tx2.fill();
    tx2.fillStyle = '#a3907f'; tx2.beginPath(); tx2.ellipse(gx + sd * 9, gy + 8, 8, 10, sd * -0.4, 0, 7); tx2.fill();   // 手のひら
    for (let f = 0; f < 4; f++) tx2.fillRect(gx - (sd > 0 ? 0 : 4), gy - 3 + f * 4, 5, 3);                              // 指
  });
  if (!v.rustled && open > 0.05) { v.rustled = true; camSound(t => { for (let i = 0; i < 6; i++) noiseHit(t + i * 0.28 + Math.random() * 0.15, G.master, { len: 0.12, atk: 0.02, vol: 0.12, bp: 3400, q: 1.2 }); }); }
  if (!v.wet && (v.goo || v.liquid) && e > 3.4) { v.wet = true; camSound(t => { noiseHit(t, G.master, { len: 0.25, atk: 0.03, vol: 0.2, bp: 420, q: 3 }); noiseHit(t + 0.3, G.master, { len: 0.18, atk: 0.02, vol: 0.12, bp: 600, q: 4 }); }); }
  tx2.fillStyle = '#d8d2c0'; tx2.font = '8px monospace'; tx2.fillText(v.stamp, 6, 12);
  grain(tx2, w, hgt, 40, true);
}

const SCENES = {
  signal() {                                            // 不明信号の割り込み
    const lines = draw1(C.TAKE.signal)(), sec = 3 + lines.length * 1.2;
    takeShow('feed'); takeFrames(staticFrame); sfx('static', 0.8);
    T(800, () => { clearInterval(take.frame); takeShow('', ''); });
    lines.forEach((l, i) => T(1000 + i * 1200, () => { $('takeBig').textContent = lines.slice(0, i + 1).join('\n'); sfx('tick'); }));
    T(1000 + lines.length * 1200 + 2400, () => { takeShow('feed'); takeFrames(staticFrame); sfx('static', 0.4); });
    T(1000 + lines.length * 1200 + 2800, () => takeEnd(C.TAKE.note(Math.round(sec + 1))));
  },
  pink() {                                              // 親切な声による全画面のお知らせ
    const [a, b] = draw1(C.TAKE.pink)();
    takeShow('pink', a, ''); sfx('bells');
    T(2200, () => { $('takeSub').textContent = b; });
    T(9500, () => { takeShow('', ''); });
    T(9800, () => takeEnd('先ほどの全画面表示は、当局のものではありません。指示に従わないでください。'));
  },
  crash() {                                             // 受信機の異常終了と再起動
    const lines = draw1(C.TAKE.crash)();
    takeShow('term', ''); sfx('static', 0.3);
    lines.forEach((l, i) => T(500 + i * 950, () => { $('takeBig').textContent = lines.slice(0, i + 1).join('\n') + ' _'; sfx('tick'); }));
    T(500 + lines.length * 950 + 1200, () => takeShow('', ''));
    T(500 + lines.length * 950 + 1700, () => takeEnd('受信機は再起動しました。再起動中の表示内容について、当局は関知しません。'));
  },
  count() {                                             // 目的の分からないカウントダウン
    const n = ri(8, 14);
    takeShow('count', `00:${pad(n)}`);
    for (let i = 1; i <= n; i++) T(i * 1000, () => { $('takeBig').textContent = `00:${pad(n - i)}`; sfx('tick'); });
    T(n * 1000 + 2600, () => takeEnd(draw1(C.TAKE.countEnd)));
  },
  room() {                                              // 登録のない室内カメラの映像
    take.t0 = Date.now(); takeShow('feed', '', '', draw1(C.TAKE.room)); takeFrames(roomFrame); sfx('static', 0.3);
    T(8200, () => { takeFrames(staticFrame); sfx('static', 0.5); });
    T(8700, () => takeEnd('CAM-00 の映像は確認できなくなりました。設置場所は分かっていません。'));
  },
  house() {                                             // よその家のカメラ：知らない人の住戸で、物が落ちる
    const kettle = Math.random() < 0.4, off = 13 + Math.random() * 6;                  // 4回に1回くらいは、やかんの回
    take.t0 = Date.now(); take.v = { kettle, off: kettle ? off : 0, fall: kettle ? 999 : 2.6 + Math.random() * 3, sleeper: Math.random() < 0.5, door: !kettle && Math.random() < 0.35, landed: false };
    takeShow('feed', '', '', draw1(C.TAKE.house).replace('{n}', ri(2, 40))); takeFrames(houseFrame); sfx('static', 0.3);
    if (kettle) camSound(t => { kettleSound(t, off); });
    const end = kettle ? (off + 2.5) * 1000 : (take.v.fall + (take.v.door ? 7 : 4.5)) * 1000;
    T(end, () => { takeFrames(staticFrame); sfx('static', 0.5); });
    T(end + 500, () => takeEnd(draw1(kettle ? C.TAKE.kettleEnd : C.TAKE.houseEnd)));
  },
  bread() {                                             // 配給所のカメラ：知らない誰かが包みを開ける。中身が何かおかしい
    const x = Math.random(), t = new Date(Date.now() - ri(2, 9) * 3600e3);
    take.t0 = Date.now(); take.v = { seed: ri(1, 1e9), mold: x < 0.45 || Math.random() < 0.25, liquid: x >= 0.45 && x < 0.75 || Math.random() < 0.2, goo: x >= 0.75 || Math.random() < 0.2, drop: Math.random() < 0.3, stamp: `${hhmm(t)}:${String(ri(0, 59)).padStart(2, '0')}` };
    takeShow('feed', '', '', draw1(C.TAKE.bread).replace('{n}', ri(2, 40))); takeFrames(breadFrame); sfx('static', 0.3);
    const cut = ri(7600, 8600);                                                        // 口に運ぶ前か、運んだ直後に途切れる
    T(cut, () => { takeFrames(staticFrame); sfx('static', 0.5); });
    T(cut + 500, () => takeEnd(draw1(C.TAKE.breadEnd).replace('{n}', ri(80, 900))));
  },
  doorfull() {                                          // 来訪者が映像を占有する
    for (let i = 0; i < 6 && (!door.v || NOFACE.includes(door.v.fig)); i++) { if (door.v) { door.v = null; } doorRing(); }
    const v = door.v, said = v.said.startsWith('（') ? '開けて' : v.said;
    takeShow('feed', '', '', `${$('doorCam').textContent}　応答禁止`);
    takeFrames(() => { tx2.imageSmoothingEnabled = false; tx2.drawImage(cam, 0, 0, tc.width, tc.height); });
    sfx('knock');
    T(1500, () => { $('takeSub').textContent = `「${said}」`; });
    T(3600, () => { door.forceFace = Date.now() + 2600; $('takeSub').textContent = `「${said}」\n「${said}」`; sfx('knock'); });
    T(5200, () => { $('takeSub').textContent = `「${said}」\n「${said}」\n「見えてるんでしょう」`; });
    T(7000, () => { takeFrames(staticFrame); sfx('static', 0.4); });
    T(7400, () => takeEnd('インターホンの映像を通常表示に戻しました。来訪者は、まだ扉の前にいます。'));
  },
  wallfull() {                                          // 壁外カメラが全画面に。人影が壁の下まで来ている
    outTrigger('walkers', { near: 0.95, dur: 14, quiet: true });
    takeShow('feed', '', '', `CAM-W ${DIR[out.dir]}　動体検知`);
    takeFrames(() => { tx2.imageSmoothingEnabled = false; tx2.drawImage(oc, 0, 0); });
    T(1800, () => { $('takeSub').textContent = '壁の真下に、複数の反応。'; });
    T(4200, () => { $('takeSub').textContent = '壁の真下に、複数の反応。\n全員が、このカメラを見ています。'; sfx('tick'); });
    T(7600, () => { takeFrames(staticFrame); sfx('static', 0.4); });
    T(8000, () => takeEnd('壁外カメラの全画面表示を解除しました。壁の下の反応は、数えられていません。'));
  },
  evac() {                                              // 当局のものではない退去表示
    const [a, b] = draw1(C.TAKE.evac);
    takeShow('red', a, b.replace('{n}', ri(2, 40))); sfx('klaxon');
    T(6000, () => takeShow('', ''));
    T(6400, () => takeEnd(draw1(C.TAKE.evacEnd)));
  },
  mirror() {                                            // 表示が左右逆になる
    take.busy = true; app.classList.add('mirror'); note('表示系統の異常：左右が入れ替わっています', 5200); sfx('static', 0.3);
    T(5200, () => takeEnd('表示は元に戻りました。逆になっていたのがどちらだったのかは、確認できていません。'));
  }
};
const SCENE_IDS = Object.keys(SCENES);
function takeover(id) {
  if (take.busy) return;
  take.busy = true; duckMusic(12);
  SCENES[id || draw1(SCENE_IDS)]();
}
function takeAuto() { if (canTake()) takeover(); else setTimeout(takeAuto, 60000); }
