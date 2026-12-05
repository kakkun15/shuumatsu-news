/* 第七管区 緊急放送網：遠くの物音（まれに鳴る）。
   オンボロ飛行機・遠くの銃声・壁越しの咳・くしゃみ・えずき・ドア越しの息・壁越しのもみ合い。
   録音は使わず、すべてその場で合成する。人の音は、音程のある声を合成しない（ゲームのゾンビの声に聞こえるため）。息と喉のノイズだけで作り、壁やドアの向こうでこもらせて鳴らす。
   銃声は映画の効果音ではなく、遠くで聞く実際の音に寄せる：乾いた「パン」が一瞬、低音はほとんどなく、建物に跳ね返ったこだまが長く尾を引く。
   いつ・何が鳴るかは読めないようにする（gapMs は js/ambience.js。同じ種類を続けない）。
   js/*.js はすべて同じ広さの名前を共有する（index.html の読み込み順に実行）。名前の重複に注意。 */
const distant = { timer: 0, last: '', test: 0 };
const DISTANT_KINDS = [['plane', 2], ['shots', 3], ['cough', 2], ['sneeze', 1.5], ['retch', 1], ['breath', 1], ['scuffle', 1.5]];

/* 出口：こもらせる（cut Hz）→ 左右の位置 → 本体と残響へ */
function distantOut(cut, pan, wet) {
  const lp = ac.createBiquadFilter(), g = ac.createGain(), sg = ac.createGain(), out = { in: lp, lp, g, pan: null };
  lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = 0.4;
  lp.connect(g);
  let tail = g;
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; out.pan = p; }
  sg.gain.value = wet; tail.connect(G.master); tail.connect(sg); sg.connect(G.conv);
  return out;
}
const between = (a, b) => a + Math.random() * (b - a);

/* ノイズの小さな塊（銃声・物音・息の材料） */
function noiseHit(t, dest, { len, atk = 0.001, vol, hp = 0, bp = 0, q = 0.8 }) {
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = G.white; s.loop = true;
  let node = s;
  if (hp) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; node.connect(f); node = f; }
  if (bp) { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = bp; f.Q.value = q; node.connect(f); node = f; }
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + atk + len);
  node.connect(g); g.connect(dest);
  s.start(t, Math.random()); s.stop(t + atk + len + 0.05);
}
function lowThump(t, dest, f0, vol, len = 0.18) {        // 体や物が壁に当たる、鈍い音
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + 0.05);
  noiseHit(t, dest, { len: 0.06, vol: vol * 0.5, bp: 300, q: 0.6 });
}

/* 喉のがらがら：息のノイズを、細かく震わせる（えずき・咳の尾・うなり）。声の高さ（音程）は作らない。
   音程のある「声」を合成すると、ゲームのゾンビの声に聞こえてしまうため */
function throatRattle(t, dest, { len, bp, q = 2, rate, vol, atk = 0.05 }) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), am = ac.createGain(), env = ac.createGain();
  const o = ac.createOscillator(), od = ac.createGain();
  s.buffer = G.white; s.loop = true; f.type = 'bandpass'; f.frequency.value = bp; f.Q.value = q;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(rate, t);
  for (let x = 0.04; x < len; x += 0.04) o.frequency.linearRampToValueAtTime(rate * between(0.75, 1.25), t + x);   // 震えも不規則に
  od.gain.value = 0.5; am.gain.value = 0.5; o.connect(od); od.connect(am.gain);
  env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(vol, t + atk);
  env.gain.setValueAtTime(vol * between(0.6, 1), t + len * 0.6); env.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f); f.connect(am); am.connect(env); env.connect(dest);
  s.start(t, Math.random()); s.stop(t + len + 0.05); o.start(t); o.stop(t + len + 0.05);
}

