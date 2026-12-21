// Tarjeta pop-up navideña de B&C en 3D (three.js).
// Fuente; se compila con `npm run tarjeta` a public/navidad-2026-0190c252/tarjeta.js.
//
// Escena: una tarjeta de papel sobre una mesa de madera, de noche. La mitad de abajo queda apoyada;
// la de arriba (portada por fuera, cielo por dentro) se levanta y con ella las piezas pop-up, que van
// paralelas a la pared y con bisagra en el piso. Al terminar de abrirse sale de debajo una hoja con el mensaje.
// Unidades: 1 = 100 px del diseño original de 640 × 520 px.
import * as THREE from 'three';
import { crearMusica } from './musica.js';

const W = 6.4, D = 5.2, T = 0.035;           // ancho, fondo y grosor de la tarjeta
const CLOSED = 87 * Math.PI / 180;            // ángulo de la portada cerrada (casi plana)
let SHEET_W = 5.8, SHEET_L = 3.7;             // hoja del mensaje (en pantallas verticales es vertical, ver main)
const NAVY = '#0A1628', NIGHT = '#070d18', STEEL = '#2C4A6E', MIST = '#C5CEDB', PAPER = '#F4F5F7', GOLD = '#D9B56D';
const SERIF = '"EB Garamond", Garamond, Georgia, serif', SANS = 'Carlito, Calibri, "Segoe UI", sans-serif';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

main().catch((err) => { console.error(err); sinTresD(); });

function sinTresD() {
  document.body.classList.add('no3d');
  const l = $('loading'); if (l) l.hidden = true;
}

