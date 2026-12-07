import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildBeijingRoadScene } from './sceneBuilder.js';
import { applyCameraRig } from './cameraRig.js';
import { createPostPipeline } from './postProcess.js';
import { createBeatAudioEngine } from './audioEngine.js';

const stageWrap = document.getElementById('stage-wrap');
const canvas = document.getElementById('scene-canvas');
const hud = document.getElementById('hud');
const badgeOverlay = document.getElementById('badge-overlay');
const beatDot = document.getElementById('beat-dot');
const phaseLabel = document.getElementById('phase-label');
const fovLabel = document.getElementById('fov-label');

const btnAudio = document.getElementById('btn-audio');
const btnPlay = document.getElementById('btn-play');
const btnReset = document.getElementById('btn-reset');
const btn3d = document.getElementById('btn-3d');
const btnStreet = document.getElementById('btn-street');
const btnModeLoop = document.getElementById('btn-mode-loop');
const btnModeOrbit = document.getElementById('btn-mode-orbit');
const btnRatio169 = document.getElementById('btn-ratio-169');
const btnRatio916 = document.getElementById('btn-ratio-916');
const btnHideHud = document.getElementById('btn-hide-hud');
const btnShowHud = document.getElementById('btn-show-hud');

const sliderTime = document.getElementById('slider-time');
const valTime = document.getElementById('val-time');
const sliderSat = document.getElementById('slider-sat');
const valSat = document.getElementById('val-sat');
const sliderPixel = document.getElementById('slider-pixel');
const valPixel = document.getElementById('val-pixel');
const sliderExposure = document.getElementById('slider-exposure');
const valExposure = document.getElementById('val-exposure');

// ==================== 初始化 Renderer / Scene / Camera / Audio ====================
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const camera = new THREE.PerspectiveCamera(4.65, 16 / 9, 0.4, 900);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enabled = false;
controls.target.set(4, 6, -5);

const { scene, update: updateScene, hideFromNormal } = buildBeijingRoadScene(
  renderer.capabilities.getMaxAnisotropy()
);
const post = createPostPipeline(renderer);
const audio = createBeatAudioEngine();

// ==================== 播放与交互状态 ====================
const state = {
  playing: true,
  mode: 'loop',
  ratio: '16:9',
  time: 0,
  pixelScale: 1.5,
  exposure: 1.15,
  saturation: 0.68,
  exportMode: false
};