/* ---- 遠くの銃声 ---- */
function shot(t, dest, d) {
  noiseHit(t, dest, { len: 0.025 + 0.03 * d, vol: 0.55, hp: 350 });            // 乾いた「パン」
  noiseHit(t + 0.002, dest, { len: 0.09, vol: 0.12, bp: 900, q: 0.5 });
  const echoes = ri(3, 6);                                                      // 建物に跳ね返るこだま。だんだん鈍く、弱く
  let at = t + between(0.12, 0.35);
  for (let i = 0; i < echoes; i++) {
    noiseHit(at, dest, { len: between(0.1, 0.25) + i * 0.05, atk: between(0.006, 0.02), vol: 0.16 * Math.pow(0.62, i) * between(0.6, 1.2), bp: 1100 - i * 120, q: 0.5 });
    at += between(0.1, 0.45);
  }
}
function distantShots(t) {
  const d = between(0.4, 1), out = distantOut(3600 - 2200 * d, between(-0.8, 0.8), 0.5 + 0.6 * d);
  out.g.gain.value = 0.9 - 0.45 * d;
  const x = Math.random();
  if (x < 0.4) shot(t, out.in, d);                                              // 1発だけ
  else if (x < 0.8) { let at = t; for (let i = ri(2, 3); i > 0; i--) { shot(at, out.in, d); at += between(0.25, 1.6); } }   // 間のばらばらな2〜3発
  else if (x < 0.9) { let at = t; for (let i = ri(5, 9); i > 0; i--) { shot(at, out.in, d); at += between(0.085, 0.13); } } // 連射
  else {                                                                       // 1発。しばらくして、別の方角からもう1発
    shot(t, out.in, d);
    const o2 = distantOut(1800, between(-0.9, 0.9), 1); o2.g.gain.value = 0.4; shot(t + between(7, 15), o2.in, 1);
  }
}

/* ---- オンボロ飛行機：遠くから来て、真上をかすめずに通り過ぎる。ときどきエンジンがせき込む ---- */
function distantPlane(t) {
  const D = between(28, 44), f0 = between(44, 58), dir = Math.random() < 0.5 ? 1 : -1, N = 64;
  const out = distantOut(800, -0.85 * dir, 0.7), env = ac.createGain(), sput = ac.createGain();
  const bell = new Float32Array(N), pan = new Float32Array(N), cut = new Float32Array(N), dop = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1), c = Math.exp(-Math.pow((k - 0.5) / 0.2, 2));
    bell[i] = 0.0001 + 0.3 * c; pan[i] = (k * 1.7 - 0.85) * dir; cut[i] = 700 + 2600 * c;
    dop[i] = 1.05 - 0.1 / (1 + Math.exp(-(k - 0.5) * 12));                     // 近づくときは高く、離れると低く
  }
  env.gain.setValueCurveAtTime(bell, t, D);
  out.lp.frequency.setValueCurveAtTime(cut, t, D);
  if (out.pan) out.pan.pan.setValueCurveAtTime(pan, t, D);
  [[1, 'sawtooth', 0.6], [1.023, 'sawtooth', 0.45], [2, 'square', 0.12]].forEach(([m, type, a]) => {   // 2つのエンジンが少しずれて唸る
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; g.gain.value = a;
    o.frequency.setValueCurveAtTime(dop.map(v => v * f0 * m), t, D);
    o.connect(g); g.connect(sput); o.start(t); o.stop(t + D + 0.1);
  });
  const blade = ac.createOscillator(), bg = ac.createGain(), am = ac.createGain();   // プロペラの羽が空気を叩く脈
  blade.frequency.setValueCurveAtTime(dop.map(v => v * f0 * 1.5), t, D); bg.gain.value = 0.35; am.gain.value = 0.65;
  blade.connect(bg); bg.connect(am.gain); sput.connect(am); am.connect(env);
  blade.start(t); blade.stop(t + D + 0.1);
  const w = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain();   // 風切り
  w.buffer = G.white; w.loop = true; wf.type = 'bandpass'; wf.frequency.value = 1200; wf.Q.value = 0.5; wg.gain.value = 0.35;
  w.connect(wf); wf.connect(wg); wg.connect(env); w.start(t); w.stop(t + D + 0.1);
  for (let i = ri(2, 6); i > 0; i--) {                                         // せき込む：一瞬止まりかけて、また回る
    const at = t + D * between(0.2, 0.8), len = between(0.12, 0.45);
    sput.gain.setValueAtTime(1, at); sput.gain.linearRampToValueAtTime(between(0.05, 0.3), at + 0.04);
    sput.gain.setValueAtTime(between(0.05, 0.3), at + len); sput.gain.linearRampToValueAtTime(1, at + len + 0.08);
    if (Math.random() < 0.5) noiseHit(at + len, env, { len: 0.05, vol: 0.18, bp: 200 });   // パン、という逆火
  }
  env.connect(out.in);
}

