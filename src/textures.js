import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, pixelated = true, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
    tex.generateMipmaps = true;
  } else {
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * 克制冷灰靛蓝雨夜天空 (对标参考视频低饱和度沉稳夜空，通透不艳俗)
 */
export function createSkyTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#2c344f');
  grad.addColorStop(0.32, '#3d4666');
  grad.addColorStop(0.60, '#535b7d');
  grad.addColorStop(0.80, '#6d7091');
  grad.addColorStop(0.92, '#827c99');
  grad.addColorStop(1.0, '#585f7d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // 低饱和冷灰雨云层
  ctx.fillStyle = 'rgba(186, 192, 218, 0.16)';
  const clouds = [
    [20, 58, 120, 8], [45, 52, 74, 6],
    [175, 42, 138, 10], [200, 36, 86, 6],
    [352, 66, 126, 8], [92, 98, 104, 8],
    [268, 108, 148, 10], [412, 118, 88, 7]
  ];
  for (const [x, y, w, h] of clouds) {
    ctx.fillRect(x, y, w, h);
  }

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rand() * 512);
    const y = Math.floor(rand() * 135);
    const bright = rand() > 0.80;
    ctx.fillStyle = bright ? '#f5efe0' : 'rgba(220, 226, 240, 0.65)';
    ctx.fillRect(x, y, bright ? 2 : 1, bright ? 2 : 1);
  }

  return finalizeTexture(c, false);
}

/**
 * 温润奶油金路灯光锥贴图 (低饱和柔和光束)
 */
export function createLightConeTexture() {
  const c = makeCanvas(64, 128);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, 'rgba(248, 236, 198, 0.78)');
  grad.addColorStop(0.26, 'rgba(235, 214, 160, 0.36)');
  grad.addColorStop(0.70, 'rgba(222, 198, 142, 0.12)');
  grad.addColorStop(1.0, 'rgba(210, 188, 132, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);
  return finalizeTexture(c, false);
}

/**
 * 连续柔滑竖向湿地反光贴图 (去掉细横条纹，彻底杜绝镜头移动时的摩尔纹频闪!)
 */
export function createWetReflectionTexture() {
  const c = makeCanvas(64, 256);
  const ctx = c.getContext('2d');

  const rg = ctx.createRadialGradient(32, 128, 2, 32, 128, 60);
  rg.addColorStop(0.0, 'rgba(255, 255, 255, 0.72)');
  rg.addColorStop(0.45, 'rgba(255, 255, 255, 0.28)');
  rg.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 64, 256);

  return finalizeTexture(c, false);
}

export function createGroundPoolTexture(innerRgba, outerRgba) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const rg = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  rg.addColorStop(0.0, innerRgba);
  rg.addColorStop(0.55, innerRgba.replace(/[\d.]+\)$/, '0.24)'));
  rg.addColorStop(1.0, outerRgba);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(c, false);
}

/**
 * 远景低饱和冷灰蓝玻璃幕墙天际线贴图 (克制米黄微光窗点)
 */
export function createSkylineTowerTexture(opts = {}) {
  const {
    wallTop = '#3e4763',
    wallBot = '#515a78',
    mullionColor = 'rgba(28, 33, 52, 0.48)',
    litDensity = 0.20,
    seedInit = 42,
    hasOrangeBand = false
  } = opts;

  const c = makeCanvas(192, 384);
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, wallTop);
  g.addColorStop(1, wallBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 192, 384);

  ctx.fillStyle = mullionColor;
  for (let x = 0; x < 192; x += 12) {
    ctx.fillRect(x, 0, 1, 384);
  }
  for (let y = 0; y < 384; y += 16) {
    ctx.fillRect(0, y, 192, 2);
  }

  let seed = seedInit;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const dotColors = ['#f2e4bd', '#e3c88d', '#ebe0be', '#b5d4e6', '#deb092'];
  for (let row = 1; row < 23; row++) {
    const rowLitBoost = rand() > 0.65 ? 1.7 : 0.7;
    for (let col = 0; col < 16; col++) {
      if (hasOrangeBand && (row === 8 || row === 9)) {
        ctx.fillStyle = '#d98b5f';
        ctx.fillRect(col * 12 + 2, row * 16 + 4, 8, 8);
        continue;
      }
      if (rand() < litDensity * rowLitBoost) {
        ctx.fillStyle = dotColors[Math.floor(rand() * dotColors.length)];
        const w = rand() > 0.5 ? 7 : 4;
        const h = rand() > 0.4 ? 6 : 4;
        ctx.fillRect(col * 12 + 3, row * 16 + 5, w, h);
      } else {
        ctx.fillStyle = 'rgba(130, 145, 185, 0.16)';
        ctx.fillRect(col * 12 + 2, row * 16 + 3, 9, 10);
      }
    }
  }

  return finalizeTexture(c, true);
}

