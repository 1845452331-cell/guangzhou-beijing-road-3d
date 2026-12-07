/**
 * 120 BPM (10.00s = 5 小节 × 4 拍 = 20 拍) 程序化雨夜卡点音乐引擎 (Web Audio API)
 * - 无需外部音频文件，严格与 10s 视觉时间轴相位锁定：
 *   - 拍点网格：每 0.50s 一拍 (Kick/Snare)，每 0.25s 八分律动，每 0.125s 十六分 Hi-Hat
 *   - 卡点重音与转场音效 (Whoosh + Sub Impact) 精准对齐镜头急甩时刻：
 *     0.00s (主拍定格) | 1.00s (急甩破壁俯视) | 4.00s (急甩回正交平面) |
 *     5.00s (俯冲贴地街景) | 7.00s (急切高空路口) | 8.00s (广角牌坊同框) | 9.00s->10.00s (拉退回环)
 *   - 背景铺底：立体声细雨沙沙声 + 低饱和城市 Lo-Fi 电钢琴小调九和弦 (Fm9 -> Dbmaj7 -> Bbm9 -> C7sus4)
 */

const BPM = 120;
const STEP_DUR = 60 / BPM / 4; // 0.125s (十六分音符，10s 共 80 个 step)
const TOTAL_STEPS = 80;

// 镜头大卡点所在的 step 索引 (0, 8=1.0s, 32=4.0s, 40=5.0s, 56=7.0s, 64=8.0s, 72=9.0s)
const CAMERA_HIT_STEPS = new Set([0, 8, 28, 32, 36, 40, 52, 56, 62, 64, 72]);
const WHOOSH_STEPS = new Set([8, 29, 37, 53, 62, 72]);

