// アニメ塗り：3段の影と墨の輪郭線。猫は canvas の模様（体・頭・顔）を写す。
import { T } from './assets.js';
const ramp = (() => { const d = new Uint8Array([150, 150, 205, 255, 255]); const t = new T.DataTexture(d, 5, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
export const tex = (c, o = {}) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; Object.assign(t, o); return t; };
export const toon = (o = {}) => new T.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...o });
const RIM = `outgoingLight += vec3(1.0,0.93,0.82) * smoothstep(0.62, 0.95, 1.0 - max(0.0, dot(normalize(vViewPosition), normal))) * 0.16;`;

// 猫の塗り：u.body・u.head・u.face と、表情の番号 u.ex
export function catMat(info) {
  const m = toon(); const u = { tBody: { value: null }, tHead: { value: null }, tFace: { value: null }, uEx: { value: 0 }, uInfo: { value: new T.Vector4(info.hy, info.hr, info.hz, 0) }, uTint: { value: new T.Color(1, 1, 1) } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; varying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position; vH = 0.0; for (int i=0;i<4;i++) { float b = float(skinIndex[i]); if (b==2.0||b>=10.0) vH += skinWeight[i]; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; varying float vH; uniform sampler2D tBody; uniform sampler2D tHead; uniform sampler2D tFace; uniform float uEx; uniform vec4 uInfo; uniform vec3 uTint;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 cb = texture2D(tBody, vec2((vR.z+0.6)/1.05, vR.y/0.95)).rgb;
        float back = step(vR.z, uInfo.z - 0.015); vec2 hu = clamp(vec2((vR.x+0.42)/0.84, (vR.y-0.2)/0.85), 0.004, 0.996);
        vec3 ch = texture2D(tHead, vec2(hu.x*0.5 + back*0.5, hu.y)).rgb;
        vec3 cc = mix(cb, ch, smoothstep(0.35,0.65,vH));
        vec2 f = vec2(vR.x, vR.y-(uInfo.x-uInfo.y*0.1)) / (uInfo.y*1.06) * 0.5 + 0.5;
        if (vH>0.5 && vR.z>uInfo.z+uInfo.y*0.12 && f.x>0.01&&f.x<0.99&&f.y>0.01&&f.y<0.99) { float ex=floor(uEx+0.5); vec2 q = (vec2(mod(ex,4.0), 1.0-floor(ex/4.0)) + f) / vec2(4.0,2.0); vec4 fc = texture2D(tFace, q); cc = mix(cc, fc.rgb/max(fc.a,0.001)*step(0.001,fc.a), fc.a); }
        diffuseColor.rgb *= cc * uTint;`)
      .replace('#include <opaque_fragment>', `${RIM}\n#include <opaque_fragment>`);
  };
  return m;
}
export function rimToon(o) { const m = toon(o); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `${RIM}\n#include <opaque_fragment>`); }; return m; }
// 顔だけを貼る塗り（大猫・配達の子）。face の範囲は info＝中心 y・半径・この z より前
export function faceMat(sheet, info, o = {}) {
  const m = toon(o); const u = { tFace: { value: sheet }, uEx: { value: 0 }, uInfo: { value: new T.Vector4(...info) } }; m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; uniform sampler2D tFace; uniform float uEx; uniform vec4 uInfo;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 f = vec2(vR.x, vR.y-uInfo.x)/uInfo.y*0.5+0.5; if (vR.z>uInfo.z && f.x>0.01&&f.x<0.99&&f.y>0.01&&f.y<0.99) { float ex=floor(uEx+0.5); vec4 fc=texture2D(tFace,(vec2(mod(ex,4.0),1.0-floor(ex/4.0))+f)/vec2(4.0,2.0)); diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb/max(fc.a,0.001)*step(0.001,fc.a), fc.a); }`)
      .replace('#include <opaque_fragment>', `${RIM}\n#include <opaque_fragment>`);
  };
  return m;
}
// 輪郭線：裏返した皮を少しふくらませる
export function inkMat(w = 0.012, color = '#3b2430') {
  const m = new T.MeshBasicMaterial({ color, side: T.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normalize(normal) * ${w.toFixed(4)};`); }; m.customProgramCacheKey = () => `ink${w}`; return m;
}