/**
 * 新大新主楼高级灰白石材幕墙 + 温润室内百叶窗贴图
 */
export function createArchitecturalWhiteTowerTexture(seedInit = 2026) {
  const c = makeCanvas(256, 384);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#cfd4e0';
  ctx.fillRect(0, 0, 256, 384);

  let seed = seedInit;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cols = 6;
  const rows = 12;
  const cw = 256 / cols;
  const ch = 384 / rows;

  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = '#2d3247';
    ctx.fillRect(0, r * ch, 256, 3);

    for (let col = 0; col < cols; col++) {
      const x = col * cw + 4;
      const y = r * ch + 5;
      const w = cw - 8;
      const h = ch - 9;

      ctx.fillStyle = '#24293d';
      ctx.fillRect(x, y, w, h);

      const roll = rand();
      if (roll < 0.52) {
        const wg = ctx.createLinearGradient(0, y, 0, y + h);
        wg.addColorStop(0, '#f5ebd0');
        wg.addColorStop(0.55, '#e3be7d');
        wg.addColorStop(1, '#c9966b');
        ctx.fillStyle = wg;
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
        ctx.fillStyle = 'rgba(110, 72, 48, 0.24)';
        for (let by = y + 5; by < y + h - 2; by += 4) {
          ctx.fillRect(x + 2, by, w - 4, 1);
        }
      } else if (roll < 0.66) {
        ctx.fillStyle = roll < 0.59 ? '#adc7db' : '#cfb4db';
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      } else {
        ctx.fillStyle = '#434c6b';
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
        ctx.fillStyle = 'rgba(175, 190, 222, 0.26)';
        ctx.fillRect(x + 3, y + 3, w - 6, 4);
      }

      ctx.fillStyle = '#292f45';
      ctx.fillRect(x + Math.floor(w / 2), y + 2, 2, h - 4);
    }
  }

  return finalizeTexture(c, true);
}

/**
 * 低饱和度自然水洗石岭南骑楼立面贴图 (告别偏紫，回归老广州灰白青砖水刷石质感!)
 */