// 小调城市雨夜和弦进行 (MIDI 音高 -> Hz)
function midiToHz(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

const CHORDS = [
  { startStep: 0, dur: 2.0, bass: 41, notes: [60, 63, 67, 70] },   // Fm9 (0.0s - 2.0s)
  { startStep: 16, dur: 2.0, bass: 37, notes: [60, 63, 65, 68] },  // Dbmaj9 (2.0s - 4.0s)
  { startStep: 32, dur: 2.0, bass: 34, notes: [58, 61, 65, 68] },  // Bbm9 (4.0s - 6.0s)
  { startStep: 48, dur: 2.0, bass: 36, notes: [58, 60, 65, 67] },  // C7sus4 (6.0s - 8.0s)
  { startStep: 64, dur: 2.0, bass: 41, notes: [60, 63, 68, 72] }   // Fm11 resolve (8.0s - 10.0s)
];

export function createBeatAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let rainGain = null;
  let enabled = false;
  let lastStep = -1;

  function ensureContext() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.78;
    masterGain.connect(ctx.destination);

    // 持续立体声雨夜白噪环境底声
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = noiseBuffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.018) * 0.45;
      }
    }
    const rainSource = ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1350;
    rainFilter.Q.value = 0.65;

    rainGain = ctx.createGain();
    rainGain.gain.value = 0.0;

    rainSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);
    rainSource.start();
  }

  function triggerKick(now, punch = 1.0) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(138 * punch, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);

    g.gain.setValueAtTime(0.55 * punch, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  function triggerSnare(now, isAccent = false) {
    // 噪声层
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.045));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = isAccent ? 1850 : 2200;
    hp.Q.value = 0.9;

    const g = ctx.createGain();
    g.gain.setValueAtTime(isAccent ? 0.34 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    src.connect(hp);
    hp.connect(g);
    g.connect(masterGain);
    src.start(now);

    // 木质 Rim 敲击芯
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, now);
    body.frequency.exponentialRampToValueAtTime(115, now + 0.06);
    bg.gain.setValueAtTime(0.18, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    body.connect(bg);
    bg.connect(masterGain);
    body.start(now);
    body.stop(now + 0.08);
  }

  function triggerHat(now, open = false) {
    const dur = open ? 0.12 : 0.038;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (open ? 0.045 : 0.012)));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6800;

    const g = ctx.createGain();
    g.gain.setValueAtTime(open ? 0.11 : 0.065, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(hp);
    hp.connect(g);
    g.connect(masterGain);
    src.start(now);
  }

  function triggerWhoosh(now, dur = 0.46) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.sin(u * Math.PI);
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.8;
    bp.frequency.setValueAtTime(280, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + dur * 0.65);
    bp.frequency.exponentialRampToValueAtTime(420, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.01, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(masterGain);
    src.start(now);
  }

  function triggerChord(now, chord) {
    // 温润低饱和电钢琴 Pad
    for (const m of chord.notes) {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(m), now);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1450, now);
      lp.frequency.exponentialRampToValueAtTime(520, now + chord.dur);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.035);
      g.gain.exponentialRampToValueAtTime(0.004, now + chord.dur);

      osc.connect(lp);
      lp.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + chord.dur + 0.05);
    }

    // 温暖 Sub-Bass 根音
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(midiToHz(chord.bass), now);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.24, now + 0.03);
    sg.gain.exponentialRampToValueAtTime(0.02, now + chord.dur * 0.92);
    sub.connect(sg);
    sg.connect(masterGain);
    sub.start(now);
    sub.stop(now + chord.dur);
  }

  function triggerPluck(now, midiNote) {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToHz(midiNote), now);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2100, now);
    lp.frequency.exponentialRampToValueAtTime(380, now + 0.22);
    g.gain.setValueAtTime(0.048, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(lp);
    lp.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  function fireStep(step) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;

    // 1. 和弦切换
    const chord = CHORDS.find((c) => c.startStep === step);
    if (chord) triggerChord(now, chord);

    // 2. 鼓组律动 (Lo-Fi Urban Groove + 镜头卡点重拍!)
    const inBar = step % 16;
    const isHit = CAMERA_HIT_STEPS.has(step);

    if (inBar === 0 || inBar === 6 || inBar === 10 || isHit) {
      triggerKick(now, isHit ? 1.18 : 0.92);
    }
    if (inBar === 4 || inBar === 12 || step === 8 || step === 56) {
      triggerSnare(now, isHit);
    }
    if (step % 2 === 0) {
      triggerHat(now, inBar === 14);
    }

    // 3. 镜头急甩声效 Whoosh
    if (WHOOSH_STEPS.has(step)) {
      triggerWhoosh(now, step === 72 ? 0.85 : 0.45);
    }

    // 4. 清冷雨滴感琶音点缀 (卡在切分位)
    const activeChord = CHORDS.slice().reverse().find((c) => step >= c.startStep) || CHORDS[0];
    if (inBar === 2 || inBar === 7 || inBar === 11 || inBar === 14) {
      const note = activeChord.notes[(step >> 1) % activeChord.notes.length] + 12;
      triggerPluck(now, note);
    }
  }

  async function toggle(forceState) {
    ensureContext();
    enabled = typeof forceState === 'boolean' ? forceState : !enabled;
    if (enabled && ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (rainGain && ctx) {
      rainGain.gain.setTargetAtTime(enabled ? 0.24 : 0.0, ctx.currentTime, 0.08);
    }
    if (!enabled) lastStep = -1;
    return enabled;
  }

  function setPlaying(isPlaying) {
    if (!ctx || !enabled) return;
    rainGain.gain.setTargetAtTime(isPlaying ? 0.24 : 0.0, ctx.currentTime, 0.06);
    if (!isPlaying) lastStep = -1;
  }

  function syncToTime(timeSec, isPlaying) {
    const t = ((timeSec % 10) + 10) % 10;
    const step = Math.floor(t / STEP_DUR) % TOTAL_STEPS;

    // 计算当前拍点闪烁强度 [0..1] 供 UI 卡点指示灯和微光脉冲使用
    const beatFrac = (t % 0.5) / 0.5;
    const isMajorHit = CAMERA_HIT_STEPS.has(Math.floor(t / 0.5) * 4);
    const beatPulse = Math.pow(1.0 - beatFrac, isMajorHit ? 2.4 : 4.0);

    if (enabled && isPlaying && step !== lastStep) {
      lastStep = step;
      fireStep(step);
    }
    return { beatPulse, isMajorHit, step };
  }

  return {
    toggle,
    setPlaying,
    syncToTime,
    isEnabled: () => enabled
  };
}