/* ---- 壁越しの人 ---- */
function distantCough(t) {                               // 咳：破裂するような息 → がらがらした尾
  const out = distantOut(between(520, 800), between(-0.6, 0.6), 0.25);
  let at = t;
  for (let i = ri(1, 4); i > 0; i--) {
    noiseHit(at, out.in, { len: between(0.06, 0.12), atk: 0.004, vol: 0.9, bp: between(600, 900), q: 0.7 });
    throatRattle(at + 0.04, out.in, { len: between(0.12, 0.28), bp: between(350, 550), rate: between(35, 60), vol: 0.45, atk: 0.01 });
    at += between(0.28, 0.6);
  }
  if (Math.random() < 0.3) distantCough.again = setTimeout(() => { if (ac && !unseen()) distantCough(ac.currentTime + 0.05); }, ri(6000, 14000));
}
function distantSneeze(t) {                              // くしゃみ：吸い込む息が2〜3回つっかえて、「ぶしゅっ」。鼻をすする
  const out = distantOut(between(1400, 2200), between(-0.5, 0.5), 0.2);
  let at = t;
  for (let i = ri(2, 3), k = 0; i > 0; i--, k++) {
    const len = between(0.25, 0.45) - k * 0.05;
    noiseHit(at, out.in, { len: 0.1, atk: len, vol: 0.12 + k * 0.08, bp: 900 + k * 350, q: 1.4 });
    at += len + between(0.15, 0.4);
  }
  at += between(0.05, 0.35);
  noiseHit(at, out.in, { len: between(0.18, 0.3), atk: 0.004, vol: 0.9, hp: 1800 });   // しゅっ
  noiseHit(at, out.in, { len: 0.12, atk: 0.004, vol: 0.7, bp: 500, q: 0.8 });          // ぶっ
  if (Math.random() < 0.6) for (let i = ri(1, 2); i > 0; i--) { at += between(0.7, 1.6); noiseHit(at, out.in, { len: 0.12, atk: 0.06, vol: 0.18, bp: 2600, q: 2 }); }
  if (Math.random() < 0.25) setTimeout(() => { if (ac && !unseen()) distantSneeze(ac.currentTime + 0.05); }, ri(2500, 5000));   // 続けてもう1回
}
function distantRetch(t) {                               // 壁越しにえずく：喉が何度か詰まり、吐き出す音、荒い息
  const out = distantOut(between(650, 950), between(-0.5, 0.5), 0.3);
  let at = t;
  for (let i = ri(2, 4); i > 0; i--) {
    const len = between(0.25, 0.6);
    throatRattle(at, out.in, { len, bp: between(280, 420), q: 2.5, rate: between(22, 38), vol: between(0.4, 0.7), atk: between(0.05, 0.15) });
    at += len + between(0.5, 1.4);
  }
  const len = between(0.6, 1.1);                          // 吐き出す
  throatRattle(at, out.in, { len, bp: 380, q: 1.2, rate: between(9, 16), vol: 0.8, atk: 0.03 });
  noiseHit(at + 0.05, out.in, { len: len * 0.8, atk: 0.02, vol: 0.35, bp: 900, q: 0.6 });
  for (let k = 0; k < 6; k++) noiseHit(at + len * 0.5 + between(0, 0.5), out.in, { len: between(0.02, 0.06), vol: between(0.1, 0.3), bp: between(1200, 2600), q: 3 });   // 床に落ちる水気
  at += len + between(0.8, 1.5);
  for (let i = ri(2, 4); i > 0; i--) { noiseHit(at, out.in, { len: 0.35, atk: 0.25, vol: 0.2, bp: 800, q: 0.9 }); at += between(0.7, 1.1); }   // 荒い息
  if (Math.random() < 0.4) distantCough(at + 0.3);
}
function distantBreath(t) {                              // ドアのすぐ向こう：乱れた息。だんだん速くなり、急に止まる
  const out = distantOut(1100, between(-0.3, 0.3), 0.15);
  let at = t, sp = 1;
  for (let i = ri(4, 8); i > 0; i--) {
    const inn = between(0.6, 1.0) * sp, ex = between(0.8, 1.3) * sp;
    noiseHit(at, out.in, { len: inn, atk: inn * 0.6, vol: 0.22, bp: between(1100, 1500), q: 0.9 });
    noiseHit(at + inn + 0.1, out.in, { len: ex, atk: 0.08, vol: 0.3, bp: between(650, 900), q: 0.8 });
    at += inn + ex + between(0.15, 0.6) * sp; sp *= between(0.82, 0.95);
  }
}
function distantScuffle(t) {                             // 壁越しのもみ合い：ぶつかる音・引きずる音・短い怒鳴り声。最後はぷつっと静かになる
  const out = distantOut(between(380, 500), between(-0.5, 0.5), 0.3), len = between(3, 8);
  out.g.gain.value = 0.55;                                // ぶつかる音が飛び抜けないように
  let at = t;
  while (at < t + len) {
    const x = Math.random();
    if (x < 0.45) lowThump(at, out.in, between(60, 95), between(0.28, 0.6), between(0.12, 0.25));
    else if (x < 0.65) noiseHit(at, out.in, { len: between(0.3, 0.9), atk: between(0.1, 0.3), vol: 0.3, bp: 350, q: 0.7 });   // 引きずる
    else if (x < 0.85) throatRattle(at, out.in, { len: between(0.2, 0.4), bp: between(400, 600), q: 1.5, rate: between(30, 50), vol: between(0.4, 0.7), atk: 0.02 });   // 力んだうめき（息だけ）
    else noiseHit(at, out.in, { len: 0.2, vol: 0.4, bp: 1800, q: 1.5 });         // 何かが倒れる
    at += between(0.12, 0.9);
  }
  if (Math.random() < 0.5) lowThump(at + between(0.3, 1), out.in, 55, 0.7, 0.3);    // 最後の1回
}