export function createQilouFacadeTexture(seedInit = 101) {
  const c = makeCanvas(256, 192);
  const ctx = c.getContext('2d');

  const wallG = ctx.createLinearGradient(0, 0, 0, 192);
  wallG.addColorStop(0, '#b5b4c2');
  wallG.addColorStop(0.65, '#9d9cad');
  wallG.addColorStop(1, '#7f7f91');
  ctx.fillStyle = wallG;
  ctx.fillRect(0, 0, 256, 192);

  ctx.fillStyle = '#d4d3de';
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillStyle = '#30344a';
  ctx.fillRect(0, 10, 256, 2);
  ctx.fillRect(0, 62, 256, 2);
  ctx.fillRect(0, 122, 256, 2);

  ctx.fillStyle = '#cccad6';
  ctx.fillRect(0, 58, 256, 4);
  ctx.fillRect(0, 118, 256, 4);

  // 柔和复古满洲窗配色 (降饱和雅致广彩)
  const stainColors = ['#cf656e', '#deb962', '#5cb5a8', '#6895c7'];
  for (let bay = 0; bay < 4; bay++) {
    const bx = bay * 64 + 10;

    ctx.fillStyle = 'rgba(42, 46, 68, 0.24)';
    ctx.fillRect(bay * 64, 12, 2, 180);

    // 3F 温润木格窗
    ctx.fillStyle = '#2d3145';
    ctx.fillRect(bx, 18, 44, 36);
    const wg3 = ctx.createLinearGradient(0, 20, 0, 52);
    wg3.addColorStop(0, '#f2e6c2');
    wg3.addColorStop(1, '#d9a968');
    ctx.fillStyle = wg3;
    ctx.fillRect(bx + 3, 21, 38, 30);
    ctx.fillStyle = '#4f3b34';
    ctx.fillRect(bx + 21, 21, 2, 30);
    ctx.fillRect(bx + 3, 34, 38, 2);

    // 2F 满洲花窗
    ctx.fillStyle = '#2d3145';
    ctx.fillRect(bx, 68, 44, 44);
    for (let gx = 0; gx < 3; gx++) {
      for (let gy = 0; gy < 3; gy++) {
        ctx.fillStyle = stainColors[(gx + gy + bay + seedInit) % stainColors.length];
        ctx.fillRect(bx + 4 + gx * 12, 72 + gy * 12, 10, 10);
      }
    }
    ctx.fillStyle = '#d4d2de';
    ctx.fillRect(bx - 3, 108, 50, 4);
    ctx.fillStyle = '#4e5066';
    for (let rx = bx; rx < bx + 44; rx += 6) {
      ctx.fillRect(rx, 112, 2, 6);
    }

    // 1F 暖白灯光老字号铺面 + 暗红白条遮雨棚
    ctx.fillStyle = '#2b2e42';
    ctx.fillRect(bx - 4, 128, 52, 64);
    const shopGrad = ctx.createLinearGradient(0, 134, 0, 192);
    shopGrad.addColorStop(0, '#f7efd6');
    shopGrad.addColorStop(0.52, '#e3be78');
    shopGrad.addColorStop(1, '#c9925d');
    ctx.fillStyle = shopGrad;
    ctx.fillRect(bx, 138, 44, 52);
    for (let sx = 0; sx < 48; sx += 8) {
      ctx.fillStyle = sx % 16 === 0 ? '#b84852' : '#ebe7df';
      ctx.fillRect(bx - 2 + sx, 128, 8, 10);
    }
    ctx.fillStyle = '#4f3b34';
    ctx.fillRect(bx + 21, 138, 2, 52);
  }

  return finalizeTexture(c, true);
}

export function createNeonSignTexture({
  text,
  subtext = '',
  bg = '#252640',
  border = '#d95353',
  color = '#f5ebd0',
  vertical = true,
  width = 128,
  height = 256,
  fontSize = 58
}) {
  const c = makeCanvas(width, height);
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, width - 12, height - 12);
  ctx.strokeStyle = '#ebeef7';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = border;
  ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.font = `900 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`;

  if (vertical) {
    const chars = [...text];
    const usableH = subtext ? height * 0.80 : height * 0.92;
    const topOffset = subtext ? height * 0.05 : height * 0.04;
    const slot = usableH / chars.length;
    chars.forEach((ch, idx) => {
      const cy = topOffset + slot * (idx + 0.52);
      ctx.fillText(ch, width / 2, cy);
    });
    if (subtext) {
      ctx.shadowBlur = 3;
      ctx.font = `700 ${Math.round(fontSize * 0.34)}px monospace`;
      ctx.fillStyle = color === '#c42732' ? '#9e242d' : '#ebdcb8';
      ctx.fillText(subtext, width / 2, height * 0.90);
    }
  } else {
    ctx.fillText(text, width / 2, subtext ? height * 0.42 : height * 0.52);
    if (subtext) {
      ctx.shadowBlur = 3;
      ctx.font = `700 ${Math.round(fontSize * 0.36)}px monospace`;
      ctx.fillStyle = '#cfdceb';
      ctx.fillText(subtext, width / 2, height * 0.78);
    }
  }

  return finalizeTexture(c, true);
}

export function createBadgeTexture({ text, bg = '#d64952', fg = '#f7efd2', stroke = '#eef1f8', circle = false }) {
  const c = makeCanvas(160, 160);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 160, 160);

  if (circle) {
    ctx.beginPath();
    ctx.arc(80, 80, 62, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = '900 72px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 80, 84);
  } else {
    ctx.save();
    ctx.translate(80, 80);
    ctx.rotate(-0.09);
    ctx.fillStyle = bg;
    ctx.fillRect(-66, -38, 132, 76);
    ctx.lineWidth = 6;
    ctx.strokeStyle = stroke;
    ctx.strokeRect(-66, -38, 132, 76);

    ctx.fillStyle = fg;
    ctx.font = '900 48px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 4);
    ctx.restore();
  }

  return finalizeTexture(c, true);
}

