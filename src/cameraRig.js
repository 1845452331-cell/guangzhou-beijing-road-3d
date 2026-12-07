import * as THREE from 'three';

/**
 * 120 BPM (0.50s/拍，10.00s = 20 拍 = 5 小节) 严丝合缝音乐卡点运镜控制器
 * 每一个转场急甩与定格全部精准踩在 120 BPM 鼓点网格上：
 *   - 0.00s (第 1 拍重音): 超长焦平面定格 (2D 像素海报)
 *   - 1.00s -> 1.50s (第 3 拍军鼓急甩 -> 第 4 拍落定!): 破壁拉升至高位 3/4 俯视十字路口
 *   - 3.50s -> 4.00s (第 8 拍切分急甩 -> 第 9 拍小节头精准锁平!): 甩回紧凑平面正视图
 *   - 4.50s -> 5.00s (第 10 拍蓄力 -> 第 11 拍重低音俯冲!): 贴地冲入斑马线街景一点透视
 *   - 6.50s -> 7.00s (第 14 拍提拉 -> 第 15 拍落定!): 急切至高空大角度十字路口全貌
 *   - 7.75s -> 8.00s (反拍卡点 -> 第 17 拍第 5 小节头!): 切至新大新 × 北京路步行街牌坊广角同框
 *   - 9.00s -> 10.00s (第 19-20 拍反向拉升回环 -> 0.00s 重拍无缝锁死!)
 */

const KEYFRAMES = [
  // Bar 1 Beat 1 (0.00s - 1.00s): 超长焦 2D 平面海报定格
  { t: 0.00, pos: [0.0, 10.6, 295.0], target: [0.0, 10.6, -10.0], fov: 4.65, label: '卡点 1 · 超长焦平面海报' },
  { t: 1.00, pos: [0.0, 10.6, 295.0], target: [0.0, 10.6, -10.0], fov: 4.65, label: '卡点 1 · 超长焦平面海报' },

  // Beat 3 -> Beat 4 (1.00s -> 1.50s): 急甩破壁，高位 3/4 俯视 (避开屋顶，完整展示十字路口与远景广州塔)
  { t: 1.50, pos: [-16.0, 19.6, 23.5], target: [4.5, 5.4, -7.5], fov: 41.5, label: '卡点 2 · 破壁高位 3/4 俯视' },
  { t: 3.50, pos: [-12.2, 18.2, 20.5], target: [5.8, 6.0, -9.0], fov: 40.0, label: '高位 3/4 俯视 · 车流与人潮' },

  // Beat 8 -> Bar 3 Beat 9 (3.50s -> 4.00s): 急甩锁回二次平面正视图
  { t: 4.00, pos: [0.5, 10.2, 260.0], target: [0.5, 10.2, -10.0], fov: 3.85, label: '卡点 3 · 急甩回紧凑平面' },
  { t: 4.50, pos: [0.5, 10.2, 260.0], target: [0.5, 10.2, -10.0], fov: 3.85, label: '卡点 3 · 急甩回紧凑平面' },

  // Beat 10 -> Beat 11 (4.50s -> 5.00s): 重低音俯冲切入贴地街景一点透视
  { t: 5.00, pos: [-0.6, 3.7, 25.8], target: [1.5, 6.8, -22.0], fov: 50.0, label: '卡点 4 · 俯冲贴地街景透视' },
  { t: 6.50, pos: [-0.3, 3.4, 15.2], target: [2.0, 7.2, -26.0], fov: 51.5, label: '雨夜街景 · 湿地倒影与车流' },

  // Beat 14 -> Beat 15 (6.50s -> 7.00s): 卡点拉升至陡峭高空俯瞰十字路口 (致敬原版 00:07 镜头!)
  { t: 7.00, pos: [14.5, 22.5, 22.5], target: [-1.5, 3.5, -3.5], fov: 40.0, label: '卡点 5 · 高空对角俯瞰路口' },
  { t: 7.75, pos: [11.8, 20.8, 20.8], target: [-1.0, 4.0, -4.0], fov: 39.0, label: '高空俯瞰 · 秩序灯控路口' },

  // Pickup -> Bar 5 Beat 17 (7.75s -> 8.00s): 反拍急切至广角牌坊 × 新大新同框
  { t: 8.00, pos: [-12.0, 10.8, 26.2], target: [9.2, 7.2, -2.0], fov: 44.0, label: '卡点 6 · 牌坊 × 新大新同框' },
  { t: 9.00, pos: [-9.8, 11.2, 24.5], target: [7.8, 7.8, -3.5], fov: 42.5, label: '广角巡礼 · 步行街与醒狮屏' },

  // Beats 19-20 (9.00s -> 10.00s): 反向加速拉退压平焦距，精准锁回 0.00s 第 1 拍!
  { t: 10.0, pos: [0.0, 10.6, 295.0], target: [0.0, 10.6, -10.0], fov: 4.65, label: '卡点回环 · 锁回 2D 平面海报' }
];

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

// 更干脆利落的卡点急甩曲线 (前慢中极快后稳停，卡点打击感极强!)
function easeSnapBeat(x) {
  return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

function lerp(a, b, u) {
  return a + (b - a) * u;
}

function sampleRigAt(timeSec, aspect = 16 / 9) {
  const t = ((timeSec % 10) + 10) % 10;

  let idx = 0;
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (t >= KEYFRAMES[i].t && t <= KEYFRAMES[i + 1].t) {
      idx = i;
      break;
    }
  }

  const a = KEYFRAMES[idx];
  const b = KEYFRAMES[idx + 1];
  const span = Math.max(0.0001, b.t - a.t);
  const rawU = (t - a.t) / span;

  const distDelta = Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]);
  const isWhip = Math.abs(b.fov - a.fov) > 6 || distDelta > 18;
  const u = isWhip ? easeSnapBeat(rawU) : easeInOutCubic(rawU);

  const fovLog = lerp(Math.log(a.fov), Math.log(b.fov), u);
  let fov = Math.exp(fovLog);

  if (aspect < 1.0) {
    fov *= 1.48;
  }

  const pos = new THREE.Vector3(
    lerp(a.pos[0], b.pos[0], u),
    lerp(a.pos[1], b.pos[1], u),
    Math.abs(b.pos[2] - a.pos[2]) > 80
      ? Math.exp(lerp(Math.log(Math.max(1, a.pos[2])), Math.log(Math.max(1, b.pos[2])), u))
      : lerp(a.pos[2], b.pos[2], u)
  );

  const target = new THREE.Vector3(
    lerp(a.target[0], b.target[0], u),
    lerp(a.target[1], b.target[1], u),
    lerp(a.target[2], b.target[2], u)
  );

  let blur = 0;
  if (isWhip) {
    const bell = Math.sin(rawU * Math.PI);
    blur = Math.pow(bell, 2.0) * 0.94;
  }

  return {
    pos,
    target,
    fov,
    blur,
    label: rawU < 0.5 ? a.label : b.label
  };
}

export function applyCameraRig(camera, timeSec, aspect) {
  const state = sampleRigAt(timeSec, aspect);
  camera.fov = state.fov;
  camera.aspect = aspect;
  // 根据相机到中心距离连续平滑计算 near/far，大幅提升全程深度缓冲精度并避免焦段跳变闪烁!
  const camDist = state.pos.length();
  camera.near = Math.max(1.8, camDist * 0.06);
  camera.far = Math.max(480, camDist + 380);
  camera.position.copy(state.pos);
  camera.lookAt(state.target);
  camera.updateProjectionMatrix();
  return state;
}
