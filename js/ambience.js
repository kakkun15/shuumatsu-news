/* 第七管区 緊急放送網：音の土台。
   ・空電：受信機からずっと流れる、こもったノイズ。不定期に途切れる。警報の前に一瞬だけ消えることがある
   ・停電の音：主電源が落ちる（js/news.js の sag）ときの、うなりが沈む音と継電器の音
   ・全体の音量は js/sound.js の G.out（すべての音の出口）で変える
   間隔は「平均はあるが、次がいつかは読めない」ように、指数分布（ri ではなく gapMs）で決める。
   js/*.js はすべて同じ広さの名前を共有する（index.html の読み込み順に実行）。名前の重複に注意。 */
const amb = { src: null, cut: null, lvl: null, timer: 0, wander: 0, gapUntil: 0 };
const HISS_LVL = 0.085;                                  // 空電のふだんの大きさ（全体の音量の手前）

/* 平均 avg ミリ秒、最短 min、最長 max の、読めない間隔 */
const gapMs = (avg, min, max) => Math.min(max, min - Math.log(1 - Math.random()) * (avg - min));

/* 空電の素：ざらつき（白いノイズ）と、低いうねり（赤いノイズ）を混ぜ、ときどき小さなパチッを入れる */
function hissBuf() {
  const sr = ac.sampleRate, n = sr * 7, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
  let br = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    br = (br + 0.02 * w) / 1.02;
    d[i] = 0.45 * w + 2.2 * br;
  }
  for (let k = 0; k < 40; k++) {                          // パチッ
    const at = Math.floor(Math.random() * (n - 400)), v = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.8);
    for (let j = 0; j < 300; j++) d[at + j] += v * Math.exp(-j / 40) * (Math.random() * 2 - 1);
  }
  const fade = Math.floor(sr * 0.05);                     // つなぎ目でプツッと鳴らないように
  for (let i = 0; i < fade; i++) { const k = i / fade; d[i] *= k; d[n - 1 - i] *= k; }
  return b;
}

function hissStart() {
  if (!prefs.hiss || !ac || !G || amb.src) return;
  const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), lp = ac.createBiquadFilter();
  s.buffer = hissBuf(); s.loop = true;
  bp.type = 'highpass'; bp.frequency.value = 160;
  lp.type = 'lowpass'; lp.frequency.value = 3400;         // ラジオのスピーカーの帯域
  amb.cut = ac.createGain(); amb.lvl = ac.createGain();
  amb.lvl.gain.value = 0; amb.lvl.gain.setTargetAtTime(HISS_LVL, ac.currentTime, 1.2);
  s.connect(bp); bp.connect(lp); lp.connect(amb.cut); amb.cut.connect(amb.lvl); amb.lvl.connect(G.out);
  s.start(); amb.src = s;
  clearTimeout(amb.timer); amb.timer = setTimeout(hissDrop, gapMs(70000, 12000, 240000));
  clearTimeout(amb.wander); hissWander();
}
function hissStop() {
  clearTimeout(amb.timer); clearTimeout(amb.wander);
  if (!amb.src) return;
  const s = amb.src, l = amb.lvl, t = ac.currentTime;
  l.gain.cancelScheduledValues(t); l.gain.setTargetAtTime(0, t, 0.3);
  setTimeout(() => { try { s.stop(); s.disconnect(); l.disconnect(); } catch (e) {} }, 2000);
  amb.src = amb.cut = amb.lvl = null;
}

/* 電波の強さがゆっくり揺れる */
function hissWander() {
  if (!amb.src) return;
  amb.lvl.gain.setTargetAtTime(HISS_LVL * (0.6 + Math.random() * 0.7), ac.currentTime, 1.5 + Math.random() * 3);
  amb.wander = setTimeout(hissWander, ri(3000, 11000));
}