export function createRoadSignTexture(cn, en) {
  const c = makeCanvas(256, 96);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2458a6';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#eef2fa';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);

  ctx.fillStyle = '#f2f5fc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 40px "Microsoft YaHei", sans-serif';
  ctx.fillText(cn, 128, 38);
  ctx.font = '700 18px monospace';
  ctx.fillStyle = '#d4e2f5';
  ctx.fillText(en, 128, 72);

  return finalizeTexture(c, true);
}

/**
 * 精准对齐 46m×46m 物理坐标系的低饱和度湿滑柏油十字路口贴图
 * 坐标系换算 (1024px <-> 46.0m，中心 512px = 0.0m，1m = 22.26px):
 *   - 路缘边界 |X|=9.1m, |Z|=9.1m -> 像素 310..714 为车行道 (宽 18.2m)
 *   - 东/西斑马线 (供绿灯行人安全通行!): |X| ∈ [9.2m, 11.7m] -> 像素 250..306 与 718..774!
 *   - 南/北斑马线: |Z| ∈ [9.2m, 11.7m] -> 像素 250..306 与 718..774!
 *   - 四向机动车停止线: |X|=12.4m, |Z|=12.4m -> 像素 236 与 788!
 */
export function createIntersectionRoadTexture() {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');

  // 真实雨夜低饱和冷灰柏油底色 (对标原版 00:03 湿滑灰石板色，不偏紫不死黑)
  const roadGrad = ctx.createRadialGradient(512, 512, 40, 512, 512, 680);
  roadGrad.addColorStop(0.0, '#4f566e');
  roadGrad.addColorStop(0.50, '#41475c');
  roadGrad.addColorStop(1.0, '#363c4f');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // 柔和低频水泽光感 (替代高频细碎噪点，杜绝镜头运动时亚像素闪烁)
  let seed = 777;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 90; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const r = 28 + rand() * 55;
    const pg = ctx.createRadialGradient(x, y, 2, x, y, r);
    pg.addColorStop(0, rand() > 0.45 ? 'rgba(175, 190, 220, 0.09)' : 'rgba(28, 33, 48, 0.10)');
    pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // 四角人行道地砖底纹 (310px 对应 |X|>=9.07m, |Z|>=9.07m)
  const cornerSize = 310;
  const corners = [
    [0, 0],
    [1024 - cornerSize, 0],
    [0, 1024 - cornerSize],
    [1024 - cornerSize, 1024 - cornerSize]
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#757b94';
    ctx.fillRect(cx, cy, cornerSize, cornerSize);
    ctx.strokeStyle = 'rgba(36, 40, 58, 0.20)';
    ctx.lineWidth = 2;
    for (let g = 0; g <= cornerSize; g += 26) {
      ctx.beginPath();
      ctx.moveTo(cx + g, cy);
      ctx.lineTo(cx + g, cy + cornerSize);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy + g);
      ctx.lineTo(cx + cornerSize, cy + g);
      ctx.stroke();
    }
  }

  // 双黄中线 (在停止线 236 / 788 外侧延伸)
  ctx.fillStyle = '#deb657';
  ctx.fillRect(505, 0, 5, 232);
  ctx.fillRect(514, 0, 5, 232);
  ctx.fillRect(505, 792, 5, 232);
  ctx.fillRect(514, 792, 5, 232);
  ctx.fillRect(0, 505, 232, 5);
  ctx.fillRect(0, 514, 232, 5);
  ctx.fillRect(792, 505, 232, 5);
  ctx.fillRect(792, 514, 232, 5);

  // 白色分道虚线 (精准划分左右各两条车道: |X|=4.35m -> 415px / 609px)
  ctx.fillStyle = 'rgba(232, 237, 247, 0.80)';
  for (let d = 12; d < 224; d += 42) {
    ctx.fillRect(413, d, 4, 22);
    ctx.fillRect(607, d, 4, 22);
    ctx.fillRect(413, 1024 - d - 22, 4, 22);
    ctx.fillRect(607, 1024 - d - 22, 4, 22);
    ctx.fillRect(d, 413, 22, 4);
    ctx.fillRect(d, 607, 22, 4);
    ctx.fillRect(1024 - d - 22, 413, 22, 4);
    ctx.fillRect(1024 - d - 22, 607, 22, 4);
  }

  // ★ 4 条精准对齐物理人行动线的洁白斑马线 (位于 |coord| ∈ [9.25m, 11.85m] -> 248..306px 与 718..776px!) ★
  for (let i = 0; i < 11; i++) {
    const pos = 330 + i * 35;
    ctx.fillStyle = 'rgba(235, 240, 248, 0.88)';
    // 北/南斑马线
    ctx.fillRect(pos, 248, 19, 58);
    ctx.fillRect(pos, 718, 19, 58);
    // 西/东斑马线 (供绿灯撑伞行人安全直行!)
    ctx.fillRect(248, pos, 58, 19);
    ctx.fillRect(718, pos, 58, 19);

    // 湿地斑马线竖向水光倒影
    ctx.fillStyle = 'rgba(195, 210, 235, 0.20)';
    ctx.fillRect(pos + 2, 308, 15, 20);
    ctx.fillRect(pos + 2, 696, 15, 20);
  }

  // 四向机动车停止线 (位于 234px / 786px -> |coord| = 12.4m，斑马线外侧安全停车!)
  ctx.fillStyle = 'rgba(240, 244, 252, 0.86)';
  ctx.fillRect(314, 234, 396, 6);
  ctx.fillRect(314, 784, 396, 6);
  ctx.fillRect(234, 314, 6, 396);
  ctx.fillRect(784, 314, 6, 396);

  return finalizeTexture(c, false);
}

