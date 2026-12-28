// O orbe da Lara desenhado pelo próprio OpenCode Desktop (placa de vídeo). São os mesmos quatro visuais do orbe.js.
// Parâmetros (init.js): 0 tempo, 1 voz, 2 ouvindo, 3 falando, 4 pensando, 5 conectando, 6 erro, 7 vivo, 8-10 cor A, 11-13 cor B, 14-16 cor C, 17 visual
var<private> T: f32; var<private> V: f32; var<private> A: vec3<f32>; var<private> B: vec3<f32>; var<private> C: vec3<f32>;
const BR = vec3<f32>(1.0);

fn ss(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
fn acaso(x: f32) -> f32 { return fract(sin(x * 127.1 + 3.7) * 43758.5453); }
fn acaso3(q: vec3<f32>) -> f32 { var p = fract(q * vec3<f32>(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
fn giro(a: f32) -> mat2x2<f32> { let c = cos(a); let s = sin(a); return mat2x2<f32>(c, -s, s, c); }
fn ruido(p: vec3<f32>) -> f32 {
  let i = floor(p); var f = fract(p); f = f * f * (3.0 - 2.0 * f); let e = vec2<f32>(0.0, 1.0);
  return mix(mix(mix(acaso3(i), acaso3(i + e.yxx), f.x), mix(acaso3(i + e.xyx), acaso3(i + e.yyx), f.x), f.y),
             mix(mix(acaso3(i + e.xxy), acaso3(i + e.yxy), f.x), mix(acaso3(i + e.xyy), acaso3(i + e.yyy), f.x), f.y), f.z);
}
fn nuvem(q: vec3<f32>) -> f32 { var p = q; var v = 0.0; var a = 0.5; for (var i = 0; i < 4; i++) { v += a * ruido(p); p = p * 2.03 + 4.7; a *= 0.5; } return v / 0.9375; }

fn seda(n: vec3<f32>) -> vec3<f32> { // fitas de luz dobrando dentro do vidro
  var q = n.xy * (1.45 - 0.55 * n.z); q = q * giro(0.35 * sin(T * 0.13)); var c = A * 0.10 + C * 0.05; var s = 0.0;
  for (var i = 0; i < 6; i++) {
    let f = f32(i); let y = q.y * 1.25 + sin(q.x * 1.9 + T * 0.55 + f * 1.15) * 0.42 + sin(q.x * 3.4 - T * 0.38 + f * 2.1) * 0.16 + (f - 2.5) * 0.15;
    let l = exp(-abs(y) * (7.5 - 3.0 * V)) + 0.32 * ss(0.34, 0.0, y) * ss(-0.02, 0.05, y);
    let k = mix(mix(A, B, 0.5 + 0.5 * sin(f * 1.1 + q.x * 1.4 + T * 0.3)), C, 0.5 + 0.5 * sin(f * 1.9 - T * 0.24 + q.y * 1.6)); c += k * l * (0.42 + 0.5 * V); s += l;
  }
  return c + BR * pow(min(s * 0.28, 1.0), 5.0) * 0.35;
}
fn oceano(n: vec3<f32>) -> vec3<f32> { // água com luz do sol passando e bolhas subindo
  let q = n.xy * (1.35 - 0.4 * n.z); let m = 0.10 * sin(q.x * 3.2 + T * 1.1) + 0.05 * sin(q.x * 6.3 - T * 1.6) + V * 0.10 * sin(q.x * 9.0 - T * 5.0); let agua = ss(0.40, 0.36, q.y - m - 0.06);
  var u = q * 2.3; for (var i = 0; i < 4; i++) { let f = f32(i) + 1.0; u += vec2<f32>(sin(u.y * 1.3 + T * 0.42 * f), cos(u.x * 1.2 - T * 0.36 * f)) * 0.42; }
  let k = pow(0.5 + 0.5 * sin(u.x * 1.7 + u.y * 1.9), 5.0);
  var c = mix(A * 0.22, mix(A, B, 0.62), ss(-1.0, 0.55, q.y)) + C * k * (0.38 + 0.7 * V) * (0.55 + 0.45 * q.y); c += C * exp(-abs(q.y - m - 0.42) * 34.0) * 0.7;
  for (var i = 0; i < 7; i++) {
    let f = f32(i); let h = acaso(f * 7.3); let y = fract(h + T * (0.07 + 0.07 * acaso(f * 3.1)) * 1.4); let b = vec2<f32>((acaso(f * 1.7) - 0.5) * 1.3 + 0.05 * sin(T * 2.0 + f), y * 1.5 - 1.05);
    let r = 0.026 + 0.03 * h; let d = length(q - b); c += C * (ss(r, r * 0.72, d) * 0.16 + exp(-abs(d - r) * 150.0) * 0.6) * ss(0.36, 0.2, b.y);
  }
  return mix(A * 0.09 + B * 0.07 * (1.0 - q.y), c, agua);
}
fn brasa(n: vec3<f32>) -> vec3<f32> { // casca escura rachando com luz por dentro
  var s = n; let x = s.xz * giro(T * 0.13); s = vec3<f32>(x.x, s.y, x.y); let y = s.xy * giro(0.3); s = vec3<f32>(y.x, y.y, s.z);
  let a = nuvem(s * 2.1 + vec3<f32>(0.0, -T * 0.07, 0.0)); let r = max(1.0 - abs(2.0 * nuvem(s * 2.7 + a * 1.5 + T * 0.035) - 1.0), 0.0001);
  var c = vec3<f32>(0.045, 0.02, 0.03) + A * 0.13 * a; c += A * pow(r, 3.2) * (0.34 + 0.6 * V); c += B * pow(r, 9.0 - 4.0 * V) * (0.95 + 0.9 * V); c += C * pow(r, 26.0) * (0.8 + V);
  return c * (0.82 + 0.18 * sin(T * 1.7 + a * 8.0));
}
fn cristal(n: vec3<f32>) -> vec3<f32> { // pedra lapidada: cada face reflete uma cor
  var s = n; let a = s.xz * giro(T * 0.16 + V * 0.25); s = vec3<f32>(a.x, s.y, a.y); let w = s.yz * giro(0.4 + 0.12 * sin(T * 0.2)); s = vec3<f32>(s.x, w.x, w.y);
  let u = s * 1.75; let b = floor(u); let f = fract(u); var d1 = 9.0; var d2 = 9.0; var id = vec3<f32>(0.0);
  for (var x = -1; x <= 1; x++) { for (var y = -1; y <= 1; y++) { for (var z = -1; z <= 1; z++) {
    let g = vec3<f32>(f32(x), f32(y), f32(z)); let o = vec3<f32>(acaso3(b + g), acaso3(b + g + 7.1), acaso3(b + g + 13.7)); let d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; id = b + g + o; } else if (d < d2) { d2 = d; }
  } } }
  let fnorm = normalize(n + (vec3<f32>(acaso3(id), acaso3(id + 3.0), acaso3(id + 5.0)) - 0.5) * 1.1); let br = max(dot(fnorm, normalize(vec3<f32>(-0.45, 0.65, 0.6))), 0.0); let h = acaso3(id + 9.0);
  let k = mix(mix(A, B, ss(0.1, 0.6, h)), C, ss(0.55, 0.95, h)); var c = k * (0.12 + 0.95 * br * br) + mix(k, BR, 0.75) * pow(br, 14.0) * 0.9;
  c += mix(k, BR, 0.35) * exp(-(d2 - d1) * 34.0) * (0.16 + 0.8 * V); c += k * (0.10 + 0.35 * V) * pow(0.5 + 0.5 * sin(h * 40.0 + T * 1.3), 6.0); return c;
}

@fragment
fn fs_main(in: RuneShaderIn) -> @location(0) vec4<f32> {
  T = rune_param(0u); V = rune_param(1u); let ouve = rune_param(2u); let fala = rune_param(3u); let pensa = rune_param(4u); let liga = rune_param(5u); let erro = rune_param(6u); let vivo = rune_param(7u);
  A = vec3<f32>(rune_param(8u), rune_param(9u), rune_param(10u)); B = vec3<f32>(rune_param(11u), rune_param(12u), rune_param(13u)); C = vec3<f32>(rune_param(14u), rune_param(15u), rune_param(16u)); let visual = rune_param(17u);
  let p = vec2<f32>(in.uv.x * 2.0 - 1.0, 1.0 - in.uv.y * 2.0); let r = length(p); let g = atan2(p.y, p.x); let d = vec2<f32>(cos(g), sin(g));
  var R = 0.575 + 0.010 * sin(T * 1.1) + 0.045 * fala * V; R += (ruido(vec3<f32>(d * 1.9, T * 1.6)) - 0.5) * (0.012 + 0.10 * V * (fala + 0.45 * ouve)); // o corpo respira e se deforma com a voz
  let px = clamp(fwidth(p.x), 0.002, 0.05); let corpo = ss(R + px, R - px, r); let q = p / R; let z = sqrt(max(0.0, 1.0 - dot(q, q))); let n = vec3<f32>(q, z); var c = vec3<f32>(0.0);
  if (corpo > 0.0) {
    if (visual < 0.5) { c = seda(n); } else if (visual < 1.5) { c = oceano(n); } else if (visual < 2.5) { c = brasa(n); } else { c = cristal(n); }
    c *= mix(1.0, 0.5, ss(0.2, -1.0, q.y) * 0.7); c += mix(A, C, 0.5 + 0.5 * q.y) * pow(max(1.0 - z, 0.0), 2.6) * (0.55 + 0.5 * V);
    c += BR * (pow(max(dot(n, normalize(vec3<f32>(-0.42, 0.60, 0.68))), 0.0), 46.0) * 0.62 + ss(0.30, 0.0, length((q - vec2<f32>(-0.30, 0.56)) * vec2<f32>(1.0, 2.1))) * 0.13); c += B * pow(max(dot(n, normalize(vec3<f32>(0.5, -0.72, 0.45))), 0.0), 9.0) * 0.26;
  }
  let x = max(r - R, 0.0); let some = ss(1.0, 0.80, r); var fora = mix(A, B, 0.5 + 0.5 * sin(g + T * 0.4)) * exp(-x * (10.0 - 4.0 * V)) * (0.30 + 0.55 * V) * some; // luz em volta
  let v = (g + 3.14159) / 6.28318 * 72.0; let k = floor(v); let m = ruido(vec3<f32>(cos(k * 0.0873) * 5.0, sin(k * 0.0873) * 5.0, T * 3.4)); let h = 0.018 + 0.25 * V * m * m * 1.7;
  fora += mix(B, C, V) * ss(0.30, 0.16, abs(fract(v) - 0.5)) * ss(0.028, 0.036, x) * ss(0.036 + h, 0.024 + h, x) * (0.45 + 0.55 * V) * ouve * some; // ouvindo: coroa de raios que acompanha quem fala
  for (var i = 0; i < 3; i++) { let f = fract(T * 0.42 + f32(i) / 3.0); let o = (r - R - f * 0.40) * 30.0; fora += mix(A, C, f) * exp(-o * o) * (1.0 - f) * (0.08 + 1.05 * V) * fala * some; } // falando: ondas saindo
  for (var i = 0; i < 2; i++) { let a = T * 2.1 + f32(i) * 3.14159 - g; let w = a - 6.28318 * floor(a / 6.28318); let o = (r - R - 0.085) * 46.0; fora += mix(B, C, f32(i)) * exp(-w * 1.5) * exp(-o * o) * 1.5 * pensa; } // pensando: dois cometas
  let w = 0.5 + 0.5 * sin(g * 3.0 + T * 4.0); let o = (r - R - 0.07) * 60.0; fora += mix(A, C, w) * pow(w, 3.0) * exp(-o * o) * liga;
  c = mix(c, vec3<f32>(dot(c, vec3<f32>(0.33))) * vec3<f32>(1.35, 0.30, 0.26) + vec3<f32>(0.12, 0.0, 0.0), erro * 0.85); fora = mix(fora, vec3<f32>(1.0, 0.16, 0.12) * exp(-x * 9.0) * 0.5 * some, erro);
  c *= 0.62 + 0.38 * vivo; fora *= 0.45 + 0.55 * vivo; c = 1.0 - exp(-c * 1.55); fora = 1.0 - exp(-fora * 1.3);
  let luz = max(fora.r, max(fora.g, fora.b)); let alfa = corpo + luz * (1.0 - corpo); if (alfa < 0.002) { return vec4<f32>(0.0); }
  return rune_from_srgb(vec4<f32>((c * corpo + fora * (1.0 - corpo)) / alfa, alfa)); // aqui a cor vai inteira: o OpenCode é que aplica a transparência
}