async function main() {
  const stage = $('stage'), btn = $('toggle'), zin = $('zin'), zout = $('zout'), loading = $('loading');
  const small = matchMedia('(max-width: 760px)').matches;
  // en pantallas verticales la hoja es vertical: líneas más cortas y letra más grande en pantalla
  const tall = stage.clientWidth < stage.clientHeight * 0.85;
  if (tall) { SHEET_W = 4.3; SHEET_L = 5.0; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) { sinTresD(); return; }
  if (!renderer.getContext()) { sinTresD(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.prepend(renderer.domElement);
  const ANISO = renderer.capabilities.getMaxAnisotropy();
  let ruido; // patrón de grano de papel, se crea la primera vez

  // ---------- recursos ----------
  await cargarFuentes();
  const imgs = await cargarImagenes(['bosque', 'casa', 'arbol', 'muneco', 'regalos', 'enrique', 'carlos', 'tomas', 'jacquie', 'mariana', 'jt'], 'logo');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  scene.fog = new THREE.Fog(NIGHT, 18, 42);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  // ---------- luces ----------
  scene.add(new THREE.HemisphereLight(0x9fb6dc, 0x3a2a1c, 1.15));
  const key = new THREE.DirectionalLight(0xffe0b8, 2.1);   // luz cálida de lámpara, arriba a la izquierda
  key.position.set(-3.2, 12, 12);
  key.target.position.set(0, 0, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 8, bottom: -6, near: 2, far: 32 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
  scene.add(key, key.target);
  const moon = new THREE.DirectionalLight(0x7f9fd6, 0.9);  // luz fría de luna, desde atrás a la derecha
  moon.position.set(7, 6, -6);
  scene.add(moon);
  const hearth = new THREE.PointLight(0xffb26b, 2.2, 5, 1.6); // resplandor tibio de la casa sobre la nieve
  hearth.position.set(0, 1.2, 1.9);
  scene.add(hearth);

  // ---------- mesa ----------
  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: texMadera(), roughness: 0.62, metalness: 0 }));
  table.rotation.x = -Math.PI / 2; table.position.z = 4; table.receiveShadow = true;
  scene.add(table);

  // ---------- tarjeta ----------
  const edge = new THREE.MeshStandardMaterial({ color: 0xe9ebf0, roughness: 0.95 });
  const paperMat = (map, extra) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.92, metalness: 0 }, extra));

  // mitad de abajo, apoyada en la mesa
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, T, D).translate(0, T / 2, D / 2), [edge, edge, edge, edge, edge, edge]);
  base.castShadow = true; base.receiveShadow = true; scene.add(base);
  const floorTop = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2).translate(0, T + 0.001, D / 2), paperMat(texPiso()));
  floorTop.receiveShadow = true; scene.add(floorTop);

  // mitad de arriba: gira sobre el pliegue (z = 0)
  const wall = new THREE.Group(); wall.position.set(0, T, 0); scene.add(wall);
  const wallBox = new THREE.Mesh(new THREE.BoxGeometry(W, D, T).translate(0, D / 2, -T / 2), edge);
  wallBox.castShadow = true; wallBox.receiveShadow = true; wall.add(wallBox);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(W, D).translate(0, D / 2, 0.001), paperMat(texCielo()));
  inside.receiveShadow = true; wall.add(inside);
  // portada: mira hacia atrás y, cerrada, se lee con la parte de arriba hacia el pliegue
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateY(Math.PI).rotateZ(Math.PI).translate(0, D / 2, -T - 0.001), paperMat(texPortada(imgs.logo)));
  wall.add(cover);

  // ---------- luces de colores (ampolletas con halo) ----------
  const glowTex = texHalo();
  const bulbs = [];
  function ampolleta(parent, x, y, z, color, size) {
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.028 * size, 10, 8), new THREE.MeshBasicMaterial({ color }));
    core.position.set(x, y, z);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 }));
    halo.scale.setScalar(0.32 * size); halo.position.copy(core.position);
    parent.add(core, halo);
    bulbs.push({ halo, base: 0.32 * size, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.2 });
  }
  const WARM = [0xffd58a, 0xfff1d0, 0xffc56b, 0xfff1d0];
  // guirnalda colgando en la parte de arriba de la pared, dos tramos
  const wire = [];
  for (let s = 0; s < 2; s++) {
    const x0 = -3.0 + s * 3.0, x1 = x0 + 3.0;
    for (let i = 0; i <= 24; i++) {
      const f = i / 24, x = lerp(x0, x1, f), y = 4.86 - 0.42 * Math.sin(Math.PI * f);
      wire.push(new THREE.Vector3(x, y, 0.05));
      if (i % 3 === 1) ampolleta(wall, x, y - 0.06, 0.07, WARM[(i + s) % 4], 1);
    }
  }
  wall.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: 0x1a2436 })));
  // ampolletas alrededor de la portada
  for (let i = 0; i < 44; i++) {
    const p = perimetro(i / 44, W - 0.5, D - 0.5);
    ampolleta(wall, p[0], D / 2 + p[1], -T - 0.03, WARM[i % 4], 0.8);
  }

  // ---------- piezas pop-up ----------
  // paralelas a la pared, con bisagra en el piso a una profundidad d del pliegue; se levantan con el mismo ángulo
  const pops = [];
  function pieza(map, w, h, x, d, y0 = 0) {
    map.anisotropy = ANISO;
    const geo = new THREE.PlaneGeometry(w, h).translate(0, h / 2 + y0, 0);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, alphaToCoverage: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 0.9 }));
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
    mesh.castShadow = true; mesh.receiveShadow = true;
    const pivot = new THREE.Group(); pivot.position.set(x, T + 0.002 + pops.length * 0.0004, d); pivot.add(mesh);
    scene.add(pivot); pops.push(pivot);
    return pivot;
  }
  const img = (k) => texImg(imgs[k]);
  pieza(texPinos(), 6.3, 2.05, 0, 0.32);                         // pinos lejanos contra el cielo
  pieza(img('bosque'), 6.24, 1.47, 0, 0.56);
  pieza(texPinoAlto(0), 1.25, 3.25, -2.62, 0.86);                // pinos altos que enmarcan la escena
  pieza(texPinoAlto(1), 1.15, 3.0, 2.66, 0.92);
  pieza(img('casa'), 2.67, 2.36, 0, 1.18);
  pieza(img('arbol'), 1.36, 2.04, -2.46, 1.5);
  pieza(img('muneco'), 0.59, 0.84, 2.78, 1.9);
  pieza(img('regalos'), 0.87, 0.56, -2.72, 2.06);
  const lampL = pieza(texFarol(), 0.5, 2.3, -2.98, 2.36), lampR = pieza(texFarol(), 0.5, 2.3, 2.98, 2.36);
  for (const l of [lampL, lampR]) ampolleta(l, 0, 2.02, 0.05, 0xffcf7a, 1.9);
  pieza(texDuna(44, 'M0,44 V20 C70,5 150,27 240,16 C330,5 410,29 500,13 C560,3 610,11 640,7 V44 Z', '#DFE6EE'), 6.4, 0.44, 0, 2.5);
  pieza(img('enrique'), 0.73, 1.86, -2.0, 2.92);
  pieza(img('carlos'), 0.80, 1.90, -0.4, 2.92);
  pieza(img('tomas'), 0.70, 1.92, 1.2, 2.92);
  pieza(img('jacquie'), 0.56, 1.68, -1.2, 3.28);
  pieza(img('mariana'), 0.70, 1.76, 0.4, 3.28);
  pieza(img('jt'), 0.65, 1.90, 2.0, 3.28);
  pieza(texDuna(22, 'M0,22 V10 C110,1 210,15 330,8 C450,1 550,13 640,5 V22 Z', '#F4F5F7'), 6.4, 0.22, 0, 3.72);
  pieza(texBanner(), 4.3, 0.64, 0, 4.38);

  // ---------- hoja con el mensaje: sale de debajo de la tarjeta ----------
  const sheet = new THREE.Group(); scene.add(sheet);
  const sheetMesh = new THREE.Mesh(new THREE.BoxGeometry(SHEET_W, 0.012, SHEET_L).translate(0, 0.006, SHEET_L / 2),
    [edge, edge, paperMat(texHoja()), edge, edge, edge]);
  sheetMesh.receiveShadow = true; sheetMesh.castShadow = true; sheet.add(sheetMesh);

  // ---------- nieve ----------
  const FLAKES = small ? 260 : 520, flakePos = new Float32Array(FLAKES * 3), flakeVel = [];
  for (let i = 0; i < FLAKES; i++) {
    flakePos.set([(Math.random() - 0.5) * 12, Math.random() * 8, -2 + Math.random() * 11], i * 3);
    flakeVel.push({ v: 0.25 + Math.random() * 0.35, ph: Math.random() * 6.28, a: 0.1 + Math.random() * 0.2 });
  }
  const flakeGeo = new THREE.BufferGeometry(); flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
  const snow = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ map: texHalo(true), size: 0.075, transparent: true, depthWrite: false, opacity: 0.9, color: 0xffffff }));
  scene.add(snow);

  // ---------- cámara: cerrada, abierta y con la hoja a la vista ----------
  // cada encuadre: punto al que mira, inclinación (grados) y el tamaño (ancho, alto) que debe caber en pantalla
  const SHOTS = {
    closed: { t: [0, 0, 2.7], pitch: 58, w: 7.8, h: 6.4 },
    open:   { t: [0, 2.3, 2.4], pitch: 22, w: 7.8, h: 6.9 },
    // con la hoja afuera la cámara se acerca a ella para que se pueda leer; arriba se sigue viendo la escena
    sheet: tall
      ? { t: [0, 0.35, D + 0.27 + SHEET_L / 2 - 1.15], pitch: 64, w: SHEET_W + 0.5, h: SHEET_L + 2.6 }
      : { t: [0, 0.7, D + 0.27 + SHEET_L / 2 - 0.95], pitch: 55, w: SHEET_W + 1.0, h: SHEET_L + 2.4 },
  };
  let open = false, t = 0, u = 0, last = 0, yawOff = 0, pitchOff = 0, drag = null;
  let zoom = 1, px = 0, py = 0, pts = {}, pinch = null, g0 = 1, vw = 1, vh = 1, padT = 0, padB = 0;
  const ZMAX = 3.5;

  function resize() {
    const r = stage.getBoundingClientRect();
    vw = Math.max(1, r.width); vh = Math.max(1, r.height);
    // el logo arriba y, en pantallas anchas, el botón abajo van encima de la escena: se descuentan del encuadre
    const dock = document.querySelector('.dock'), over = getComputedStyle(dock).position === 'absolute';
    padT = Math.min(70, vh * 0.1); padB = over ? dock.offsetHeight * 0.85 : 0;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    applyZoom();
  }

  function place() {
    const e = ease(t), eu = ease(u), a = SHOTS.closed, b = SHOTS.open, c = SHOTS.sheet;
    const mix = (k) => lerp(lerp(a[k], b[k], e), c[k], eu);
    const tgt = [0, 1, 2].map((i) => lerp(lerp(a.t[i], b.t[i], e), c.t[i], eu));
    const pitch = clamp(mix('pitch') + pitchOff, 8, 80) * Math.PI / 180, yaw = yawOff * Math.PI / 180;
    const tan = Math.tan(camera.fov * Math.PI / 360);
    const free = Math.max(0.4, (vh - padT - padB) / vh);
    const dist = Math.max(mix('h') / 2 / (tan * free), mix('w') / 2 / (tan * camera.aspect)) * 1.04;
    camera.position.set(tgt[0] + dist * Math.sin(yaw) * Math.cos(pitch), tgt[1] + dist * Math.sin(pitch), tgt[2] + dist * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(tgt[0], tgt[1], tgt[2]);
    scene.fog.near = dist * 0.95; scene.fog.far = dist * 2.4;

    const ang = CLOSED * (1 - e);
    wall.rotation.x = ang;
    for (const p of pops) p.rotation.x = ang;
    sheet.position.set(0, 0, D - SHEET_L - 0.06 + (SHEET_L + 0.33) * eu);
    sheet.position.y = 0.012 * Math.sin(Math.PI * eu);
  }

  // ---------- zoom: como acercar una foto; el punto bajo el dedo o el cursor queda fijo ----------
  function applyZoom() {
    const mx = vw * (zoom - 1) / 2, my = vh * (zoom - 1) / 2;
    px = clamp(px, -mx, mx); py = clamp(py, -my, my);
    camera.setViewOffset(vw * zoom, vh * zoom, mx - px, my - py + (padB - padT) / 2 * zoom, vw, vh);
    camera.updateProjectionMatrix();
    zin.disabled = zoom >= ZMAX - 0.001; zout.disabled = zoom <= 1.001;
    kick();
  }
  function zoomAt(nz, cx, cy) {
    nz = clamp(nz, 1, ZMAX); if (nz < 1.02) nz = 1;
    const r = stage.getBoundingClientRect(), ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
    px = ox - (ox - px) * nz / zoom; py = oy - (oy - py) * nz / zoom; zoom = nz;
    applyZoom();
  }
  let zAnim = null;
  function zoomCenter(f) {
    const r = stage.getBoundingClientRect(), from = zoom, to = clamp(zoom * f, 1, ZMAX), t0 = performance.now();
    zAnim = (now) => {
      const k = reduce.matches ? 1 : clamp((now - t0) / 260, 0, 1);
      zoomAt(lerp(from, to, ease(k)), r.left + r.width / 2, r.top + r.height / 2);
      if (k >= 1) zAnim = null;
    };
    kick();
  }
  zin.addEventListener('click', () => zoomCenter(1.5));
  zout.addEventListener('click', () => zoomCenter(1 / 1.5));
  stage.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const dy = ev.deltaY * (ev.deltaMode === 1 ? 33 : 1);
    zoomAt(zoom * Math.exp(-dy * (ev.ctrlKey ? 0.01 : 0.0015)), ev.clientX, ev.clientY); // ctrlKey = pellizco en trackpad
  }, { passive: false });
  // Safari en Mac manda el pellizco del trackpad como gesture*; en iPhone lo manejan los pointer events
  stage.addEventListener('gesturestart', (ev) => { ev.preventDefault(); g0 = zoom; });
  stage.addEventListener('gesturechange', (ev) => {
    ev.preventDefault();
    if (Object.keys(pts).length >= 2) return;
    const r = stage.getBoundingClientRect();
    zoomAt(g0 * ev.scale, ev.clientX || r.left + r.width / 2, ev.clientY || r.top + r.height / 2);
  });

  // ---------- un dedo o mouse: tocar abre/cierra, arrastrar gira; dos dedos: pellizco ----------
  function pinchState() {
    const k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]];
    return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }
  stage.addEventListener('pointerdown', (ev) => {
    if (ev.button || ev.target.closest('.zoom')) return;
    pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    try { stage.setPointerCapture(ev.pointerId); } catch (_) {}
    const n = Object.keys(pts).length;
    if (n === 1) drag = { x: ev.clientX, y: ev.clientY, moved: false };
    else if (n === 2) { drag = null; pinch = pinchState(); }
  });
  stage.addEventListener('pointermove', (ev) => {
    if (!pts[ev.pointerId]) return;
    pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    if (pinch) {
      if (Object.keys(pts).length < 2) return;
      const n = pinchState();
      px += n.mx - pinch.mx; py += n.my - pinch.my;
      zoomAt(zoom * n.d / pinch.d, n.mx, n.my);
      pinch = n; return;
    }
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true; drag.x = ev.clientX; drag.y = ev.clientY;
    yawOff = clamp(yawOff - dx * 0.25, -40, 40);
    pitchOff = clamp(pitchOff + dy * 0.2, -30, 30);
    kick();
  });
  function end(ev) {
    if (!pts[ev.pointerId]) return;
    delete pts[ev.pointerId];
    if (pinch) { if (Object.keys(pts).length < 2) pinch = null; drag = null; return; } // tras un pellizco no se abre ni gira
    if (!drag) return;
    const moved = drag.moved; drag = null;
    if (!moved && ev.type === 'pointerup') toggle();
    kick();
  }
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  function toggle() {
    open = !open;
    btn.textContent = open ? 'Cerrar la tarjeta' : 'Abrir la tarjeta';
    if (open && sonido) { empezo = true; musica.play(); }
    if (!open) document.body.classList.remove('is-open');
    kick();
  }
  btn.addEventListener('click', toggle);

  // ---------- música: caja musical con "Noche de paz"; parte al abrir la tarjeta y se puede apagar ----------
  const musica = crearMusica(), snd = $('snd');
  let sonido = true, empezo = false;
  function pintarSonido() {
    snd.setAttribute('aria-pressed', String(sonido));
    snd.setAttribute('aria-label', sonido ? 'Apagar la música' : 'Encender la música');
    snd.classList.toggle('off', !sonido);
  }
  snd.addEventListener('click', () => {
    sonido = !sonido;
    if (sonido) { empezo = true; musica.play(); } else musica.pause();
    pintarSonido();
  });
  stage.addEventListener('touchend', () => musica.desbloquear(), { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) musica.pause();
    else if (sonido && empezo) musica.play();
  });
  snd.hidden = false; pintarSonido();

  // ---------- animación ----------
  let raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const dt = Math.min(100, now - (last || now)) / 1000; last = now;
    if (zAnim) zAnim(now);
    if (open) {
      if (t < 1) t = reduce.matches ? 1 : Math.min(1, t + dt / 2.6);
      if (t > 0.82 && u < 1) u = reduce.matches ? 1 : Math.min(1, u + dt / 1.5);
    } else {
      if (u > 0) u = reduce.matches ? 0 : Math.max(0, u - dt / 0.9);
      else if (t > 0) t = reduce.matches ? 0 : Math.max(0, t - dt / 1.9);
    }
    if (t < 1 && !drag && (open || t > 0)) { yawOff *= 0.94; pitchOff *= 0.94; } // mientras se mueve, vuelve al frente
    if (open && t === 1 && u === 1 && !document.body.classList.contains('is-open')) {
      document.body.classList.add('is-open');
      if (!drag) { yawOff = 0; pitchOff = 0; }
    }
    // nieve y titileo
    const time = now / 1000;
    if (!reduce.matches) {
      for (let i = 0; i < FLAKES; i++) {
        const f = flakeVel[i];
        let y = flakePos[i * 3 + 1] - f.v * dt;
        if (y < 0) { y = 8; flakePos[i * 3] = (Math.random() - 0.5) * 12; flakePos[i * 3 + 2] = -2 + Math.random() * 11; }
        flakePos[i * 3 + 1] = y;
        flakePos[i * 3] += Math.sin(time * 0.7 + f.ph) * f.a * dt;
      }
      flakeGeo.attributes.position.needsUpdate = true;
      for (const b of bulbs) b.halo.scale.setScalar(b.base * (0.82 + 0.18 * Math.sin(time * b.sp + b.ph)));
    }
    place();
    renderer.render(scene, camera);
    if (!reduce.matches || zAnim || drag || (open ? t < 1 || u < 1 : t > 0 || u > 0)) kick(); else last = 0;
  }

  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else addEventListener('resize', resize);
  resize();
  place();
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  loading.classList.add('gone');
  kick();

  // ================= texturas dibujadas =================
  function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; }
  function texImg(im) { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; t.needsUpdate = true; return t; }

  function grano(ctx, w, h, alpha) { // grano de papel
    if (!ruido) {
      const [c, x] = lienzo(256, 256), id = x.createImageData(256, 256);
      for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      x.putImageData(id, 0, 0); ruido = c;
    }
    ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(ruido, 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore();
  }
  function espaciado(ctx, text, x, y, spacing, align = 'center') { // texto con espacio entre letras
    const chars = [...text], widths = chars.map((ch) => ctx.measureText(ch).width);
    const total = widths.reduce((s, v) => s + v, 0) + spacing * (chars.length - 1);
    let cx = align === 'center' ? x - total / 2 : x;
    const prev = ctx.textAlign; ctx.textAlign = 'left';
    chars.forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += widths[i] + spacing; });
    ctx.textAlign = prev; return total;
  }
  function lineas(ctx, text, maxW) { // corta un párrafo en líneas
    const out = []; let line = '';
    for (const word of text.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = word; } else line = test;
    }
    if (line) out.push(line);
    return out;
  }

  function texMadera() {
    const S = 1024, [c, x] = lienzo(S, S), rows = 5, rh = S / rows;
    for (let r = 0; r < rows; r++) {
      const l = 21 + Math.random() * 4, hue = 25 + Math.random() * 5;
      x.fillStyle = `hsl(${hue},32%,${l}%)`; x.fillRect(0, r * rh, S, rh);
      for (let g = 0; g < 38; g++) { // vetas
        const y0 = r * rh + Math.random() * rh, amp = 1 + Math.random() * 5, fr = 0.002 + Math.random() * 0.01, ph = Math.random() * 6;
        x.strokeStyle = `hsla(${hue},35%,${Math.random() < 0.5 ? l - 4 : l + 4}%,${0.08 + Math.random() * 0.18})`;
        x.lineWidth = 1.5 + Math.random() * 3.5; x.beginPath();
        for (let px2 = 0; px2 <= S; px2 += 16) { const yy = y0 + Math.sin(px2 * fr + ph) * amp; px2 ? x.lineTo(px2, yy) : x.moveTo(px2, yy); }
        x.stroke();
      }
      if (Math.random() < 0.5) { // nudo
        const kx = Math.random() * S, ky = r * rh + rh * (0.3 + Math.random() * 0.4);
        for (let k = 6; k > 0; k--) { x.strokeStyle = `hsla(${hue},35%,${l - 7}%,.35)`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(kx, ky, k * 7, k * 2.4, 0, 0, 6.29); x.stroke(); }
      }
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, r * rh, S, 1.5); // junta entre tablas
    }
    grano(x, S, S, 0.12);
    const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t;
  }

  function texPiso() { // mitad de abajo: azul, con la franja de nieve y el nombre en dorado
    const P = 320, [c, x] = lienzo(W * P, D * P), w = c.width, h = c.height;
    x.fillStyle = NAVY; x.fillRect(0, 0, w, h);
    let g = x.createLinearGradient(0, 0, 0, 0.7 * P); g.addColorStop(0, 'rgba(1,4,10,.6)'); g.addColorStop(1, 'rgba(1,4,10,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, 0.7 * P);
    const sy = 0.92 * P, sh = 2.8 * P;
    g = x.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, 'rgba(176,193,214,0)'); g.addColorStop(0.2, '#AFC0D5'); g.addColorStop(1, '#C9D5E3');
    x.fillStyle = g; x.fillRect(0, sy, w, sh);
    g = x.createRadialGradient(w / 2, sy + 0.6 * P, 0, w / 2, sy + 0.6 * P, 2.4 * P); g.addColorStop(0, 'rgba(246,207,122,.40)'); g.addColorStop(1, 'rgba(246,207,122,0)');
    x.fillStyle = g; x.fillRect(0, sy, w, sh);
    grano(x, w, h, 0.10);
    x.strokeStyle = STEEL; x.lineWidth = 3; x.strokeRect(0.14 * P, 0.14 * P, w - 0.28 * P, h - 0.28 * P);
    x.save(); x.fillStyle = GOLD; x.font = `700 ${0.17 * P}px ${SANS}`; x.textBaseline = 'alphabetic';
    x.translate(w / 2, h - 0.3 * P); x.scale(1, 1.7); espaciado(x, 'B&C SERVICIOS FINANCIEROS', 0, 0, 0.06 * P); x.restore();
    return tex(c);
  }

  function texCielo() { // por dentro de la portada: cielo de noche con luna y estrellas
    const P = 320, [c, x] = lienzo(W * P, D * P), w = c.width, h = c.height;
    let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#081325'); g.addColorStop(0.55, NAVY); g.addColorStop(1, '#1e3a5f');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      const sx = Math.random() * w, sy = Math.random() * h * 0.8, r = 0.8 + Math.random() * 2.6;
      x.fillStyle = Math.random() < 0.08 ? 'rgba(217,181,109,.8)' : `rgba(244,245,247,${0.25 + Math.random() * 0.6})`;
      x.beginPath(); x.arc(sx, sy, r, 0, 6.29); x.fill();
    }
    const mx = w * 0.87, my = 1.02 * P, mr = 0.27 * P; // luna creciente, arriba a la derecha
    g = x.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3); g.addColorStop(0, 'rgba(244,236,214,.22)'); g.addColorStop(1, 'rgba(244,236,214,0)');
    x.fillStyle = g; x.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
    x.save(); x.beginPath(); x.arc(mx, my, mr, 0, 6.29); x.clip(); x.fillStyle = '#F1E9D2'; x.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(mx - mr * 0.42, my - mr * 0.18, mr * 0.92, 0, 6.29); x.fill(); x.restore();
    grano(x, w, h, 0.09);
    x.fillStyle = PAPER; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.font = `500 ${0.62 * P}px ${SERIF}`; x.fillText('¡Feliz Navidad!', w / 2, 1.78 * P);
    copo(x, w / 2, 2.12 * P, 0.09 * P);
    x.strokeStyle = STEEL; x.lineWidth = 3; x.strokeRect(0.14 * P, 0.14 * P, w - 0.28 * P, h - 0.28 * P);
    return tex(c);
  }

  function texPortada(logo) { // por fuera: azul, logo y título; un filete dorado fino
    const P = 320, [c, x] = lienzo(W * P, D * P), w = c.width, h = c.height;
    x.fillStyle = NAVY; x.fillRect(0, 0, w, h);
    const g = x.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.7); g.addColorStop(0, 'rgba(44,74,110,.35)'); g.addColorStop(1, 'rgba(44,74,110,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    grano(x, w, h, 0.12);
    x.strokeStyle = 'rgba(217,181,109,.75)'; x.lineWidth = 3; x.strokeRect(0.42 * P, 0.42 * P, w - 0.84 * P, h - 0.84 * P);
    const lw = 1.6 * P, lh = lw * logo.height / logo.width; x.drawImage(logo, (w - lw) / 2, 1.05 * P, lw, lh);
    x.fillStyle = PAPER; x.textAlign = 'center'; x.font = `500 ${0.7 * P}px ${SERIF}`; x.fillText('Feliz Navidad', w / 2, 3.35 * P);
    x.fillStyle = GOLD; x.font = `700 ${0.15 * P}px ${SANS}`;
    const tw = espaciado(x, '2026', w / 2, 3.95 * P, 0.05 * P);
    x.fillRect(w / 2 - tw / 2 - 0.62 * P, 3.9 * P, 0.44 * P, 2); x.fillRect(w / 2 + tw / 2 + 0.18 * P, 3.9 * P, 0.44 * P, 2);
    return tex(c);
  }

  function texPinos() { // fila de pinos azulados al fondo, recortados contra el cielo
    const [c, x] = lienzo(2048, 672), w = c.width, h = c.height;
    for (let layer = 0; layer < 2; layer++) {
      x.fillStyle = layer ? '#22405e' : '#1a3350';
      for (let px2 = -40; px2 < w + 40; px2 += 70 + Math.random() * 60) {
        const th = h * (layer ? 0.45 + Math.random() * 0.35 : 0.65 + Math.random() * 0.35), tw = th * 0.42;
        pino(x, px2, h, tw, th, layer ? 'rgba(232,238,245,.55)' : 'rgba(232,238,245,.35)');
      }
    }
    return tex(c);
  }
  function pino(x, cx, by, tw, th, snowCol) { // un pino de tres pisos con nieve en los bordes
    const fill = x.fillStyle;
    for (let k = 0; k < 3; k++) {
      const top = by - th + k * th * 0.24, bot = by - th * (0.38 - k * 0.19), half = tw * (0.32 + k * 0.17);
      x.fillStyle = fill; x.beginPath(); x.moveTo(cx, top); x.lineTo(cx + half, bot); x.lineTo(cx - half, bot); x.closePath(); x.fill();
      x.fillStyle = snowCol; x.beginPath(); x.moveTo(cx, top); x.lineTo(cx + half * 0.55, top + (bot - top) * 0.55); x.lineTo(cx + half * 0.15, top + (bot - top) * 0.45);
      x.lineTo(cx - half * 0.3, top + (bot - top) * 0.6); x.lineTo(cx - half * 0.5, top + (bot - top) * 0.5); x.closePath(); x.fill();
    }
    x.fillStyle = '#2a2030'; x.fillRect(cx - tw * 0.05, by - th * 0.2, tw * 0.1, th * 0.2);
    x.fillStyle = fill;
  }
  function texPinoAlto(seed) { // pino alto con nieve y lucecitas, para enmarcar
    const [c, x] = lienzo(512, 1332), w = c.width, h = c.height;
    x.fillStyle = seed ? '#1d3a55' : '#183450';
    pino(x, w / 2, h, w * 0.98, h * 0.98, 'rgba(226,234,243,.5)');
    for (let i = 0; i < 26; i++) { // lucecitas
      const yy = h * (0.18 + Math.random() * 0.62), spread = (yy / h) * w * 0.38, xx = w / 2 + (Math.random() - 0.5) * 2 * spread;
      const gg = x.createRadialGradient(xx, yy, 0, xx, yy, 14); gg.addColorStop(0, 'rgba(255,226,160,1)'); gg.addColorStop(1, 'rgba(255,200,110,0)');
      x.fillStyle = gg; x.beginPath(); x.arc(xx, yy, 14, 0, 6.29); x.fill();
    }
    return tex(c);
  }
  function texFarol() { // farol de calle azul oscuro con la luz encendida
    const [c, x] = lienzo(220, 1012), w = c.width;
    x.fillStyle = '#16243a';
    x.fillRect(w / 2 - 9, 150, 18, 860); x.fillRect(w / 2 - 34, 960, 68, 52); x.fillRect(w / 2 - 22, 930, 44, 30);
    x.fillRect(w / 2 - 46, 70, 92, 16); x.fillRect(w / 2 - 40, 150, 80, 16);
    x.beginPath(); x.moveTo(w / 2 - 50, 72); x.lineTo(w / 2, 22); x.lineTo(w / 2 + 50, 72); x.fill();
    const g = x.createLinearGradient(0, 86, 0, 150); g.addColorStop(0, '#ffe7b0'); g.addColorStop(1, '#f2b35d');
    x.fillStyle = g; x.fillRect(w / 2 - 34, 86, 68, 64);
    x.fillStyle = '#16243a'; x.fillRect(w / 2 - 3, 86, 6, 64);
    x.fillStyle = 'rgba(240,244,248,.9)'; x.fillRect(w / 2 - 46, 64, 92, 8); // nieve en el techo
    return tex(c);
  }
  function texDuna(hpx, path, color) { // banco de nieve (mismo dibujo que la versión plana)
    const [c, x] = lienzo(1280, hpx * 2);
    x.scale(2, 2); x.fillStyle = color; x.fill(new Path2D(path));
    return tex(c);
  }
  function texBanner() {
    const [c, x] = lienzo(1720, 256), w = c.width, h = c.height;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w - 56, h / 2); x.lineTo(w, h); x.lineTo(0, h); x.lineTo(56, h / 2); x.closePath();
    x.fillStyle = PAPER; x.fill(); grano(x, w, h, 0.08);
    x.fillStyle = NAVY; x.textAlign = 'center'; x.font = `500 128px ${SERIF}`; x.fillText('Próspero 2027', w / 2, 138);
    x.fillStyle = STEEL; x.font = `italic 400 54px ${SERIF}`;
    const pre = 'con un abrazo de todo el equipo de ', wpre = x.measureText(pre).width;
    x.font = `400 54px ${SERIF}`; const wbc = x.measureText('B&C').width;
    const sx = w / 2 - (wpre + wbc) / 2; x.textAlign = 'left';
    x.font = `italic 400 54px ${SERIF}`; x.fillText(pre, sx, 212);
    x.font = `400 54px ${SERIF}`; x.fillText('B&C', sx + wpre, 212);
    return tex(c);
  }

  function texHoja() { // la hoja con el saludo
    const P = 360, [c, x] = lienzo(SHEET_W * P, SHEET_L * P), w = c.width, h = c.height;
    x.fillStyle = '#F6F6F3'; x.fillRect(0, 0, w, h); grano(x, w, h, 0.07);
    x.strokeStyle = 'rgba(217,181,109,.8)'; x.lineWidth = 3; x.strokeRect(0.16 * P, 0.16 * P, w - 0.32 * P, h - 0.32 * P);
    copo(x, w / 2, 0.42 * P, 0.11 * P);
    const blocks = (k) => [
      { font: `500 ${0.36 * k * P}px ${SERIF}`, color: NAVY, text: '¡Feliz Navidad!', gap: 0.1 },
      { font: `400 ${0.135 * k * P}px ${SANS}`, color: STEEL, text: 'Queridos clientes y amigos: gracias por la confianza que depositaron en nosotros durante este 2026. Fue un gusto acompañarlos en cada proyecto.', gap: 0.14, lh: 1.35 },
      { font: `700 ${0.095 * k * P}px ${SANS}`, color: '#B08A3E', text: 'DE PARTE DE B&C, LES RECORDAMOS QUE', gap: 0.1, caps: true },
      { font: `400 ${0.175 * k * P}px ${SERIF}`, color: NAVY, text: '“El logro más impresionante del socialismo es convencer a la gente de que el tipo que paga su salario los está explotando y el tipo que toma la mitad los está ayudando.”', gap: 0.07, lh: 1.25 },
      { font: `italic 400 ${0.125 * k * P}px ${SERIF}`, color: STEEL, text: '“The most impressive accomplishment of socialism is convincing people that the guy paying their salary is exploiting them and the guy taking half of it is helping them.”', gap: 0.14, lh: 1.25 },
      { font: `400 ${0.13 * k * P}px ${SANS}`, color: STEEL, text: 'Les deseamos unas muy felices fiestas junto a sus familias y un 2027 lleno de buenos proyectos. Un abrazo,', gap: 0.06, lh: 1.35 },
      { sign: true, size: 0.165 * k * P, gap: 0 },
    ];
    const maxW = w - 1.0 * P, top = 0.7 * P, bottom = h - 0.36 * P;
    x.textAlign = 'center'; x.textBaseline = 'top';
    const layout = (k, draw) => { // devuelve dónde termina el texto; si draw, lo dibuja
      let y = top;
      for (const b of blocks(k)) {
        if (b.sign) { if (draw) firma(x, w / 2, y, b.size); y += b.size * 1.2; break; }
        x.font = b.font; x.fillStyle = b.color;
        const size = parseFloat(b.font.match(/([\d.]+)px/)[1]);
        if (b.caps) { if (draw) espaciado(x, b.text, w / 2, y, size * 0.22); y += size * 1.3; }
        else for (const line of lineas(x, b.text, maxW)) { if (draw) x.fillText(line, w / 2, y); y += size * (b.lh || 1.15); }
        y += b.gap * k * P;
      }
      return y;
    };
    let k = 1;
    while (k > 0.6 && layout(k, false) > bottom) k -= 0.02;
    layout(k, true);
    return tex(c);
  }
  function firma(x, cx, y, size) { // "El equipo de B&C Servicios Financieros" con B&C derecho
    const parts = [['italic 400', 'El equipo de '], ['400', 'B&C'], ['italic 400', ' Servicios Financieros']];
    const widths = parts.map(([s, tx]) => { x.font = `${s} ${size}px ${SERIF}`; return x.measureText(tx).width; });
    let sx = cx - widths.reduce((a, b) => a + b, 0) / 2; x.textAlign = 'left'; x.fillStyle = NAVY;
    parts.forEach(([s, tx], i) => { x.font = `${s} ${size}px ${SERIF}`; x.fillText(tx, sx, y); sx += widths[i]; });
    x.textAlign = 'center';
  }
  function copo(x, cx, cy, r) { // copo de nieve dorado, fino
    x.save(); x.translate(cx, cy); x.strokeStyle = GOLD; x.lineWidth = r * 0.09; x.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r);
      x.moveTo(0, -r * 0.55); x.lineTo(r * 0.22, -r * 0.78); x.moveTo(0, -r * 0.55); x.lineTo(-r * 0.22, -r * 0.78); x.stroke();
    }
    x.restore();
  }
  function texHalo(flake) {
    const [c, x] = lienzo(64, 64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (flake) { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
    else { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.65)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return tex(c);
  }
  function perimetro(f, w, h) { // punto en el borde de un rectángulo centrado, f de 0 a 1
    const per = 2 * (w + h); let d = f * per;
    if (d < w) return [-w / 2 + d, h / 2]; d -= w;
    if (d < h) return [w / 2, h / 2 - d]; d -= h;
    if (d < w) return [w / 2 - d, -h / 2]; d -= w;
    return [-w / 2, -h / 2 + d];
  }
}

async function cargarFuentes() {
  if (!document.fonts || !document.fonts.load) return;
  const want = ['500 64px "EB Garamond"', '400 64px "EB Garamond"', 'italic 400 64px "EB Garamond"', '400 32px Carlito', '700 32px Carlito'];
  await Promise.race([Promise.all(want.map((f) => document.fonts.load(f).catch(() => null))), new Promise((r) => setTimeout(r, 3000))]);
}
function cargarImagenes(names, logo) {
  const one = (n, ext) => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = n + ext; });
  return Promise.all([...names.map((n) => one(n, '.webp')), one(logo, '.png')]).then((list) => {
    const out = {}; names.forEach((n, i) => { out[n] = list[i]; }); out.logo = list[list.length - 1]; return out;
  });
}
