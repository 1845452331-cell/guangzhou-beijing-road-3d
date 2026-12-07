/**
 * 离线无损逐帧渲染 + 120 BPM 卡点音轨自动生成与合成脚本 (Playwright + Node WAV + FFmpeg)
 * 用法:
 *   1. 安装 playwright: npm i -D playwright && npx playwright install chromium
 *   2. 启动预览服务: npm run dev
 *   3. 导出音画同步 MP4: node scripts/render.mjs --ratio 16:9 --fps 30 --duration 10
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const ratio = getArg('--ratio', '16:9');
const fps = Number(getArg('--fps', '30'));
const duration = Number(getArg('--duration', '10'));
const url = getArg('--url', 'http://localhost:5173');
const width = ratio === '9:16' ? 1080 : 1920;
const height = ratio === '9:16' ? 1920 : 1080;
const totalFrames = Math.round(fps * duration);

const outDir = path.resolve('out');
const framesDir = path.join(outDir, 'frames');
fs.mkdirSync(framesDir, { recursive: true });

/**
 * 在 Node 端直接合成与前端 WebAudio 同频的 44.1kHz 16-bit 立体声卡点配乐 WAV!
 */
function generateBeatSyncedWav(wavPath, durSec = 10) {
  const sampleRate = 44100;
  const numSamples = Math.floor(sampleRate * durSec);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const stepDur = 0.125; // 120 BPM 16th note
  const hitSteps = new Set([0, 8, 28, 32, 36, 40, 52, 56, 62, 64, 72]);
  const whooshSteps = new Set([8, 29, 37, 53, 62, 72]);
  const chords = [
    { s: 0, bass: 41, notes: [60, 63, 67, 70] },
    { s: 16, bass: 37, notes: [60, 63, 65, 68] },
    { s: 32, bass: 34, notes: [58, 61, 65, 68] },
    { s: 48, bass: 36, notes: [58, 60, 65, 67] },
    { s: 64, bass: 41, notes: [60, 63, 68, 72] }
  ];

  // 1. 柔和雨夜底声
  let seed = 12345;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646 * 2 - 1;
  };
  let lpL = 0, lpR = 0;
  for (let i = 0; i < numSamples; i++) {
    lpL = lpL * 0.88 + rand() * 0.12;
    lpR = lpR * 0.88 + rand() * 0.12;
    left[i] += lpL * 0.08;
    right[i] += lpR * 0.08;
  }

  // 2. 鼓点、和弦与急甩音效
  const totalSteps = Math.floor(durSec / stepDur);
  for (let step = 0; step < totalSteps; step++) {
    const startIdx = Math.floor(step * stepDur * sampleRate);
    const inBar = step % 16;
    const isHit = hitSteps.has(step);

    // Kick
    if (inBar === 0 || inBar === 6 || inBar === 10 || isHit) {
      const kLen = Math.floor(0.26 * sampleRate);
      let phase = 0;
      for (let i = 0; i < kLen && startIdx + i < numSamples; i++) {
        const t = i / sampleRate;
        const freq = 38 + 105 * Math.exp(-t * 24);
        phase += (2 * Math.PI * freq) / sampleRate;
        const env = Math.exp(-t * 14) * (isHit ? 0.52 : 0.40);
        const s = Math.sin(phase) * env;
        left[startIdx + i] += s;
        right[startIdx + i] += s;
      }
    }

    // Snare
    if (inBar === 4 || inBar === 12 || step === 8 || step === 56) {
      const sLen = Math.floor(0.15 * sampleRate);
      for (let i = 0; i < sLen && startIdx + i < numSamples; i++) {
        const t = i / sampleRate;
        const v = rand() * Math.exp(-t * 24) * (isHit ? 0.24 : 0.16);
        left[startIdx + i] += v;
        right[startIdx + i] += v * 0.92;
      }
    }

    // Hat
    if (step % 2 === 0) {
      const hLen = Math.floor((inBar === 14 ? 0.10 : 0.035) * sampleRate);
      let prev = 0;
      for (let i = 0; i < hLen && startIdx + i < numSamples; i++) {
        const t = i / sampleRate;
        const r = rand();
        const hp = r - prev;
        prev = r;
        const v = hp * Math.exp(-t * 55) * 0.06;
        left[startIdx + i] += v * 0.85;
        right[startIdx + i] += v * 1.1;
      }
    }

    // Whoosh
    if (whooshSteps.has(step)) {
      const wDur = step === 72 ? 0.85 : 0.45;
      const wLen = Math.floor(wDur * sampleRate);
      let filt = 0;
      for (let i = 0; i < wLen && startIdx + i < numSamples; i++) {
        const u = i / wLen;
        const env = Math.sin(u * Math.PI) * 0.16;
        filt = filt * 0.72 + rand() * 0.28;
        left[startIdx + i] += filt * env * (1 - u * 0.3);
        right[startIdx + i] += filt * env * (0.7 + u * 0.3);
      }
    }

    // Chords & Sub Bass
    const chord = chords.find((c) => c.s === step);
    if (chord) {
      const cLen = Math.floor(2.0 * sampleRate);
      const freqs = chord.notes.map(midiToHz);
      const bassF = midiToHz(chord.bass);
      for (let i = 0; i < cLen && startIdx + i < numSamples; i++) {
        const t = i / sampleRate;
        const env = Math.min(1, t / 0.03) * Math.exp(-t * 1.35);
        let padL = 0, padR = 0;
        for (let n = 0; n < freqs.length; n++) {
          const val = Math.sin(2 * Math.PI * freqs[n] * t) * 0.055 * env;
          padL += val * (n % 2 === 0 ? 1.1 : 0.8);
          padR += val * (n % 2 === 0 ? 0.8 : 1.1);
        }
        const sub = Math.sin(2 * Math.PI * bassF * t) * 0.20 * Math.exp(-t * 1.1);
        left[startIdx + i] += padL + sub;
        right[startIdx + i] += padR + sub;
      }
    }
  }

  // 写入标准 16-bit PCM WAV
  const dataBytes = numSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const cl = Math.max(-0.98, Math.min(0.98, left[i]));
    const cr = Math.max(-0.98, Math.min(0.98, right[i]));
    buf.writeInt16LE(Math.round(cl * 32767), offset);
    buf.writeInt16LE(Math.round(cr * 32767), offset + 2);
    offset += 4;
  }
  fs.writeFileSync(wavPath, buf);
}

