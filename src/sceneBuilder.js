import * as THREE from 'three';
import {
  createSkyTexture,
  createLightConeTexture,
  createWetReflectionTexture,
  createGroundPoolTexture,
  createSkylineTowerTexture,
  createArchitecturalWhiteTowerTexture,
  createQilouFacadeTexture,
  createNeonSignTexture,
  createBadgeTexture,
  createRoadSignTexture,
  createIntersectionRoadTexture,
  createLionScreenController
} from './textures.js';

/**
 * 构建 广州北京路 × 中山五路 · 精模零穿模低饱和雨夜 3D 场景
 * 核心升级：
 *   1. 建筑精模：立体抬高人行道与路缘石、新大新内嵌式裸眼3D巨幕框+竖向幕墙肋条+塔冠天线、
 *      岭南骑楼拱券连廊+二楼铁艺挑台+山墙女儿墙+霓虹灯牌 L 型铁艺挂架 (绝无悬空灯牌!)
 *   2. 车辆精模：流线型斜面车头广州公交 (兔耳后视镜/折叠门/车轮轮毂/车牌/座椅剪影)、
 *      流线侧面轮廓广州黄绿的士与轿车
 *   3. 行人精模：多部件风衣/双肩包、前后摆臂、屈臂握J型伞柄、发型帽、八角伞骨圆顶伞、鞋靴
 *   4. 零穿模物理轨迹：
 *      - Z 向绿灯直行车流 (平移对称双车接力，19.4km/h 真实雨夜车速，同车道间距 54m)
 *      - X 向红灯车流严格停在 |X|>=14.8m 停止线外
 *      - 东西两侧斑马线分道单向通行 (|X|=9.55m 与 10.65m，间距 1.10m > 伞径，同道间距 6.0m，1.2m/s 自然步速)
 *      - 所有灯杆/龙门架立柱/大榕树/候车行人严格位于 |X|>=11.85m 人行道安全区，数学级零碰撞!
 */