function handleResize() {
  const rect = stageWrap.getBoundingClientRect();
  const w = Math.max(160, Math.round(rect.width));
  const h = Math.max(160, Math.round(rect.height));
  renderer.setSize(w, h, false);
  post.resize(w, h, state.pixelScale);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function renderAtTime(timeSec) {
  state.time = ((timeSec % 10) + 10) % 10;
  updateScene(state.time);

  const { beatPulse, isMajorHit } = audio.syncToTime(state.time, state.playing && !state.exportMode);

  // 左上角节拍指示灯随 120 BPM 鼓点闪烁
  if (beatDot) {
    const scale = 1.0 + beatPulse * (isMajorHit ? 0.65 : 0.35);
    beatDot.style.transform = `scale(${scale.toFixed(2)})`;
    beatDot.style.background = isMajorHit ? '#ffd670' : '#96c8ff';
  }

  let blur = 0;
  if (state.mode === 'loop') {
    const rect = stageWrap.getBoundingClientRect();
    const aspect = rect.width / Math.max(1, rect.height);
    const rig = applyCameraRig(camera, state.time, aspect);
    blur = rig.blur;
    phaseLabel.textContent = `${rig.label} · ${state.time.toFixed(2)}s`;
    fovLabel.textContent = `FOV ${rig.fov.toFixed(1)}°`;
  } else {
    controls.update();
    phaseLabel.textContent = `自由 3D 观察模式 · ${state.time.toFixed(2)}s`;
    fovLabel.textContent = `FOV ${camera.fov.toFixed(1)}°`;
  }

  sliderTime.value = state.time.toFixed(2);
  valTime.textContent = `${state.time.toFixed(2)}s`;

  post.render(scene, camera, {
    blur,
    exposure: state.exposure,
    saturation: state.saturation,
    beatPulse,
    hideFromNormal
  });
}

function setMode(nextMode) {
  state.mode = nextMode;
  btnModeLoop.classList.toggle('active', nextMode === 'loop');
  btnModeOrbit.classList.toggle('active', nextMode === 'orbit');
  controls.enabled = nextMode === 'orbit';
  if (nextMode === 'orbit') {
    camera.fov = 42;
    camera.near = 0.4;
    camera.far = 550;
    camera.position.set(-20, 18, 25);
    controls.target.set(4, 5, -5);
    camera.updateProjectionMatrix();
    controls.update();
  }
  renderAtTime(state.time);
}

function setRatio(ratio) {
  state.ratio = ratio;
  stageWrap.classList.toggle('ratio-16-9', ratio === '16:9');
  stageWrap.classList.toggle('ratio-9-16', ratio === '9:16');
  btnRatio169.classList.toggle('active', ratio === '16:9');
  btnRatio916.classList.toggle('active', ratio === '9:16');
  handleResize();
  renderAtTime(state.time);
}

async function handleToggleAudio(forceState) {
  const active = await audio.toggle(forceState);
  btnAudio.classList.toggle('playing-audio', active);
  btnAudio.textContent = active ? '🔊 卡点配乐播放中 (120 BPM)' : '🔇 点击开启卡点配乐 (120 BPM)';
}

// 首次点击画布自动解锁卡点配乐
canvas.addEventListener('pointerdown', () => {
  if (!audio.isEnabled() && state.playing && !state.exportMode) {
    handleToggleAudio(true);
  }
}, { once: true });

btnAudio.addEventListener('click', () => handleToggleAudio());

btnPlay.addEventListener('click', () => {
  state.playing = !state.playing;
  btnPlay.textContent = state.playing ? '暂停' : '播放';
  audio.setPlaying(state.playing);
});

btnReset.addEventListener('click', () => {
  state.playing = false;
  btnPlay.textContent = '播放';
  audio.setPlaying(false);
  setMode('loop');
  renderAtTime(0.0);
});

btn3d.addEventListener('click', () => {
  state.playing = false;
  btnPlay.textContent = '播放';
  audio.setPlaying(false);
  setMode('loop');
  renderAtTime(2.2);
});

btnStreet.addEventListener('click', () => {
  state.playing = false;
  btnPlay.textContent = '播放';
  audio.setPlaying(false);
  setMode('loop');
  renderAtTime(5.6);
});

btnModeLoop.addEventListener('click', () => setMode('loop'));
btnModeOrbit.addEventListener('click', () => setMode('orbit'));
btnRatio169.addEventListener('click', () => setRatio('16:9'));
btnRatio916.addEventListener('click', () => setRatio('9:16'));

sliderTime.addEventListener('input', () => {
  state.playing = false;
  btnPlay.textContent = '播放';
  audio.setPlaying(false);
  renderAtTime(parseFloat(sliderTime.value));
});

sliderSat.addEventListener('input', () => {
  state.saturation = parseFloat(sliderSat.value);
  valSat.textContent = state.saturation.toFixed(2);
  renderAtTime(state.time);
});

sliderPixel.addEventListener('input', () => {
  state.pixelScale = parseFloat(sliderPixel.value);
  valPixel.textContent = `${state.pixelScale.toFixed(1)}x`;
  handleResize();
  renderAtTime(state.time);
});

sliderExposure.addEventListener('input', () => {
  state.exposure = parseFloat(sliderExposure.value);
  valExposure.textContent = state.exposure.toFixed(2);
  renderAtTime(state.time);
});

function toggleHud(hide) {
  hud.classList.toggle('hidden', hide);
  btnShowHud.classList.toggle('hidden', !hide);
}

btnHideHud.addEventListener('click', () => toggleHud(true));
btnShowHud.addEventListener('click', () => toggleHud(false));

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    btnPlay.click();
  } else if (e.key === 'm' || e.key === 'M') {
    handleToggleAudio();
  } else if (e.key === 'h' || e.key === 'H') {
    toggleHud(!hud.classList.contains('hidden'));
  }
});

window.addEventListener('resize', () => {
  handleResize();
  renderAtTime(state.time);
});

// ==================== 离线 Playwright 逐帧导出 Hook ====================
window.__SET_EXPORT_MODE__ = (enabled, ratio = '16:9') => {
  state.exportMode = enabled;
  state.playing = !enabled;
  audio.setPlaying(false);
  stageWrap.classList.toggle('export-mode', enabled);
  hud.classList.toggle('hidden', enabled);
  btnShowHud.classList.toggle('hidden', enabled);
  badgeOverlay.classList.toggle('hidden', enabled);
  if (enabled) {
    state.mode = 'loop';
    controls.enabled = false;
  }
  setRatio(ratio);
  handleResize();
};

window.__SET_TIME__ = (timeSec) => {
  state.playing = false;
  renderAtTime(timeSec);
};

// ==================== 主渲染循环 ====================
handleResize();
let lastTs = performance.now();
function animate(ts) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (state.exportMode) return;
  if (state.playing) {
    renderAtTime(state.time + dt);
  } else if (state.mode === 'orbit') {
    controls.update();
    post.render(scene, camera, {
      blur: 0,
      exposure: state.exposure,
      saturation: state.saturation,
      beatPulse: 0,
      hideFromNormal
    });
  }
}

renderAtTime(0);
requestAnimationFrame(animate);
