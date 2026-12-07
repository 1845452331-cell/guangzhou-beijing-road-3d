import * as THREE from 'three';

/**
 * 低饱和度电影级雨夜插画后处理管线 (对标原版《雨夜国贸》克制高级的冷灰蓝调):
 * 1. 法线 + 深度 Sobel 墨线描边
 * 2. 急甩卡点径向动态模糊 + 节拍微光呼吸 (uBeatPulse)
 * 3. 低饱和度胶片调色 (uSaturation 默认 0.68，压低刺眼糖果色，保留温润暖黄灯光层次!)
 */
export function createPostPipeline(renderer) {
  // 使用 32-bit 浮点深度纹理 (消除 16-bit 深度量化导致的路面条纹闪烁!)
  const depthTexture = new THREE.DepthTexture(1280, 720);
  depthTexture.type = THREE.FloatType;

  const colorRT = new THREE.WebGLRenderTarget(1280, 720, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.HalfFloatType,
    depthTexture,
    depthBuffer: true
  });

  const normalRT = new THREE.WebGLRenderTarget(1280, 720, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: true
  });

  const normalOverrideMat = new THREE.MeshNormalMaterial();

  const quadScene = new THREE.Scene();
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    tDiffuse: { value: colorRT.texture },
    tNormal: { value: normalRT.texture },
    tDepth: { value: depthTexture },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uCameraNear: { value: 0.4 },
    uCameraFar: { value: 580.0 },
    uBlurAmount: { value: 0.0 },
    uExposure: { value: 1.15 },
    uSaturation: { value: 0.68 },
    uBeatPulse: { value: 0.0 },
    uBloomStrength: { value: 0.32 },
    uOutlineStrength: { value: 0.65 },
    uPixelSnap: { value: 1.5 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      #include <packing>

      uniform sampler2D tDiffuse;
      uniform sampler2D tNormal;
      uniform sampler2D tDepth;
      uniform vec2 uResolution;
      uniform float uCameraNear;
      uniform float uCameraFar;
      uniform float uBlurAmount;
      uniform float uExposure;
      uniform float uSaturation;
      uniform float uBeatPulse;
      uniform float uBloomStrength;
      uniform float uOutlineStrength;
      uniform float uPixelSnap;
      varying vec2 vUv;

      float getLinearDepth(vec2 uv) {
        float fragCoordZ = texture2D(tDepth, uv).x;
        return perspectiveDepthToViewZ(fragCoordZ, uCameraNear, uCameraFar);
      }

      vec3 cinematicToneMap(vec3 x) {
        vec3 mapped = x / (vec3(1.0) + x * 0.56);
        return clamp(mapped, 0.0, 1.0);
      }

      void main() {
        vec2 uv = vUv;
        if (uPixelSnap > 1.05) {
          vec2 grid = uResolution / uPixelSnap;
          uv = (floor(vUv * grid) + 0.5) / grid;
        }
        vec2 texel = 1.0 / uResolution;

        vec3 base = texture2D(tDiffuse, uv).rgb;

        // 1. 急甩卡点径向动态模糊
        if (uBlurAmount > 0.006) {
          vec2 dir = (uv - vec2(0.5)) * uBlurAmount * 0.060;
          vec3 accum = base;
          float total = 1.0;
          for (int i = 1; i <= 6; i++) {
            float w = 1.0 - float(i) * 0.12;
            float f = float(i) / 6.0;
            accum += texture2D(tDiffuse, clamp(uv - dir * f, 0.002, 0.998)).rgb * w;
            accum += texture2D(tDiffuse, clamp(uv + dir * f * 0.45, 0.002, 0.998)).rgb * (w * 0.5);
            total += w * 1.5;
          }
          base = accum / total;
        }

        // 2. 法线 + 深度 Sobel 墨线轮廓 (沉稳冷灰靛墨线)
        float edgeMask = 0.0;
        if (uOutlineStrength > 0.01 && uBlurAmount < 0.52) {
          vec2 stepUv = texel * max(1.0, uPixelSnap * 0.85);
          vec3 nC = texture2D(tNormal, uv).rgb;
          vec3 nL = texture2D(tNormal, uv + vec2(-stepUv.x, 0.0)).rgb;
          vec3 nR = texture2D(tNormal, uv + vec2( stepUv.x, 0.0)).rgb;
          vec3 nU = texture2D(tNormal, uv + vec2(0.0,  stepUv.y)).rgb;
          vec3 nD = texture2D(tNormal, uv + vec2(0.0, -stepUv.y)).rgb;

          float normalDiff = length(nL - nR) + length(nU - nD);
          float normalEdge = smoothstep(0.22, 0.56, normalDiff);

          float dC = getLinearDepth(uv);
          float dL = getLinearDepth(uv + vec2(-stepUv.x, 0.0));
          float dR = getLinearDepth(uv + vec2( stepUv.x, 0.0));
          float dU = getLinearDepth(uv + vec2(0.0,  stepUv.y));
          float dD = getLinearDepth(uv + vec2(0.0, -stepUv.y));

          float refD = max(abs(dC), 1.0);
          float depthDiff = (abs(dL - dR) + abs(dU - dD)) / refD;
          // 斜掠视角下平面深度自然梯度较大，结合视空间法线 Z 分量抑制平面伪边缘闪烁
          float viewGrazing = clamp(abs(nC.z * 2.0 - 1.0), 0.25, 1.0);
          float depthEdge = smoothstep(0.045 / viewGrazing, 0.12 / viewGrazing, depthDiff);

          float skyFade = 1.0 - smoothstep(uCameraFar * 0.72, uCameraFar * 0.92, abs(dC));
          float baseLum = dot(base, vec3(0.299, 0.587, 0.114));
          float emissiveProtect = 1.0 - smoothstep(0.92, 1.55, baseLum) * 0.65;

          edgeMask = max(normalEdge * 0.85, depthEdge) * skyFade * emissiveProtect * (1.0 - uBlurAmount * 1.9);
        }

        vec3 inkColor = vec3(0.14, 0.16, 0.24);
        vec3 lined = mix(base, inkColor, clamp(edgeMask * uOutlineStrength, 0.0, 0.78));

        // 3. 柔和霓虹光晕 + 随音乐鼓点轻微呼吸辉光
        vec3 bloom = vec3(0.0);
        vec2 offsets[8];
        offsets[0] = vec2( 2.0,  0.0);
        offsets[1] = vec2(-2.0,  0.0);
        offsets[2] = vec2( 0.0,  2.0);
        offsets[3] = vec2( 0.0, -2.0);
        offsets[4] = vec2( 3.5,  3.5);
        offsets[5] = vec2(-3.5,  3.5);
        offsets[6] = vec2( 3.5, -3.5);
        offsets[7] = vec2(-3.5, -3.5);

        for (int i = 0; i < 8; i++) {
          vec3 s = texture2D(tDiffuse, clamp(uv + offsets[i] * texel * 2.2, 0.002, 0.998)).rgb;
          float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
          bloom += s * smoothstep(0.64, 1.38, lum);
        }
        bloom /= 8.0;

        float dynamicBloom = uBloomStrength * (1.0 + uBeatPulse * 0.28);
        vec3 col = lined + bloom * dynamicBloom;

        // 4. 电影级低饱和冷灰蓝调分级 (复刻原版《雨夜国贸》高级灰蓝雨夜感，不艳不腻!)
        col = col * uExposure + vec3(0.028, 0.032, 0.052);
        col = cinematicToneMap(col);

        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        // 对暗部与冷色环境进一步收敛饱和度，暖光源保留温和余韵
        float warmWeight = clamp((col.r - col.b) * 1.4, 0.0, 0.35);
        float effSat = uSaturation + warmWeight * 0.16;
        col = mix(vec3(luma), col, effSat);

        // 注入极轻微冷青灰胶片空气感，统合全画面色调
        vec3 slateTint = vec3(0.95, 0.97, 1.03);
        col = mix(col, col * slateTint, 0.35);

        float dist = distance(vUv, vec2(0.5));
        float vig = smoothstep(1.10, 0.42, dist);
        col *= mix(0.93, 1.0, vig);

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quadScene.add(quad);

  let currentPixelScale = 1.5;

  function resize(cssW, cssH, pixelScale = currentPixelScale) {
    currentPixelScale = pixelScale;
    const w = Math.max(320, Math.round(cssW));
    const h = Math.max(240, Math.round(cssH));
    colorRT.setSize(w, h);
    normalRT.setSize(w, h);
    uniforms.uResolution.value.set(w, h);
    uniforms.uPixelSnap.value = pixelScale;
  }

  function render(scene, camera, {
    blur = 0,
    exposure = 1.15,
    saturation = 0.68,
    beatPulse = 0,
    hideFromNormal = []
  } = {}) {
    uniforms.uBlurAmount.value = blur;
    uniforms.uExposure.value = exposure;
    uniforms.uSaturation.value = saturation;
    uniforms.uBeatPulse.value = beatPulse;
    uniforms.uCameraNear.value = camera.near;
    uniforms.uCameraFar.value = camera.far;

    renderer.setRenderTarget(colorRT);
    renderer.render(scene, camera);

    const prevVisibility = hideFromNormal.map((obj) => obj.visible);
    for (const obj of hideFromNormal) obj.visible = false;

    const prevBg = scene.background;
    scene.background = null;
    scene.overrideMaterial = normalOverrideMat;
    renderer.setRenderTarget(normalRT);
    renderer.setClearColor(0x8080ff, 1);
    renderer.clear();
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    scene.background = prevBg;

    for (let i = 0; i < hideFromNormal.length; i++) {
      hideFromNormal[i].visible = prevVisibility[i];
    }

    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCamera);
  }

  return { resize, render };
}