/* 空電が途切れる：ほとんどは一瞬。まれに長く黙る。まれに強くなる */
function hissDrop() {
  if (!amb.src) return;
  const t = ac.currentTime, g = amb.cut.gain, x = Math.random();
  if (t >= amb.gapUntil && ac.state === 'running') {
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    if (x < 0.6) {                                        // ぷつっと消えて、すぐ戻る
      const len = 0.15 + Math.random() * 1.1;
      g.setValueAtTime(0, t + 0.01); g.setValueAtTime(1, t + len);
    } else if (x < 0.85) {                                // 長い無音。戻り方もばらばら
      const len = 3 + Math.random() * 10;
      g.setValueAtTime(0, t + 0.01);
      if (Math.random() < 0.5) g.setValueAtTime(1, t + len); else { g.setValueAtTime(0, t + len); g.linearRampToValueAtTime(1, t + len + 2.5); }
    } else {                                              // 電波が荒れる
      const len = 1 + Math.random() * 2.5;
      g.linearRampToValueAtTime(2.6, t + 0.3); g.setValueAtTime(2.6, t + len); g.linearRampToValueAtTime(1, t + len + 0.8);
    }
  }
  amb.timer = setTimeout(hissDrop, gapMs(70000, 12000, 240000));
}

/* 警報の前：空電がふっと消えて、少し間があいてから鳴る（毎回ではない）。何秒あけたかを返す */
function alarmGap(alarmLen) {
  if (!amb.src || Math.random() < 0.3) return 0;
  const t = ac.currentTime, gap = 0.5 + Math.random() * 1.4, g = amb.cut.gain;
  g.cancelScheduledValues(t); g.setValueAtTime(0, t + 0.01);
  g.setValueAtTime(0, t + gap + alarmLen); g.linearRampToValueAtTime(1, t + gap + alarmLen + 1.5 + Math.random() * 3);
  amb.gapUntil = t + gap + alarmLen + 2;
  return gap;
}

/* 停電の音：うなりが沈んで、空電も音楽も落ちる → 継電器が入って、うなりが持ち上がる */
function powerSound(downMs) {
  if (!ac || !G || unseen() || ac.state !== 'running') return;
  try {
    const t = ac.currentTime + 0.02, up = t + downMs / 1000;
    const hum = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 420;
    hum.gain.setValueAtTime(0.0001, t); hum.gain.linearRampToValueAtTime(0.09, t + 0.03);
    hum.gain.exponentialRampToValueAtTime(0.0008, t + 0.7);
    hum.gain.setValueAtTime(0.0008, up); hum.gain.exponentialRampToValueAtTime(0.06, up + 0.5); hum.gain.exponentialRampToValueAtTime(0.0001, up + 2.2);
    [50, 100.6, 150.3].forEach((f, k) => {
      const o = ac.createOscillator(); o.type = k ? 'sine' : 'sawtooth';
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.4, t + 0.7);
      o.frequency.setValueAtTime(f * 0.4, up); o.frequency.exponentialRampToValueAtTime(f, up + 0.9);
      o.connect(lp); o.start(t); o.stop(up + 2.3);
    });
    lp.connect(hum); hum.connect(G.master);
    thud(t, 0.5);                                         // 落ちる瞬間
    thud(up, 0.7); staticBurst(up + 0.05, 0.25, 0.12);    // 継電器が入る
    G.duck.gain.cancelScheduledValues(t);                 // 音楽・外の音も一緒に落ちる
    G.duck.gain.setTargetAtTime(0.03, t, 0.12); G.duck.gain.setTargetAtTime(1, up + 0.4, 0.8);
    if (amb.src) {
      const g = amb.cut.gain; g.cancelScheduledValues(t);
      g.setValueAtTime(0, t + 0.05); g.setValueAtTime(0, up + 0.3); g.linearRampToValueAtTime(1, up + 1.8);
      amb.gapUntil = up + 2;
    }
  } catch (e) {}
}

/* 保存してあった「空電を流す」は、ブラウザの決まりで最初に触れたときから鳴らす */
document.addEventListener('pointerdown', () => { if (prefs.hiss && ensureAudio()) hissStart(); }, { once: true, capture: true });