const DISTANT_PLAY = { plane: distantPlane, shots: distantShots, cough: distantCough, sneeze: distantSneeze, retch: distantRetch, breath: distantBreath, scuffle: distantScuffle };
function distantPlay(kind) {
  if (!ac || !G || unseen() || ac.state !== 'running') return false;
  try { DISTANT_PLAY[kind](ac.currentTime + 0.05); distant.last = kind; return true; } catch (e) { return false; }
}
function distantPick() {                                 // 重みつきで選ぶ。直前と同じ種類は選ばない
  const list = DISTANT_KINDS.filter(([k]) => k !== distant.last), sum = list.reduce((a, [, w]) => a + w, 0);
  let x = Math.random() * sum;
  for (const [k, w] of list) { if ((x -= w) < 0) return k; }
  return list[0][0];
}
/* 平均4分ほど。ただし30秒後のこともあれば、15分黙ることもある */
function distantLoop() {
  if (prefs.distant && !take.busy) distantPlay(distantPick());
  distant.timer = setTimeout(distantLoop, gapMs(240000, 30000, 900000));
}
/* 試す：押すたびに次の種類を鳴らす */
function distantTest() {
  if (!ensureAudio()) return;
  const k = DISTANT_KINDS[distant.test++ % DISTANT_KINDS.length][0];
  setTimeout(() => distantPlay(k), 150);
  note({ plane: '試す：飛行機', shots: '試す：遠くの銃声', cough: '試す：壁越しの咳', sneeze: '試す：壁越しのくしゃみ', retch: '試す：壁越しにえずく', breath: '試す：ドア越しの息', scuffle: '試す：壁越しのもみ合い' }[k], 2500);
}