/**
 * 新大新 1200㎡ 弧形转角裸眼 3D 醒狮巨幕 (优雅暗金与暮蓝低饱和配色)
 */
export function createLionScreenController() {
  const c = makeCanvas(384, 448);
  const ctx = c.getContext('2d');
  const tex = finalizeTexture(c, true);

  function drawFrame(t) {
    const phase = (t / 10) * Math.PI * 2;
    const bob = Math.round(Math.sin(phase * 4) * 6);
    const pulse = 0.5 + 0.5 * Math.sin(phase * 2);
    const blink = Math.sin(phase * 3) > 0.92;

    const bg = ctx.createLinearGradient(0, 0, 0, 448);
    bg.addColorStop(0.0, '#252952');
    bg.addColorStop(0.48, '#463569');
    bg.addColorStop(0.78, '#78444b');
    bg.addColorStop(1.0, '#242245');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 384, 448);

    ctx.strokeStyle = `rgba(235, 206, 125, ${0.44 + pulse * 0.20})`;
    ctx.lineWidth = 2;
    for (let i = 0; i <= 6; i++) {
      const y = 290 + i * 13;
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(366, y);
      ctx.stroke();
    }
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(192 + i * 26, 290);
      ctx.lineTo(192 + i * 62, 368);
      ctx.stroke();
    }

    const cx = 192;
    const cy = 178 + bob;

    const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 150);
    halo.addColorStop(0.0, `rgba(247, 228, 152, ${0.80 + pulse * 0.14})`);
    halo.addColorStop(0.48, 'rgba(222, 154, 78, 0.36)');
    halo.addColorStop(1.0, 'rgba(200, 120, 45, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 10, 384, 330);

    const cloudShift = Math.round(Math.sin(phase * 2) * 8);
    ctx.fillStyle = 'rgba(240, 220, 165, 0.65)';
    ctx.fillRect(28 + cloudShift, 240, 46, 12);
    ctx.fillRect(38 + cloudShift, 232, 26, 8);
    ctx.fillRect(306 - cloudShift, 230, 48, 12);
    ctx.fillRect(318 - cloudShift, 222, 24, 8);

    // 南狮身躯
    ctx.fillStyle = '#ad323f';
    ctx.fillRect(cx - 64, cy + 40, 128, 74);
    ctx.fillStyle = '#e39636';
    ctx.fillRect(cx - 56, cy + 44, 112, 64);
    ctx.fillStyle = '#f2d57e';
    ctx.fillRect(cx - 44, cy + 52, 88, 44);
    ctx.fillStyle = '#d9414d';
    ctx.fillRect(cx - 18, cy + 56, 36, 26);
    ctx.fillStyle = '#f7ecc4';
    ctx.fillRect(cx - 8, cy + 62, 16, 14);
    ctx.fillStyle = '#f5ead0';
    ctx.fillRect(cx - 68, cy + 96, 32, 24);
    ctx.fillRect(cx + 36, cy + 96, 32, 24);
    ctx.fillStyle = '#e09234';
    ctx.fillRect(cx - 30, cy + 102, 22, 18);
    ctx.fillRect(cx + 8, cy + 102, 22, 18);

    // 狮头
    ctx.fillStyle = '#662229';
    ctx.fillRect(cx - 84, cy - 72, 168, 118);
    ctx.fillStyle = '#e08031';
    ctx.fillRect(cx - 78, cy - 66, 156, 106);
    ctx.fillStyle = '#f0cc69';
    ctx.fillRect(cx - 68, cy - 58, 136, 90);
    ctx.fillStyle = '#f7eec6';
    ctx.fillRect(cx - 58, cy - 52, 116, 20);

    ctx.fillStyle = '#cc3743';
    ctx.fillRect(cx - 32, cy - 84, 64, 30);
    ctx.fillStyle = '#e8646d';
    ctx.fillRect(cx - 24, cy - 78, 48, 18);
    ctx.fillStyle = '#f7f0d4';
    ctx.fillRect(cx - 10, cy - 98, 20, 28);
    ctx.fillStyle = '#82d4eb';
    ctx.fillRect(cx - 8, cy - 66, 16, 14);

    const earBob = Math.round(Math.sin(phase * 4) * 3);
    ctx.fillStyle = '#f5ecc4';
    ctx.fillRect(cx - 96, cy - 60 + earBob, 26, 32);
    ctx.fillRect(cx + 70, cy - 60 - earBob, 26, 32);
    ctx.fillStyle = '#d43f4b';
    ctx.fillRect(cx - 90, cy - 54 + earBob, 14, 20);
    ctx.fillRect(cx + 76, cy - 54 - earBob, 14, 20);

    ctx.fillStyle = '#faf5e6';
    ctx.fillRect(cx - 58, cy - 42, 42, 12);
    ctx.fillRect(cx + 16, cy - 42, 42, 12);
    if (blink) {
      ctx.fillStyle = '#472018';
      ctx.fillRect(cx - 52, cy - 16, 32, 8);
      ctx.fillRect(cx + 20, cy - 16, 32, 8);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 54, cy - 26, 36, 26);
      ctx.fillRect(cx + 18, cy - 26, 36, 26);
      ctx.fillStyle = '#1f1830';
      ctx.fillRect(cx - 42, cy - 20, 18, 18);
      ctx.fillRect(cx + 24, cy - 20, 18, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 38, cy - 18, 6, 6);
      ctx.fillRect(cx + 28, cy - 18, 6, 6);
    }

    ctx.fillStyle = '#cf3e36';
    ctx.fillRect(cx - 18, cy - 6, 36, 24);
    ctx.fillStyle = '#691b23';
    ctx.fillRect(cx - 50, cy + 20, 100, 24);
    ctx.fillStyle = '#f7f3e6';
    ctx.fillRect(cx - 64, cy + 26, 128, 12);
    ctx.fillRect(cx - 44, cy + 38, 88, 12);
    ctx.fillRect(cx - 26, cy + 50, 52, 8);

    ctx.fillStyle = '#f7f0d4';
    for (let i = 0; i < 12; i++) {
      const ang = phase * 2 + i * ((Math.PI * 2) / 12);
      const px = cx + Math.cos(ang) * (108 + (i % 3) * 18);
      const py = 172 + Math.sin(ang * 1.5) * 86;
      ctx.fillRect(Math.round(px), Math.round(py), 4, 4);
    }

    ctx.fillStyle = 'rgba(30, 28, 58, 0.94)';
    ctx.fillRect(0, 368, 384, 80);
    ctx.fillStyle = '#e8c66b';
    ctx.fillRect(0, 364, 384, 5);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#dea63b';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#f7f0d9';
    ctx.font = '900 44px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.fillText('广州 · 北京路', 192, 408);
    ctx.shadowBlur = 0;

    tex.needsUpdate = true;
  }

  drawFrame(0);
  return { texture: tex, update: drawFrame };
}