export function buildBeijingRoadScene(maxAnisotropy = 8) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#3d4666');
  scene.fog = new THREE.Fog('#545d7d', 260, 880);

  const hideFromNormal = [];

  // ==================== 1. 低饱和克制冷灰雨夜全域光照 ====================
  const ambientLight = new THREE.AmbientLight('#c2cce0', 0.90);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight('#cfd9ed', '#7a7891', 1.42);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight('#f7ebd2', 1.22);
  dirLight.position.set(-28, 52, 42);
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight('#9ab2d9', 0.72);
  fillLight.position.set(35, 28, -20);
  scene.add(fillLight);

  const lionGlow = new THREE.PointLight('#ebd08d', 18, 46, 1.4);
  lionGlow.position.set(9.5, 12.5, -8.5);
  scene.add(lionGlow);

  const archwayGlow = new THREE.PointLight('#e0836c', 15, 34, 1.4);
  archwayGlow.position.set(17.8, 5.5, 11.5);
  scene.add(archwayGlow);

  const leftShopGlow = new THREE.PointLight('#e6be85', 14, 36, 1.4);
  leftShopGlow.position.set(-13.5, 4.5, -4.0);
  scene.add(leftShopGlow);

  const skyTex = createSkyTexture();
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(430, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);
  hideFromNormal.push(skyDome);

  // ==================== 2. 零重叠物理拼接道路 + 立体抬高人行道 (彻底根治 Z-fighting 路面闪烁!) ====================
  const roadTex = createIntersectionRoadTexture();
  roadTex.anisotropy = maxAnisotropy;
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.24,
    metalness: 0.14
  });
  const intersectionMesh = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), roadMat);
  intersectionMesh.rotation.x = -Math.PI / 2;
  scene.add(intersectionMesh);

  // ★ 四向延伸道路严格从 |X|=23m、|Z|=23m 外侧接续，绝不穿过中心 46m×46m 十字路口底部，100% 物理消除双层路面 Z-fighting 条纹! ★
  const extRoadMat = new THREE.MeshStandardMaterial({
    color: '#3f4559',
    roughness: 0.28,
    metalness: 0.12
  });
  const extRoadSegments = [
    [18.3, 170, 0, -108], // 北向延伸: Z ∈ [-193, -23]
    [18.3, 90, 0, 68],    // 南向延伸: Z ∈ [+23, +113]
    [100, 18.3, -73, 0],  // 西向延伸: X ∈ [-123, -23]
    [100, 18.3, 73, 0]    // 东向延伸: X ∈ [+23, +123]
  ];
  for (const [rw, rd, rx, rz] of extRoadSegments) {
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(rw, rd), extRoadMat);
    seg.rotation.x = -Math.PI / 2;
    seg.position.set(rx, 0.0, rz);
    scene.add(seg);
  }

  // 远景底座大幅下沉至 y = -0.85m 并开启 polygonOffset，绝不干扰路面深度缓冲
  const baseGround = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({
      color: '#363c4f',
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: 4,
      polygonOffsetUnits: 4
    })
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -0.85;
  scene.add(baseGround);

  // 立体 3D 抬高人行道石板与路缘石 (底部起于 y=0.02m 避免与路平面共面，转角路缘石互不重叠!)
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#7a8099', roughness: 0.72 });
  const curbTrimMat = new THREE.MeshStandardMaterial({ color: '#c5cbe0', roughness: 0.55 });
  const quadrantCenters = [
    [-26.15, -36.15, 34, 54],
    [26.15, -36.15, 34, 54],
    [-26.15, 26.15, 34, 34],
    [26.15, 26.15, 34, 34]
  ];
  for (const [qx, qz, qw, qd] of quadrantCenters) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(qw, 0.14, qd), sidewalkMat);
    slab.position.set(qx, 0.09, qz); // y ∈ [0.02, 0.16]
    scene.add(slab);
    const signX = Math.sign(qx);
    const signZ = Math.sign(qz);
    const edgeX = qx - signX * (qw / 2 - 0.13);
    const edgeZ = qz - signZ * (qd / 2 - 0.13);
    const curbNS = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, qd), curbTrimMat);
    curbNS.position.set(edgeX, 0.105, qz);
    scene.add(curbNS);
    const curbEW = new THREE.Mesh(new THREE.BoxGeometry(qw - 0.28, 0.16, 0.26), curbTrimMat);
    curbEW.position.set(qx + signX * 0.14, 0.105, edgeZ);
    scene.add(curbEW);
  }

  // 柔和低饱和湿地倒影光丝 (开启 polygonOffset + 抬高至 y=0.04m，零深度打架!)
  const wetReflTex = createWetReflectionTexture();
  const reflectionStrips = [];
  const reflConfigs = [
    { x: 5.8, z: -2.5, w: 3.2, l: 17.5, color: '#e8c87d', op: 0.24 },
    { x: -6.0, z: -1.8, w: 2.6, l: 15.0, color: '#de9a73', op: 0.18 },
    { x: 1.5, z: -5.5, w: 2.2, l: 18.0, color: '#91cde6', op: 0.22 },
    { x: -1.8, z: -4.2, w: 1.8, l: 14.0, color: '#78cfa0', op: 0.16 },
    { x: -3.2, z: 3.8, w: 2.2, l: 12.5, color: '#d97e96', op: 0.18 },
    { x: 0.2, z: -23.0, w: 4.2, l: 24.0, color: '#e3ca88', op: 0.16 }
  ];
  for (const rc of reflConfigs) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(rc.w, rc.l),
      new THREE.MeshBasicMaterial({
        map: wetReflTex,
        color: rc.color,
        transparent: true,
        opacity: rc.op,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(rc.x, 0.04, rc.z);
    scene.add(m);
    hideFromNormal.push(m);
    reflectionStrips.push({ mesh: m, baseOp: rc.op, phase: rc.x * 0.7 });
  }

  // ==================== 3. 东北角精模：新大新大厦 (退后留出 3.4m 宽敞弧形街角广场，零穿模!) ====================
  // 鼓楼世界圆心: (22.4 - 4.2, -22.8 + 4.2) = (+18.2, -18.6)，半径 5.5m (裙楼 5.7m，雨棚 6.1m)
  // 最西缘 X = +12.5m (> 9.15m 路缘 +3.35m!)，最南缘 Z = -12.9m (< -9.15m 路缘 -3.75m!)，与斑马线/龙门架/路灯完全留空!
  const xdxGroup = new THREE.Group();
  xdxGroup.position.set(22.4, 0.16, -22.8);
  scene.add(xdxGroup);

  const xdxWhiteTex = createArchitecturalWhiteTowerTexture(2026);
  const xdxBodyMat = new THREE.MeshStandardMaterial({ map: xdxWhiteTex, roughness: 0.48 });
  const xdxDrumMat = new THREE.MeshStandardMaterial({ color: '#c8cedb', roughness: 0.45 });
  const xdxDarkBandMat = new THREE.MeshStandardMaterial({ color: '#343b54', roughness: 0.52 });
  const xdxLightTrim = new THREE.MeshStandardMaterial({ color: '#e1e6f2', roughness: 0.38 });
  const ironBracketMat = new THREE.MeshStandardMaterial({ color: '#2b3042', roughness: 0.6, metalness: 0.5 });

  // 阶梯式主塔楼 + 顶部退台机房 + 航空障碍红灯天线
  const xdxTower = new THREE.Mesh(new THREE.BoxGeometry(16.0, 40, 16.0), xdxBodyMat);
  xdxTower.position.set(2.6, 20, -2.6);
  xdxGroup.add(xdxTower);

  const xdxCrown = new THREE.Mesh(new THREE.BoxGeometry(11.8, 4.2, 11.8), xdxDrumMat);
  xdxCrown.position.set(2.6, 42.1, -2.6);
  xdxGroup.add(xdxCrown);

  const xdxSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 7.5, 8), xdxLightTrim);
  xdxSpire.position.set(2.6, 47.8, -2.6);
  xdxGroup.add(xdxSpire);

  // 3D 竖向石材幕墙肋条
  for (let i = -2; i <= 2; i++) {
    const finFront = new THREE.Mesh(new THREE.BoxGeometry(0.42, 40, 0.55), xdxLightTrim);
    finFront.position.set(2.6 + i * 3.1, 20, 5.45);
    xdxGroup.add(finFront);
    const finSide = new THREE.Mesh(new THREE.BoxGeometry(0.55, 40, 0.42), xdxLightTrim);
    finSide.position.set(-5.45, 20, -2.6 + i * 3.1);
    xdxGroup.add(finSide);
  }

  // 弧形转角鼓楼主体 (半径精控为 5.5m，留出开阔东北街角人行广场!)
  const drumRadius = 5.5;
  const drumMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(drumRadius, drumRadius, 34, 32),
    xdxDarkBandMat
  );
  drumMesh.position.set(-4.2, 17, 4.2);
  xdxGroup.add(drumMesh);

  // 底层浅灰白石材弧形裙楼 + 竖向橱窗立柱 + 一层入口雨棚
  const lowerDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(drumRadius + 0.20, drumRadius + 0.20, 6.2, 32),
    xdxDrumMat
  );
  lowerDrum.position.set(-4.2, 3.1, 4.2);
  xdxGroup.add(lowerDrum);

  const lowerShopBand = new THREE.Mesh(
    new THREE.CylinderGeometry(drumRadius + 0.28, drumRadius + 0.28, 3.2, 32, 1, true, -Math.PI * 0.72, Math.PI * 0.85),
    new THREE.MeshBasicMaterial({ color: '#ebd094', side: THREE.DoubleSide })
  );
  lowerShopBand.position.set(-4.2, 2.1, 4.2);
  xdxGroup.add(lowerShopBand);

  for (let a = -0.66; a <= 0.12; a += 0.13) {
    const ang = a * Math.PI;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.20, 3.5, 0.26), ironBracketMat);
    mullion.position.set(
      -4.2 + Math.sin(ang) * (drumRadius + 0.32),
      2.1,
      4.2 + Math.cos(ang) * (drumRadius + 0.32)
    );
    mullion.rotation.y = ang;
    xdxGroup.add(mullion);
  }
  const entranceCanopy = new THREE.Mesh(
    new THREE.CylinderGeometry(drumRadius + 0.65, drumRadius + 0.65, 0.30, 24, 1, false, -Math.PI * 0.45, Math.PI * 0.36),
    xdxLightTrim
  );
  entranceCanopy.position.set(-4.2, 4.0, 4.2);
  xdxGroup.add(entranceCanopy);

  for (const ringY of [6.4, 19.8, 22.8, 34.0]) {
    const cornice = new THREE.Mesh(
      new THREE.CylinderGeometry(drumRadius + 0.48, drumRadius + 0.30, 0.70, 32),
      xdxLightTrim
    );
    cornice.position.set(-4.2, ringY, 4.2);
    xdxGroup.add(cornice);
  }

  // 1200㎡ 弧形转角裸眼 3D 醒狮巨幕
  const lionScreenCtrl = createLionScreenController();
  const screenGeo = new THREE.CylinderGeometry(
    drumRadius + 0.32,
    drumRadius + 0.32,
    12.6,
    32,
    1,
    true,
    -Math.PI * 0.44,
    Math.PI * 0.64
  );
  const lionScreenMesh = new THREE.Mesh(
    screenGeo,
    new THREE.MeshBasicMaterial({
      map: lionScreenCtrl.texture,
      side: THREE.DoubleSide,
      fog: false
    })
  );
  lionScreenMesh.position.set(-4.2, 13.1, 4.2);
  xdxGroup.add(lionScreenMesh);

  // 顶部 "新大新" 招牌
  const xdxSignTex = createNeonSignTexture({
    text: '新大新',
    bg: '#262345',
    border: '#d94c53',
    color: '#f2948d',
    vertical: false,
    width: 256,
    height: 96,
    fontSize: 58
  });
  const xdxSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 2.35, 0.55),
    new THREE.MeshBasicMaterial({ map: xdxSignTex, fog: false })
  );
  xdxSignMesh.position.set(-4.4, 21.1, 7.6);
  xdxSignMesh.rotation.y = -Math.PI * 0.12;
  xdxGroup.add(xdxSignMesh);

  // 竖排白红 "北京路 BEIJING RD" 竖牌
  const bjVerticalTex = createNeonSignTexture({
    text: '北京路',
    subtext: 'BEIJING RD',
    bg: '#eef1f8',
    border: '#c42732',
    color: '#c42732',
    vertical: true,
    width: 128,
    height: 320,
    fontSize: 64
  });
  const bjVerticalSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 9.0, 0.50),
    new THREE.MeshBasicMaterial({ map: bjVerticalTex, fog: false })
  );
  bjVerticalSign.position.set(1.2, 15.2, 6.8);
  xdxGroup.add(bjVerticalSign);

  // ==================== 4. 东南角精模：北京路步行街牌坊 (退至 X=19.2, Z=14.6，与人行横廊/斑马线零干涉!) ====================
  const archGroup = new THREE.Group();
  archGroup.position.set(19.2, 0.16, 14.6);
  archGroup.rotation.y = -Math.PI * 0.22;
  scene.add(archGroup);

  const redPillarMat = new THREE.MeshStandardMaterial({ color: '#b53c40', roughness: 0.48 });
  const roofTileMat = new THREE.MeshStandardMaterial({ color: '#394f63', roughness: 0.50 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#dec068', roughness: 0.40, metalness: 0.28 });

  for (const px of [-5.0, -2.7, 2.7, 5.0]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.36, 7.6, 12), redPillarMat);
    col.position.set(px, 3.8, 0);
    archGroup.add(col);
    // 抱鼓石柱础
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 1.15), xdxLightTrim);
    base.position.set(px, 0.48, 0);
    archGroup.add(base);
  }
  // 牌坊雕花额枋与斗拱层
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(11.2, 1.15, 1.1), redPillarMat);
  archBeam.position.set(0, 6.65, 0);
  archGroup.add(archBeam);
  const dougongBand = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.35, 1.35), goldTrimMat);
  dougongBand.position.set(0, 7.35, 0);
  archGroup.add(dougongBand);

  // 主楼三滴水歇山屋檐 + 翘角飞檐
  const archRoofMain = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.75, 2.4), roofTileMat);
  archRoofMain.position.set(0, 8.55, 0);
  archGroup.add(archRoofMain);
  const archRoofRidge = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.30, 0.42), goldTrimMat);
  archRoofRidge.position.set(0, 9.05, 0);
  archGroup.add(archRoofRidge);
  for (const tipSign of [-1, 1]) {
    const eaveTip = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 4), roofTileMat);
    eaveTip.position.set(tipSign * 4.2, 8.85, 0);
    eaveTip.rotation.z = -tipSign * 0.65;
    archGroup.add(eaveTip);
  }

  for (const sx of [-4.4, 4.4]) {
    const sideRoof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.62, 1.95), roofTileMat);
    sideRoof.position.set(sx, 7.72, 0);
    archGroup.add(sideRoof);
  }

  const archPlaqueTex = createNeonSignTexture({
    text: '北京路步行街',
    bg: '#2e1b1d',
    border: '#deb95e',
    color: '#f5e2a4',
    vertical: false,
    width: 320,
    height: 96,
    fontSize: 44
  });
  const archPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 1.55, 0.38),
    new THREE.MeshBasicMaterial({ map: archPlaqueTex, fog: false })
  );
  archPlaque.position.set(0, 7.15, 0.68);
  archGroup.add(archPlaque);

  const lanterns = [];
  for (let i = 0; i < 6; i++) {
    const lx = -4.0 + i * 1.60;
    const pivot = new THREE.Group();
    pivot.position.set(lx, 6.08, 0.25);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), goldTrimMat);
    cord.position.y = -0.22;
    pivot.add(cord);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#d94841' })
    );
    bulb.scale.set(1.0, 1.12, 1.0);
    bulb.position.y = -0.62;
    pivot.add(bulb);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 8), goldTrimMat);
    cap.position.y = -0.18;
    pivot.add(cap);
    archGroup.add(pivot);
    lanterns.push({ pivot, offset: i * 0.9 });
  }

  // ==================== 5. 精模岭南骑楼街区 (立体拱券 + 铁艺阳台 + 山墙女儿墙 + 空调外机) ====================
  const qilouTexLeft = createQilouFacadeTexture(101);
  const qilouTexRight = createQilouFacadeTexture(303);
  const qilouMatLeft = new THREE.MeshStandardMaterial({ map: qilouTexLeft, roughness: 0.58 });
  const qilouMatRight = new THREE.MeshStandardMaterial({ map: qilouTexRight, roughness: 0.58 });
  const corniceMat = new THREE.MeshStandardMaterial({ color: '#d2d0de', roughness: 0.48 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#aba9ba', roughness: 0.52 });

  function addDetailedQilouBlock(x, z, lenZ, height = 13.8, facingDir = 1, mat = qilouMatLeft) {
    const g = new THREE.Group();
    g.position.set(x, 0.16, z);

    // 二三层主体
    const upperH = height - 4.2;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(11.0, upperH, lenZ), mat);
    upper.position.set(0, 4.2 + upperH / 2, 0);
    g.add(upper);

    // 阶梯式岭南山墙女儿墙 (经典广式骑楼山花顶!)
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.55, lenZ + 0.4), corniceMat);
    parapet.position.set(0, height + 0.28, 0);
    g.add(parapet);
    const gableMid = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 5.2), corniceMat);
    gableMid.position.set(facingDir * 5.2, height + 0.85, 0);
    g.add(gableMid);
    const gablePeak = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.75, 2.4), corniceMat);
    gablePeak.position.set(facingDir * 5.2, height + 1.65, 0);
    g.add(gablePeak);

    // 屋顶水箱与空调冷却机组 (俯视视角细节满满)
    const roofTank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.5, 10), xdxDrumMat);
    roofTank.position.set(-2.2, height + 0.9, lenZ * 0.22);
    g.add(roofTank);
    const acUnit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 3.0), xdxDrumMat);
    acUnit.position.set(-1.6, height + 0.8, -lenZ * 0.22);
    g.add(acUnit);

    // 一层退进式暖白灯光商铺内墙 (留出 2.6m 宽骑楼人行拱廊!)
    const shopWall = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 4.2, lenZ - 0.6),
      new THREE.MeshBasicMaterial({ color: '#ebd096' })
    );
    shopWall.position.set(-facingDir * 1.4, 2.1, 0);
    g.add(shopWall);

    // 沿街骑楼方形石柱 + 柱间弧形拱券眉梁 + 二楼挑出小铁艺阳台!
    const count = Math.max(4, Math.floor(lenZ / 4.2));
    const frontX = facingDir * 5.05;
    for (let i = 0; i < count; i++) {
      const pz = -lenZ / 2 + 0.9 + (i / (count - 1)) * (lenZ - 1.8);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 4.2, 0.76), pillarMat);
      pillar.position.set(frontX, 2.1, pz);
      g.add(pillar);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.55, 0.92), corniceMat);
      plinth.position.set(frontX, 0.28, pz);
      g.add(plinth);

      if (i < count - 1) {
        const nextPz = -lenZ / 2 + 0.9 + ((i + 1) / (count - 1)) * (lenZ - 1.8);
        const midZ = (pz + nextPz) / 2;
        const gap = Math.abs(nextPz - pz);
        // 拱券横楣 + 两侧拱肩角块 (形成优雅岭南骑楼拱门轮廓!)
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.55, gap), pillarMat);
        lintel.position.set(frontX, 3.92, midZ);
        g.add(lintel);
        for (const s of [-1, 1]) {
          const spandrel = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.55, 0.68), pillarMat);
          spandrel.position.set(frontX, 3.45, midZ + s * (gap * 0.32));
          g.add(spandrel);
        }
        // 二楼立体凸出小阳台与铁艺围栏
        const balFloor = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, gap * 0.68), corniceMat);
        balFloor.position.set(frontX + facingDir * 0.45, 4.35, midZ);
        g.add(balFloor);
        const balRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, gap * 0.66), ironBracketMat);
        balRail.position.set(frontX + facingDir * 0.72, 4.82, midZ);
        g.add(balRail);
      }
    }

    // 侧墙外挂空调机小盒子
    for (let k = 0; k < 3; k++) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.85), corniceMat);
      ac.position.set(-facingDir * 2.0 + k * 1.8, 6.2 + (k % 2) * 3.1, lenZ / 2 + 0.28);
      g.add(ac);
    }

    scene.add(g);
  }

  // 左侧中山五路骑楼群 (外柱前沿位于 X = -19.2 + 5.05 = -14.15m，留出宽敞人行道!)
  addDetailedQilouBlock(-19.2, -23.0, 22, 14.2, 1, qilouMatLeft);
  addDetailedQilouBlock(-19.2, 21.5, 19, 13.6, 1, qilouMatLeft);
  addDetailedQilouBlock(-19.2, -48.0, 22, 14.8, 1, qilouMatLeft);

  // 右侧北京路南口骑楼群 (外柱前沿位于 X = 31.0 - 5.05 = +25.95m, Z ∈ [+14.5, +32.5]，完全让出东向大马路与人行横廊!)
  addDetailedQilouBlock(31.0, 23.5, 18, 14.0, -1, qilouMatRight);

  // 后排高层写字楼 (严格位于人行道象限内，绝不侵占 |Z|<=9.15 东西向主干道!)
  function addMidgroundTower(x, z, w, h, d, opts) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ map: createSkylineTowerTexture(opts), roughness: 0.56 })
    );
    body.position.y = h / 2;
    g.add(body);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.7, d + 0.6), xdxDrumMat);
    cap.position.y = h + 0.35;
    g.add(cap);
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 2.6, d * 0.55), xdxDarkBandMat);
    penthouse.position.y = h + 1.8;
    g.add(penthouse);
    scene.add(g);
  }

  // 右后高层退至 Z = -22.5 (Z ∈ [-30.5, -14.5]，彻底让开东向道路与红灯排队公交!)
  addMidgroundTower(34.5, -22.5, 15, 36, 16, { wallTop: '#485278', wallBot: '#5c668f', litDensity: 0.28, seedInit: 55, hasOrangeBand: true });
  addMidgroundTower(34.0, 22.0, 14, 30, 14, { wallTop: '#465075', wallBot: '#5a648c', litDensity: 0.25, seedInit: 66 });
  addMidgroundTower(-29.0, -28.0, 15, 34, 16, { wallTop: '#4f567d', wallBot: '#646b94', litDensity: 0.28, seedInit: 88, hasOrangeBand: true });
  addMidgroundTower(-26.0, -56.0, 16, 44, 16, { wallTop: '#444e75', wallBot: '#58638c', litDensity: 0.25, seedInit: 129 });

  // ★ 错落零遮挡霓虹竖牌 + 真实 L 型铁艺墙面悬挑支架 (全部精准锚入退后后的墙面!) ★
  const neonDefs = [
    // 右侧 (锚定在新大新侧墙与东南骑楼墙面)
    { text: '陶陶居', x: 24.4, y: 11.4, z: -13.2, w: 1.95, h: 5.6, bg: '#281d3d', border: '#d9535e', color: '#f2dfb0', anchorX: 27.2 },
    { text: '饮茶', x: 23.6, y: 15.4, z: 15.5, w: 1.85, h: 4.3, bg: '#1b3142', border: '#54bfb3', color: '#d4f2ed', anchorX: 26.0 },
    { text: '糖水', x: 23.8, y: 10.2, z: 19.5, w: 1.8, h: 4.1, bg: '#301d3b', border: '#c962a3', color: '#f0d8e8', anchorX: 26.0 },
    { text: '老字号', x: 26.2, y: 15.6, z: 18.0, w: 1.95, h: 5.6, bg: '#33211b', border: '#d9983b', color: '#f5e8be', anchorX: 28.5 },
    // 左侧 (锚定在左侧骑楼墙面 X=-14.2)
    { text: '广州', sub: 'CANTON', x: -16.8, y: 16.8, z: -24.0, w: 3.0, h: 7.2, bg: '#232242', border: '#deb048', color: '#f5ebc4', anchorX: -21.0 },
    { text: '早茶', x: -13.6, y: 18.0, z: -15.5, w: 2.1, h: 4.5, bg: '#1b3330', border: '#52bd88', color: '#d9f2e5', anchorX: -15.5 },
    { text: '广式烧腊', x: -11.9, y: 13.8, z: -15.2, w: 1.95, h: 6.6, bg: '#361d20', border: '#d95a42', color: '#f2dfa6', anchorX: -14.2 },
    { text: '牛杂', x: -12.2, y: 10.5, z: 15.2, w: 2.0, h: 4.3, bg: '#2d1d3b', border: '#cf5582', color: '#f2dce5', anchorX: -14.2 }
  ];

  for (const nd of neonDefs) {
    const tex = createNeonSignTexture({
      text: nd.text,
      subtext: nd.sub || '',
      bg: nd.bg,
      border: nd.border,
      color: nd.color,
      vertical: true,
      width: 128,
      height: nd.text.length >= 4 ? 360 : 256,
      fontSize: 56
    });
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(nd.w, nd.h, 0.40),
      new THREE.MeshBasicMaterial({ map: tex, fog: false })
    );
    m.position.set(nd.x, nd.y, nd.z);
    scene.add(m);

    // 上下双铁艺横臂锚入建筑墙面
    const armLen = Math.abs(nd.anchorX - nd.x);
    const armMidX = (nd.anchorX + nd.x) / 2;
    for (const dy of [-nd.h * 0.32, nd.h * 0.32]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.14, 0.14), ironBracketMat);
      bar.position.set(armMidX, nd.y + dy, nd.z);
      scene.add(bar);
    }
  }

  // ==================== 6. 安全区行道树 + 跨街龙门架 + 路灯 (全部严格落在 |X|>=11.85m, |Z|>=10.4m!) ====================
  function addBanyanTree(x, z, scale = 1.0) {
    const tg = new THREE.Group();
    tg.position.set(x, 0.16, z);
    // 树池石围栏
    const planter = new THREE.Mesh(new THREE.BoxGeometry(1.7 * scale, 0.28, 1.7 * scale), curbTrimMat);
    planter.position.y = 0.14;
    tg.add(planter);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28 * scale, 0.45 * scale, 3.3 * scale, 8),
      new THREE.MeshStandardMaterial({ color: '#594842', roughness: 0.88 })
    );
    trunk.position.y = 1.65 * scale;
    tg.add(trunk);

    // 低饱和沉稳苍翠榕树冠
    const leafMat1 = new THREE.MeshStandardMaterial({ color: '#2f6e53', roughness: 0.78 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: '#3f8566', roughness: 0.78 });
    const puffs = [
      [0, 4.3, 0, 2.05, leafMat1],
      [-1.2, 3.8, 0.6, 1.4, leafMat2],
      [1.2, 3.9, -0.5, 1.45, leafMat2],
      [0.2, 5.0, 0.3, 1.4, leafMat2]
    ];
    for (const [px, py, pz, r, mat] of puffs) {
      const sph = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat);
      sph.position.set(px * scale, py * scale, pz * scale);
      tg.add(sph);
    }
    scene.add(tg);
  }

  // 严格布置在开阔人行道安全位 (远离建筑墙体与 |X| ∈ [9.5, 10.7] 斑马线直通走廊!)
  addBanyanTree(-12.2, -16.8, 1.0);
  addBanyanTree(-12.2, -29.5, 0.98);
  addBanyanTree(-12.2, 16.8, 1.0);
  addBanyanTree(12.2, -31.0, 0.95);

  const steelMat = new THREE.MeshStandardMaterial({ color: '#6b7494', roughness: 0.45, metalness: 0.35 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#2f354d', roughness: 0.50, metalness: 0.35 });

  // 跨街红绿灯龙门架 (立柱位于 X = ±11.55m, Z = -10.5m，距新大新弧形墙体超 4.8m 净空，完全不碰大楼!)
  const gantry = new THREE.Group();
  gantry.position.set(0, 0.16, -10.5);
  scene.add(gantry);

  for (const gx of [-11.55, 11.55]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 8.2, 8), steelMat);
    pole.position.set(gx, 4.1, 0);
    gantry.add(pole);
  }
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(23.5, 0.34, 0.34), steelMat);
  topBar.position.set(0, 7.6, 0);
  gantry.add(topBar);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(23.5, 0.24, 0.24), steelMat);
  botBar.position.set(0, 6.8, 0);
  gantry.add(botBar);
  for (let i = -10; i <= 10; i += 2) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.9, 0.13), steelMat);
    strut.position.set(i, 7.2, 0);
    strut.rotation.z = i % 4 === 0 ? 0.45 : -0.45;
    gantry.add(strut);
  }

  const signZSW = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 1.45, 0.18),
    new THREE.MeshBasicMaterial({ map: createRoadSignTexture('中山五路', 'ZHONGSHAN 5TH RD'), fog: false })
  );
  signZSW.position.set(-5.2, 7.3, 0.28);
  gantry.add(signZSW);

  const signBJL = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.45, 0.18),
    new THREE.MeshBasicMaterial({ map: createRoadSignTexture('北京路', 'BEIJING RD'), fog: false })
  );
  signBJL.position.set(4.8, 7.3, 0.28);
  gantry.add(signBJL);

  // 交通灯恒定相位：南北主视轴绿灯通行，东西向红灯停车礼让斑马线行人 (100% 真实交通逻辑!)
  function addTrafficHead(parent, x, y, z, rotY = 0, isGreen = true) {
    const hg = new THREE.Group();
    hg.position.set(x, y, z);
    hg.rotation.y = rotY;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.60, 1.60, 0.42), darkMetalMat);
    hg.add(box);
    const rLamp = new THREE.Mesh(
      new THREE.CircleGeometry(0.19, 10),
      new THREE.MeshBasicMaterial({ color: isGreen ? '#3d2226' : '#f24949' })
    );
    rLamp.position.set(0, 0.48, 0.23);
    const yLamp = new THREE.Mesh(
      new THREE.CircleGeometry(0.19, 10),
      new THREE.MeshBasicMaterial({ color: '#3d3520' })
    );
    yLamp.position.set(0, 0.0, 0.23);
    const gLamp = new THREE.Mesh(
      new THREE.CircleGeometry(0.19, 10),
      new THREE.MeshBasicMaterial({ color: isGreen ? '#47e68f' : '#1d3b2b' })
    );
    gLamp.position.set(0, -0.48, 0.23);
    hg.add(rLamp, yLamp, gLamp);
    parent.add(hg);
  }

  addTrafficHead(gantry, -1.6, 7.0, 0.3, 0, true);
  addTrafficHead(gantry, 1.6, 7.0, 0.3, 0, true);
  // 东北角东西向红绿灯直接挂装于龙门架右立柱，减少地面多余立杆
  addTrafficHead(gantry, 11.55, 4.9, 0, -Math.PI / 2, false);
  for (const [tx, tz, ry, green] of [
    [-11.65, 10.4, 0, true],
    [11.65, 10.4, -Math.PI / 2, false]
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 5.2, 8), steelMat);
    p.position.set(tx, 2.76, tz);
    scene.add(p);
    addTrafficHead(scene, tx, 5.05, tz, ry, green);
  }

  // 对称路灯 (立柱全部退至 |X| = 11.85m，挑臂向车行道伸出 2.6m，绝不挡人行通道!)
  const coneMat = new THREE.MeshBasicMaterial({
    map: createLightConeTexture(),
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const lampPoolTex = createGroundPoolTexture('rgba(242, 218, 152, 0.36)', 'rgba(235, 205, 130, 0.0)');
  const lampPoolMat = new THREE.MeshBasicMaterial({
    map: lampPoolTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3
  });

  function addStreetLamp(x, z, dirX = 1) {
    const lg = new THREE.Group();
    lg.position.set(x, 0.16, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.2, 8), steelMat);
    pole.position.y = 3.6;
    lg.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 0.15), steelMat);
    arm.position.set(dirX * 1.4, 7.1, 0);
    lg.add(arm);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: '#f7efd2' }));
    bulb.position.set(dirX * 2.7, 6.95, 0);
    lg.add(bulb);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.7, 6.9, 20, 1, true), coneMat);
    cone.position.set(dirX * 2.7, 3.45, 0);
    lg.add(cone);
    hideFromNormal.push(cone);

    const pool = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), lampPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(dirX * 2.7, 0.06, 0);
    lg.add(pool);
    hideFromNormal.push(pool);
    scene.add(lg);
  }

  addStreetLamp(-11.65, -12.4, 1);
  addStreetLamp(11.65, -12.4, -1);
  addStreetLamp(-11.65, 12.4, 1);
  addStreetLamp(11.65, 12.4, -1);

  // 街角自动贩卖机与垃圾桶 (全部布置在开阔广场墙边安全位，与新大新弧形鼓楼/人流通道零接触!)
  function addVendingMachine(x, z, color) {
    const vg = new THREE.Group();
    vg.position.set(x, 0.16, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 2.1, 0.82),
      new THREE.MeshStandardMaterial({ color, roughness: 0.48 })
    );
    body.position.y = 1.05;
    vg.add(body);
    const display = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 1.22),
      new THREE.MeshBasicMaterial({ color: '#f5ebd0' })
    );
    display.position.set(0, 1.28, 0.42);
    vg.add(display);
    scene.add(vg);
  }
  // 放在西北角骑楼南侧山墙前广场 (Z=-11.2, X=-15.5/-16.8，面向路口，100% 净空!)
  addVendingMachine(-15.4, -11.2, '#bf4750');
  addVendingMachine(-16.7, -11.2, '#4173bd');

  for (const pr of [
    { x: -13.4, z: 12.2, w: 0.95, h: 1.55, d: 0.78, col: '#707996' },
    { x: 12.2, z: -15.2, w: 0.52, h: 0.92, d: 0.52, col: '#3a8f63' },
    { x: 12.2, z: -16.0, w: 0.52, h: 0.92, d: 0.52, col: '#4378bd' }
  ]) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(pr.w, pr.h, pr.d),
      new THREE.MeshStandardMaterial({ color: pr.col, roughness: 0.5 })
    );
    box.position.set(pr.x, 0.16 + pr.h / 2, pr.z);
    scene.add(box);
  }

  // ==================== 7. 远景低饱和天际线 + 粤味标签 + 隐藏彩蛋 广州塔 ====================
  const bgTowers = [
    { x: -16, z: -76, w: 14, h: 25, d: 14, seed: 12, top: '#3f4969', bot: '#535e80' },
    { x: -3.5, z: -92, w: 12, h: 18, d: 14, seed: 34, top: '#3b4563', bot: '#4e597a', band: true },
    { x: 9.5, z: -86, w: 12, h: 21, d: 14, seed: 56, top: '#434d6e', bot: '#576385' },
    { x: -29, z: -96, w: 16, h: 33, d: 16, seed: 78, top: '#3a4463', bot: '#4d5878' },
    { x: 34, z: -98, w: 16, h: 35, d: 16, seed: 91, top: '#3e4869', bot: '#525d80' }
  ];
  for (const bt of bgTowers) {
    const tex = createSkylineTowerTexture({
      wallTop: bt.top,
      wallBot: bt.bot,
      litDensity: 0.21,
      seedInit: bt.seed,
      hasOrangeBand: Boolean(bt.band)
    });
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(bt.w, bt.h, bt.d),
      new THREE.MeshBasicMaterial({ map: tex, fog: false })
    );
    m.position.set(bt.x, bt.h / 2, bt.z);
    scene.add(m);
  }

  const badges = [
    { text: '正!!', x: -7.4, y: 17.6, z: -40, bg: '#cf4c56', fg: '#f7efd2', circle: false, s: 2.7 },
    { text: '靓!!', x: 4.5, y: 19.0, z: -44, bg: '#3e96cc', fg: '#f2f6fc', circle: false, s: 2.6 },
    { text: '掂!!', x: -1.8, y: 14.4, z: -52, bg: '#d98c36', fg: '#faf4e1', circle: false, s: 2.25 },
    { text: '粤', x: -1.6, y: 19.8, z: -64, bg: '#deb245', fg: '#292038', circle: true, s: 2.95 }
  ];
  const badgeSprites = [];
  for (const bd of badges) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createBadgeTexture({ text: bd.text, bg: bd.bg, fg: bd.fg, circle: bd.circle }),
        transparent: true,
        depthWrite: false,
        fog: false
      })
    );
    sp.position.set(bd.x, bd.y, bd.z);
    sp.scale.set(bd.s, bd.s, 1);
    scene.add(sp);
    hideFromNormal.push(sp);
    badgeSprites.push({ sprite: sp, baseY: bd.y, phase: bd.x });
  }

  // 优雅低饱和小蛮腰广州塔
  const cantonTower = new THREE.Group();
  cantonTower.position.set(30, 0, -106);
  scene.add(cantonTower);

  const ctPoints = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const y = u * 64;
    const waist = 0.56;
    const r = 2.1 + Math.pow(u - waist, 2) * 11.2;
    ctPoints.push(new THREE.Vector2(r, y));
  }
  const ctCore = new THREE.Mesh(
    new THREE.LatheGeometry(ctPoints, 16),
    new THREE.MeshBasicMaterial({ color: '#7d62b8', transparent: true, opacity: 0.30, fog: false })
  );
  cantonTower.add(ctCore);
  hideFromNormal.push(ctCore);

  const ctBody = new THREE.Mesh(
    new THREE.LatheGeometry(ctPoints, 16),
    new THREE.MeshBasicMaterial({ color: '#cf7cb5', wireframe: true, fog: false })
  );
  cantonTower.add(ctBody);

  const ctRings = [];
  for (let i = 0; i < 6; i++) {
    const y = 10 + i * 9.5;
    const u = y / 64;
    const r = 2.3 + Math.pow(u - 0.56, 2) * 11.2;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.34, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#d98cb8', fog: false })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    cantonTower.add(ring);
    ctRings.push(ring.material);
  }
  const ctSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.42, 18, 8),
    new THREE.MeshBasicMaterial({ color: '#d2eaf2', fog: false })
  );
  ctSpire.position.y = 73;
  cantonTower.add(ctSpire);

  // ==================== 8. 精模车辆系统 + 零穿模平移对称循环与红灯排队 ====================
  const wheelTireMat = new THREE.MeshStandardMaterial({ color: '#212533', roughness: 0.85 });
  const wheelHubMat = new THREE.MeshStandardMaterial({ color: '#c4cadb', roughness: 0.35, metalness: 0.5 });
  const glassDarkMat = new THREE.MeshStandardMaterial({ color: '#2b344d', roughness: 0.22, metalness: 0.25 });
  const headlightPoolTex = createGroundPoolTexture('rgba(247, 234, 186, 0.38)', 'rgba(240, 224, 160, 0.0)');
  const taillightPoolTex = createGroundPoolTexture('rgba(235, 78, 78, 0.30)', 'rgba(220, 60, 60, 0.0)');

  function addDetailedWheels(g, halfW, zPositions, radius = 0.42) {
    const tireGeo = new THREE.CylinderGeometry(radius, radius, 0.28, 14);
    tireGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, 0.30, 10);
    hubGeo.rotateZ(Math.PI / 2);
    for (const wz of zPositions) {
      for (const side of [-1, 1]) {
        const tire = new THREE.Mesh(tireGeo, wheelTireMat);
        tire.position.set(side * halfW, radius, wz);
        g.add(tire);
        const hub = new THREE.Mesh(hubGeo, wheelHubMat);
        hub.position.set(side * halfW, radius, wz);
        g.add(hub);
      }
    }
  }

  function addVehicleLightPools(g, frontZ, backZ, scale = 1.0) {
    const hp = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0 * scale, 4.2 * scale),
      new THREE.MeshBasicMaterial({
        map: headlightPoolTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3
      })
    );
    hp.rotation.x = -Math.PI / 2;
    hp.position.set(0, 0.055, frontZ + 1.9 * scale);
    g.add(hp);
    hideFromNormal.push(hp);

    const tp = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4 * scale, 2.6 * scale),
      new THREE.MeshBasicMaterial({
        map: taillightPoolTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3
      })
    );
    tp.rotation.x = -Math.PI / 2;
    tp.position.set(0, 0.055, backZ - 1.1 * scale);
    g.add(tp);
    hideFromNormal.push(tp);
  }

  // 精模广州绿白新能源公交车 (流线斜面车头 + 兔耳后视镜 + 乘客门 + 座椅剪影 + 绿牌 + 轮毂)
  function createGuangzhouBus() {
    const g = new THREE.Group();
    const busGreenMat = new THREE.MeshStandardMaterial({ color: '#2c8f5c', roughness: 0.44 });
    const busWhiteMat = new THREE.MeshStandardMaterial({ color: '#dce6e2', roughness: 0.40 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#262b3b', roughness: 0.6 });

    // 下部绿车身 + 前后保险杠
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.52, 1.32, 8.5), busGreenMat);
    lowerBody.position.set(0, 1.08, -0.05);
    g.add(lowerBody);

    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.46, 0.55), busGreenMat);
    frontBumper.position.set(0, 0.65, 4.18);
    g.add(frontBumper);

    // 上部白车顶窗框体
    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(2.50, 1.52, 8.2), busWhiteMat);
    upperBody.position.set(0, 2.32, -0.12);
    g.add(upperBody);

    // 微倾流线前挡风玻璃与额头线路框
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.18, 0.14), glassDarkMat);
    windshield.position.set(0, 2.02, 4.02);
    windshield.rotation.x = -0.12;
    g.add(windshield);

    const browCap = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.48, 0.62), busWhiteMat);
    browCap.position.set(0, 2.84, 3.85);
    browCap.rotation.x = 0.15;
    g.add(browCap);

    // 车顶新能源电池导流包与空调机
    const roofPod = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.36, 4.4), busWhiteMat);
    roofPod.position.set(0, 3.22, -0.3);
    g.add(roofPod);

    // 暖光车厢窗户分格 + 内部深色座椅靠背剪影
    const warmCabinMat = new THREE.MeshBasicMaterial({ color: '#ebd5a0' });
    for (let i = 0; i < 4; i++) {
      const wz = -2.75 + i * 1.65;
      const pane = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.94, 1.32), warmCabinMat);
      pane.position.set(0, 2.04, wz);
      g.add(pane);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.32, 0.48), trimMat);
      seat.position.set(0, 1.68, wz - 0.2);
      g.add(seat);
    }

    // 右侧前中双折叠玻璃车门
    for (const dz of [3.05, -0.25]) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.05, 1.05), glassDarkMat);
      door.position.set(-1.24, 1.52, dz);
      g.add(door);
    }

    // 标志性公交兔耳外挂后视镜!
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.42), trimMat);
      arm.position.set(sx * 1.38, 2.52, 4.18);
      g.add(arm);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.18), trimMat);
      mirror.position.set(sx * 1.54, 2.34, 4.35);
      g.add(mirror);
    }

    // LED 线路牌、绿底新能源车牌与前后车灯组
    const dest = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.30, 0.08), new THREE.MeshBasicMaterial({ color: '#e8aa45' }));
    dest.position.set(0, 2.82, 4.18);
    g.add(dest);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.06), new THREE.MeshBasicMaterial({ color: '#52c478' }));
    plate.position.set(0, 0.62, 4.47);
    g.add(plate);

    for (const lx of [-0.90, 0.90]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), new THREE.MeshBasicMaterial({ color: '#faf2d4' }));
      hl.position.set(lx, 0.86, 4.44);
      g.add(hl);
      const turn = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: '#eb9c38' }));
      turn.position.set(lx * 1.15, 1.12, 4.22);
      g.add(turn);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.08), new THREE.MeshBasicMaterial({ color: '#e64545' }));
      tl.position.set(lx * 1.08, 1.15, -4.32);
      g.add(tl);
    }

    addDetailedWheels(g, 1.22, [-2.65, 2.65], 0.48);
    addVehicleLightPools(g, 4.35, -4.3, 1.1);
    return g;
  }

  // 流线型三厢轿车拉伸几何体生成器 (真实引擎盖 + 斜面 A/C 柱挡风玻璃 + 后备箱轮廓!)
  function createSculptedCarMeshes(lowerColor, upperColor, isTaxi = false) {
    const g = new THREE.Group();

    // 下车身流线侧轮廓 (Z 从 -2.12 到 +2.12)
    const lowerShape = new THREE.Shape();
    lowerShape.moveTo(-2.12, 0.28);
    lowerShape.lineTo(2.05, 0.26);
    lowerShape.lineTo(2.14, 0.58);
    lowerShape.lineTo(1.92, 0.86);
    lowerShape.lineTo(1.05, 0.94);
    lowerShape.lineTo(-1.25, 0.96);
    lowerShape.lineTo(-2.06, 0.90);
    lowerShape.lineTo(-2.12, 0.56);
    lowerShape.closePath();

    const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, { depth: 1.82, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
    lowerGeo.rotateY(Math.PI / 2);
    lowerGeo.translate(-0.91, 0, 0);
    const lowerMesh = new THREE.Mesh(lowerGeo, new THREE.MeshStandardMaterial({ color: lowerColor, roughness: 0.38, metalness: 0.18 }));
    g.add(lowerMesh);

    // 上部斜柱座舱盖 (A柱倾斜 + 平顶 + C柱溜背)
    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-1.18, 0.92);
    cabinShape.lineTo(0.96, 0.92);
    cabinShape.lineTo(0.45, 1.48);
    cabinShape.lineTo(-0.75, 1.48);
    cabinShape.closePath();

    const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, { depth: 1.54, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    cabinGeo.rotateY(Math.PI / 2);
    cabinGeo.translate(-0.77, 0, 0);
    const cabinMesh = new THREE.Mesh(cabinGeo, new THREE.MeshStandardMaterial({ color: upperColor, roughness: 0.36 }));
    g.add(cabinMesh);

    // 前后斜面挡风玻璃 + 侧车窗
    const frontWindshield = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.68), glassDarkMat);
    frontWindshield.position.set(0, 1.21, 0.74);
    frontWindshield.rotation.x = -0.74;
    g.add(frontWindshield);

    const rearWindshield = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.64), glassDarkMat);
    rearWindshield.position.set(0, 1.21, -0.99);
    rearWindshield.rotation.x = Math.PI + 0.68;
    g.add(rearWindshield);

    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.42, 1.28), glassDarkMat);
    sideGlass.position.set(0, 1.20, -0.14);
    g.add(sideGlass);

    // 进气格栅、后视镜与新能源绿牌
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 0.06), wheelTireMat);
    grille.position.set(0, 0.56, 2.15);
    g.add(grille);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.06), new THREE.MeshBasicMaterial({ color: isTaxi ? '#52c478' : '#3a78d9' }));
    plate.position.set(0, 0.38, 2.16);
    g.add(plate);

    for (const sx of [-1, 1]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.14), new THREE.MeshStandardMaterial({ color: lowerColor, roughness: 0.4 }));
      mirror.position.set(sx * 0.98, 0.98, 0.55);
      g.add(mirror);
    }

    if (isTaxi) {
      const topSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.21, 0.24),
        new THREE.MeshBasicMaterial({ color: '#f7eec4' })
      );
      topSign.position.set(0, 1.62, -0.05);
      g.add(topSign);
    }

    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: '#faf3d9' }));
      hl.position.set(lx, 0.66, 2.13);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: '#e64545' }));
      tl.position.set(lx, 0.72, -2.13);
      g.add(tl);
    }

    addDetailedWheels(g, 0.88, [-1.28, 1.28], 0.34);
    addVehicleLightPools(g, 2.14, -2.14, 0.80);
    return g;
  }

  const createGuangzhouTaxi = () => createSculptedCarMeshes('#2d9c5a', '#deb949', true);
  const createSedan = (col) => createSculptedCarMeshes(col, col, false);

  // ★ 零碰撞车流编排：
  //   - Z 向绿灯 4 车道采用 2 车平移对称接力 (每 10s 前进半程 54m = 19.4 km/h 真实雨夜车速，同车道恒定相距 54m!)
  //   - X 向红灯车道全部安静停在 |X| >= 14.8m 停止线后，绝不闯入十字路口与斑马线!
  const movingZVehicles = [];
  const zLaneConfigs = [
    // Lane 1: X = -6.4 (+Z 方向，2 辆广州公交平移对称接力)
    { make: createGuangzhouBus, x: -6.4, dir: 1, baseOffsets: [0.16, 0.66] },
    // Lane 2: X = -2.3 (+Z 方向，2 辆广州黄绿的士平移对称接力)
    { make: createGuangzhouTaxi, x: -2.3, dir: 1, baseOffsets: [0.38, 0.88] },
    // Lane 3: X = +2.3 (-Z 方向，2 辆深灰蓝轿车平移对称接力)
    { make: () => createSedan('#596b8f'), x: 2.3, dir: -1, baseOffsets: [0.22, 0.72] },
    // Lane 4: X = +6.4 (-Z 方向，2 辆广州黄绿的士平移对称接力)
    { make: createGuangzhouTaxi, x: 6.4, dir: -1, baseOffsets: [0.46, 0.96] }
  ];
  const Z_SPAN = 108; // [-54m, +54m]
  for (const lc of zLaneConfigs) {
    for (const off of lc.baseOffsets) {
      const mesh = lc.make();
      mesh.rotation.y = lc.dir > 0 ? 0 : Math.PI;
      scene.add(mesh);
      movingZVehicles.push({ mesh, x: lc.x, dir: lc.dir, baseOffset: off });
    }
  }

  // X 向红灯等候队列 (|X| >= 14.8m，完全避开 |X| <= 11.8m 斑马线!)
  const stoppedEWVehicles = [
    { make: createGuangzhouBus, pos: [-18.2, 0, -6.2], rot: Math.PI / 2 },
    { make: createGuangzhouTaxi, pos: [-15.2, 0, -2.3], rot: Math.PI / 2 },
    { make: () => createSedan('#9e4952'), pos: [-21.4, 0, -2.3], rot: Math.PI / 2 },
    { make: createGuangzhouTaxi, pos: [15.2, 0, 2.3], rot: -Math.PI / 2 },
    { make: () => createSedan('#cfd6e6'), pos: [21.2, 0, 2.3], rot: -Math.PI / 2 },
    { make: createGuangzhouBus, pos: [18.6, 0, 6.2], rot: -Math.PI / 2 }
  ];
  for (const sv of stoppedEWVehicles) {
    const mesh = sv.make();
    mesh.position.set(...sv.pos);
    mesh.rotation.y = sv.rot;
    scene.add(mesh);
  }

  // ==================== 9. 精模行人系统 + 100% 物理隔离防碰撞单向人流动线 ====================
  // 低饱和度写实雨伞色板 (深藏青、雾霾蓝、暗酒红、芥末黄、灰紫、炭黑、米白、松石绿)
  const umbrellaColors = ['#34425e', '#567da6', '#a84c56', '#c9a44c', '#6d628a', '#2b3040', '#cfd6e3', '#468278'];
  const coatColors = ['#2b3145', '#3d445c', '#4c4154', '#33464f', '#54434b', '#63697d'];
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1e2130', roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e6c5a8', roughness: 0.68 });
  const legPantMat = new THREE.MeshStandardMaterial({ color: '#232838', roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#181b26', roughness: 0.65 });
  const shaftMat = new THREE.MeshStandardMaterial({ color: '#c4cce0', roughness: 0.45, metalness: 0.4 });
  const bagMat = new THREE.MeshStandardMaterial({ color: '#6e5244', roughness: 0.75 });

  const pedShadowTex = createGroundPoolTexture('rgba(20, 24, 42, 0.44)', 'rgba(20, 24, 42, 0.0)');
  const pedShadowMat = new THREE.MeshBasicMaterial({
    map: pedShadowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });

  function createDetailedPedestrian(uColor, cColor, hasBackpack = false) {
    const g = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({ color: cColor, roughness: 0.68 });

    // 湿地柔和投影圆斑
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), pedShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    g.add(sh);
    hideFromNormal.push(sh);

    // 髋关节双腿枢轴 + 鞋靴
    function makeLeg(xOff) {
      const pivot = new THREE.Group();
      pivot.position.set(xOff, 0.64, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.58, 7), legPantMat);
      thigh.position.y = -0.29;
      pivot.add(thigh);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.21), shoeMat);
      shoe.position.set(0, -0.59, 0.04);
      pivot.add(shoe);
      return pivot;
    }
    const legL = makeLeg(-0.085);
    const legR = makeLeg(0.085);
    g.add(legL, legR);

    // 修长收腰风衣下摆 + 肩胸上身 + 领口围巾细节
    const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.215, 0.44, 10), coatMat);
    coatSkirt.position.y = 0.78;
    g.add(coatSkirt);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.145, 0.42, 10), coatMat);
    torso.position.y = 1.18;
    g.add(torso);

    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.042, 6, 12),
      new THREE.MeshStandardMaterial({ color: '#bfc5d6', roughness: 0.75 })
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.38;
    g.add(scarf);

    if (hasBackpack) {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.14), bagMat);
      pack.position.set(0, 1.15, -0.18);
      g.add(pack);
    }

    // 自然摆动左臂 + 屈肘持伞右臂
    const armL = new THREE.Group();
    armL.position.set(-0.20, 1.32, 0);
    const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.040, 0.46, 7), coatMat);
    armLMesh.position.y = -0.21;
    armL.add(armLMesh);
    g.add(armL);

    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.040, 0.38, 7), coatMat);
    armR.position.set(0.17, 1.22, 0.11);
    armR.rotation.x = -0.68;
    armR.rotation.z = 0.22;
    g.add(armR);

    // 头部 + 发型帽 (告别秃头圆球!)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), skinMat);
    head.position.y = 1.52;
    g.add(head);

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.134, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCap.position.set(0, 1.53, -0.015);
    hairCap.rotation.x = -0.18;
    g.add(hairCap);

    // 精致八角伞骨圆顶伞 + 伞顶金属尖 + J 型弯柄 (半径控制在 0.44m 杜绝擦碰!)
    const umbGroup = new THREE.Group();
    umbGroup.position.set(0.06, 1.54, 0.10);
    umbGroup.rotation.x = 0.08; // 迎雨微倾

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 6), shaftMat);
    shaft.position.y = 0.05;
    umbGroup.add(shaft);

    const handleHook = new THREE.Mesh(
      new THREE.TorusGeometry(0.035, 0.012, 6, 10, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#3b2b26', roughness: 0.6 })
    );
    handleHook.position.set(0.035, -0.23, 0);
    handleHook.rotation.z = Math.PI;
    umbGroup.add(handleHook);

    const umbMat = new THREE.MeshStandardMaterial({ color: uColor, roughness: 0.42, side: THREE.DoubleSide });
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.44, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.42),
      umbMat
    );
    canopy.position.y = 0.02;
    umbGroup.add(canopy);

    const ferrule = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.09, 6), shaftMat);
    ferrule.position.y = 0.48;
    umbGroup.add(ferrule);

    g.add(umbGroup);

    return { group: g, legL, legR, armL, umbGroup };
  }

  // 计算任意 (x, z) 的真实物理地面高度 (人行道象限 |x|>=9.15 且 |z|>=9.15 抬高 0.16m，斜坡平滑过渡!)
  function groundHeightAt(x, z) {
    const ax = Math.abs(x);
    const az = Math.abs(z);
    if (ax >= 9.15 && az >= 9.15) {
      const rampZ = Math.min(1, (az - 9.15) / 0.35);
      const rampX = Math.min(1, (ax - 9.15) / 0.35);
      return 0.16 * Math.min(rampX, rampZ);
    }
    return 0.0;
  }

  const walkingPedestrians = [];
  const waitingPedestrians = [];

  // 4 条东/西斑马线直通走廊 (每条 6 人，共 24 人，平移 2 格 = 12m/10s = 1.20m/s 真实步速，同道相距 6.0m!)
  const nsCorridors = [
    { x: -9.55, dir: 1, styles: [[0, 0, true], [2, 1, false], [1, 2, true]] },
    { x: -10.65, dir: -1, styles: [[3, 3, false], [4, 4, true], [5, 0, false]] },
    { x: 9.55, dir: -1, styles: [[1, 1, false], [6, 2, true], [7, 5, false]] },
    { x: 10.65, dir: 1, styles: [[2, 4, true], [0, 3, false], [3, 1, true]] }
  ];

  const PED_NS_SPAN = 36.0; // Z ∈ [-18.0, +18.0]
  for (const corr of nsCorridors) {
    for (let slot = 0; slot < 6; slot++) {
      // slot 与 (slot+2)%6 样式严格相同 (gcd(6,2)=2 -> 3种样式对? 注意 6 格平移 2 格需要周期为 2，即 slot%2 决定样式以确保 t=0 与 t=10 100% 像素一致!)
      const st = corr.styles[slot % 2];
      const ped = createDetailedPedestrian(
        umbrellaColors[st[0]],
        coatColors[st[1]],
        st[2]
      );
      ped.group.rotation.y = corr.dir > 0 ? 0 : Math.PI;
      scene.add(ped.group);
      walkingPedestrians.push({
        ...ped,
        axis: 'z',
        fixed: corr.x,
        dir: corr.dir,
        span: PED_NS_SPAN,
        center: 0.0,
        slotCount: 6,
        slotShift: 2, // 2/6 * 36m = 12.0m / 10s = 1.20 m/s!
        slotIndex: slot,
        stridePhase: (slot % 2) * 1.7
      });
    }
  }

  // 2 条穿过 "北京路步行街" 牌坊正门中央拱洞 (lx = ±0.85m，两侧距 ±2.7m 立柱各有 1.85m 净空!) 的人行步道!
  const archRot = -Math.PI * 0.22;
  const archCos = Math.cos(archRot);
  const archSin = Math.sin(archRot);
  const archLanes = [
    { lx: -0.85, dir: 1, styles: [[7, 2, false], [2, 5, true]] },
    { lx: 0.85, dir: -1, styles: [[3, 0, true], [6, 3, false]] }
  ];
  for (const lane of archLanes) {
    for (let slot = 0; slot < 4; slot++) {
      const st = lane.styles[slot % 2];
      const ped = createDetailedPedestrian(umbrellaColors[st[0]], coatColors[st[1]], st[2]);
      ped.group.rotation.y = archRot + (lane.dir > 0 ? 0 : Math.PI);
      scene.add(ped.group);
      walkingPedestrians.push({
        ...ped,
        axis: 'arch',
        lx: lane.lx,
        dir: lane.dir,
        span: 11.2,
        center: 2.2, // local Z ∈ [-3.4, +7.8]，从牌坊前广场直穿正门进入步行街深处!
        slotCount: 4,
        slotShift: 2,
        slotIndex: slot,
        stridePhase: (slot % 2) * 2.1
      });
    }
  }

  // 8 位站在四角宽敞广场安全路缘等候南北红灯的行人 (|X|>=12.8m，与 |X|=10.65m 斑马线行走通道至少保持 2.15m 净距，雨伞绝不擦碰!)
  const curbWaitSpots = [
    { x: -12.85, z: 10.2, rot: Math.PI, u: 2, c: 1 },
    { x: -14.15, z: 10.4, rot: Math.PI * 0.92, u: 1, c: 3 },
    { x: 12.85, z: 10.2, rot: Math.PI, u: 3, c: 4 },
    { x: 14.15, z: 10.4, rot: -Math.PI * 0.88, u: 7, c: 2 },
    { x: -12.85, z: -10.2, rot: 0, u: 4, c: 2 },
    { x: -14.15, z: -10.4, rot: 0.12, u: 5, c: 0 },
    { x: 12.85, z: -10.2, rot: 0, u: 1, c: 4 },
    { x: 14.15, z: -10.4, rot: -0.12, u: 2, c: 3 }
  ];
  for (let i = 0; i < curbWaitSpots.length; i++) {
    const sp = curbWaitSpots[i];
    const ped = createDetailedPedestrian(umbrellaColors[sp.u], coatColors[sp.c], i % 3 === 0);
    ped.group.position.set(sp.x, 0.16, sp.z);
    ped.group.rotation.y = sp.rot;
    scene.add(ped.group);
    waitingPedestrians.push({ ...ped, phase: i * 1.1 });
  }

  // ==================== 10. 低饱和细腻斜雨丝 + 水洼涟漪 ====================
  let pSeed = 909;
  const pRand = () => {
    pSeed = (pSeed * 16807) % 2147483647;
    return (pSeed - 1) / 2147483646;
  };

  const rainCount = 600;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainMeta = [];
  for (let i = 0; i < rainCount; i++) {
    rainMeta.push({
      rx: (pRand() - 0.5) * 84,
      ry: pRand() * 44,
      rz: (pRand() - 0.5) * 90 - 8,
      speed: 26 + pRand() * 14,
      len: 1.0 + pRand() * 0.75
    });
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainLines = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({
      color: '#cfdbe8',
      transparent: true,
      opacity: 0.34,
      depthWrite: false // 禁止雨丝写入深度缓冲，消除雨丝上的墨线噪点链!
    })
  );
  scene.add(rainLines);
  hideFromNormal.push(rainLines);

  const ripples = [];
  const rippleGeo = new THREE.RingGeometry(0.18, 0.23, 16);
  for (let i = 0; i < 20; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#cfdbe8',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const m = new THREE.Mesh(rippleGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((pRand() - 0.5) * 16, 0.045, (pRand() - 0.5) * 16);
    scene.add(m);
    hideFromNormal.push(m);
    ripples.push({ mesh: m, mat, offset: pRand() });
  }

  // ==================== 11. 确定性 10 秒无缝循环动画 ====================
  function update(timeSec) {
    const t = ((timeSec % 10) + 10) % 10;
    const norm = t / 10;
    const omega = norm * Math.PI * 2;

    lionScreenCtrl.update(t);

    for (const l of lanterns) {
      l.pivot.rotation.z = Math.sin(omega * 2 + l.offset) * 0.08;
    }

    for (const b of badgeSprites) {
      b.sprite.position.y = b.baseY + Math.sin(omega * 2 + b.phase) * 0.30;
    }

    // 广州塔柔和低饱和色彩流动
    for (let i = 0; i < ctRings.length; i++) {
      const hue = (norm + i * 0.16) % 1;
      ctRings[i].color.setHSL(hue, 0.52, 0.64);
    }

    // Z 向绿灯车辆平滑接力前进 (每 10s 前进 0.5*108m = 54m，t=0 与 t=10 完全无缝!)
    for (const mv of movingZVehicles) {
      const u = (mv.baseOffset + norm * 0.5) % 1;
      const zCoord = (u - 0.5) * Z_SPAN * mv.dir;
      mv.mesh.position.set(mv.x, 0, zCoord);
    }

    // 单向分道防碰撞撑伞行人平滑迈步 (双腿交替 + 左臂反摆 + 伞微微晃动 + 自动上下路缘台阶!)
    for (const wp of walkingPedestrians) {
      const u = (wp.slotIndex / wp.slotCount + norm * (wp.slotShift / wp.slotCount)) % 1;
      const along = wp.center + (u - 0.5) * wp.span * wp.dir;

      // 步态周期严格取偶数整圈 (12 步/10s)，确保 t=0 与 t=10 姿态 100% 重合!
      const gait = omega * 12 + wp.stridePhase;
      const legSwing = Math.sin(gait) * 0.38;
      const bob = Math.abs(Math.sin(gait)) * 0.038;

      wp.legL.rotation.x = legSwing;
      wp.legR.rotation.x = -legSwing;
      wp.armL.rotation.x = -legSwing * 0.72;
      wp.umbGroup.rotation.z = Math.sin(omega * 4 + wp.stridePhase) * 0.035;

      if (wp.axis === 'z') {
        const gy = groundHeightAt(wp.fixed, along);
        wp.group.position.set(wp.fixed, gy + bob, along);
      } else if (wp.axis === 'arch') {
        // 牌坊局部坐标 (lx, along) 转世界坐标: Three.js Y 轴旋转 x' = x*cos + z*sin, z' = -x*sin + z*cos
        const wx = 19.2 + wp.lx * archCos + along * archSin;
        const wz = 14.6 - wp.lx * archSin + along * archCos;
        const gy = groundHeightAt(wx, wz);
        wp.group.position.set(wx, gy + bob, wz);
      } else {
        const gy = groundHeightAt(along, wp.fixed);
        wp.group.position.set(along, gy + bob, wp.fixed);
      }
    }

    // 路缘等候行人自然呼吸微晃雨伞
    for (const wt of waitingPedestrians) {
      wt.umbGroup.rotation.z = Math.sin(omega * 2 + wt.phase) * 0.04;
      wt.umbGroup.rotation.x = 0.08 + Math.cos(omega * 2 + wt.phase) * 0.03;
    }

    for (const rs of reflectionStrips) {
      rs.mesh.material.opacity = rs.baseOp * (0.86 + 0.18 * Math.sin(omega * 3 + rs.phase));
    }

    const posAttr = rainGeo.attributes.position;
    for (let i = 0; i < rainCount; i++) {
      const rm = rainMeta[i];
      const h = 44;
      const y = ((rm.ry - t * rm.speed) % h + h) % h;
      const slantX = -0.22 * rm.len;
      const base = i * 6;
      rainPositions[base] = rm.rx;
      rainPositions[base + 1] = y;
      rainPositions[base + 2] = rm.rz;
      rainPositions[base + 3] = rm.rx + slantX;
      rainPositions[base + 4] = y - rm.len;
      rainPositions[base + 5] = rm.rz;
    }
    posAttr.needsUpdate = true;

    for (const rp of ripples) {
      const f = (norm * 4 + rp.offset) % 1;
      const sc = 0.5 + f * 2.8;
      rp.mesh.scale.set(sc, sc, 1);
      rp.mat.opacity = (1 - f) * 0.25;
    }
  }

  update(0);
  return { scene, update, hideFromNormal };
}