const wavPath = path.join(outDir, 'soundtrack_120bpm.wav');
generateBeatSyncedWav(wavPath, duration);
console.log(`已生成 120 BPM 卡点配乐音轨: ${wavPath}`);

let playwright;
try {
  playwright = await import('playwright');
} catch {
  console.error('请先安装 playwright: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

console.log(`开始逐帧渲染 ${width}x${height} @ ${fps}fps (${totalFrames} 帧)...`);
const browser = await playwright.chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--enable-webgl']
});

const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate((r) => {
  window.__SET_EXPORT_MODE__?.(true, r);
}, ratio);

for (let i = 0; i < totalFrames; i++) {
  const t = (i / totalFrames) * duration;
  await page.evaluate((timeSec) => {
    window.__SET_TIME__?.(timeSec);
  }, t);
  const framePath = path.join(framesDir, `frame_${String(i).padStart(4, '0')}.png`);
  await page.screenshot({ path: framePath });
  if ((i + 1) % 30 === 0 || i === totalFrames - 1) {
    console.log(`已渲染 ${i + 1}/${totalFrames} 帧`);
  }
}

await browser.close();

const outMp4 = path.join(outDir, `beijing_road_${ratio.replace(':', 'x')}_${fps}fps.mp4`);
try {
  execFileSync('ffmpeg', [
    '-y',
    '-framerate', String(fps),
    '-i', path.join(framesDir, 'frame_%04d.png'),
    '-i', wavPath,
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', '16',
    '-preset', 'slow',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    outMp4
  ], { stdio: 'inherit' });
  console.log(`导出完成 (含 120 BPM 卡点音轨): ${outMp4}`);
} catch {
  console.log(`所有 PNG 帧与卡点 WAV 音轨已保存在 ${outDir}，安装 ffmpeg 后即可自动合成音画同步 MP4。`);
}
