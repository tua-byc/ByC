// Caja musical que toca "Noche de paz" (Franz Gruber, 1818; dominio público), sintetizada con Web Audio.
// No usa archivos de audio: cada nota es una suma de senos con caída exponencial, como el diente de una caja musical,
// más una reverberación generada. El navegador solo deja sonar audio después de un toque, así que play() se llama
// desde el clic que abre la tarjeta.

const E = 0.27; // duración de una corchea en segundos (6/8 lento)

// Melodía en corcheas: [nota MIDI, duración]. Una octava arriba de lo escrito, registro de caja musical.
const A = [[79, 3], [81, 1], [79, 2]];
const MELODY = [
  ...A, [76, 6], ...A, [76, 6],                       // Noche de paz, noche de amor
  [86, 4], [86, 2], [83, 6], [84, 4], [84, 2], [79, 6],
  [81, 4], [81, 2], [84, 3], [83, 1], [81, 2], ...A, [76, 6],
  [81, 4], [81, 2], [84, 3], [83, 1], [81, 2], ...A, [76, 6],
  [86, 4], [86, 2], [89, 3], [86, 1], [83, 2], [84, 6], [88, 6],
  [84, 3], [79, 1], [76, 2], [79, 3], [77, 1], [74, 2], [72, 12],
];
// Un acorde por compás (6 corcheas): raíz y notas del acorde para el arpegio del acompañamiento
const CH = { C: [60, 67, 76, 72], G: [55, 62, 71, 67], G7: [55, 62, 71, 65], F: [53, 60, 69, 65] };
const BARS = ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G', 'G7', 'C', 'C', 'C', 'G7', 'C', 'C'];
const GAP = 6; // corcheas de silencio antes de repetir

function eventos() {
  const ev = []; let t = 0;
  for (const [m, d] of MELODY) { ev.push({ t, m, v: 1 }); t += d; }
  BARS.forEach((name, b) => {
    const [root, fifth, third, oct] = CH[name], t0 = b * 6;
    // arpegio suave de 6/8: raíz, quinta, tercera, octava, tercera, quinta
    [root, fifth, third, oct, third, fifth].forEach((m, i) => ev.push({ t: t0 + i, m, v: i === 0 ? 0.42 : 0.24 }));
  });
  ev.sort((a, b) => a.t - b.t);
  return { ev, len: BARS.length * 6 + GAP };
}

export function crearMusica() {
  let ctx = null, master = null, out = null, timer = 0, playing = false, next = 0, loopStart = 0, idx = 0, stopTimer = 0;
  const { ev, len } = eventos();
  const VOL = 0.55;

  function montar() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    // en iPhone respeta el interruptor de silencio: con el teléfono en silencio no suena
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 3;
    const dry = ctx.createGain(); dry.gain.value = 0.8;
    const wet = ctx.createGain(); wet.gain.value = 0.38;
    const rev = ctx.createConvolver(); rev.buffer = impulso(ctx, 2.8);
    out = ctx.createGain();
    out.connect(dry); out.connect(rev); rev.connect(wet);
    dry.connect(master); wet.connect(master); master.connect(comp); comp.connect(ctx.destination);
    return true;
  }

  function nota(m, when, vel) {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    const decay = Math.max(0.9, 2.6 - (f - 300) / 900); // las notas agudas se apagan antes
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.42 * vel, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    g.connect(out);
    // parciales del diente: fundamental, octava y uno inarmónico que da el "tin" metálico y se apaga rápido
    [[1, 1, decay], [2, 0.28, decay * 0.6], [5.4, 0.06, 0.25]].forEach(([k, a, d]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * k;
      o.detune.value = (Math.random() - 0.5) * 6;
      const pg = ctx.createGain(); pg.gain.setValueAtTime(a, when); pg.gain.exponentialRampToValueAtTime(0.0001, when + d);
      o.connect(pg); pg.connect(g);
      o.start(when); o.stop(when + d + 0.05);
    });
  }

  function programar() { // agenda las notas de los próximos 0,4 s
    while (playing) {
      const e = ev[idx], when = loopStart + e.t * E;
      if (when > ctx.currentTime + 0.4) break;
      if (when >= ctx.currentTime - 0.05) nota(e.m, Math.max(when, ctx.currentTime), e.v);
      idx++;
      if (idx >= ev.length) { idx = 0; loopStart += len * E; }
    }
  }

  return {
    // en iPhone el audio solo se habilita dentro de un toque (touchend/click): se llama en cada toque
    desbloquear() {
      if (!ctx && !montar()) return;
      if (playing && ctx.state !== 'running') ctx.resume();
    },
    // llamar desde un toque o clic del usuario
    play() {
      if (!ctx && !montar()) return;
      clearTimeout(stopTimer);
      if (ctx.state !== 'running') ctx.resume();
      if (!playing) {
        playing = true;
        if (!next) { loopStart = ctx.currentTime + 0.15; idx = 0; next = 1; }
        clearInterval(timer); timer = setInterval(programar, 60); programar();
      }
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(VOL, now + 1.2);
    },
    // baja el volumen de a poco y suspende; al volver sigue desde donde iba
    pause() {
      if (!ctx || !playing) return;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 0.8);
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => { playing = false; clearInterval(timer); ctx.suspend(); }, 900);
    },
    get activa() { return playing; },
  };
}

function impulso(ctx, secs) { // reverberación de sala: ruido estéreo que se apaga
  const n = Math.floor(ctx.sampleRate * secs), buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
  }
  return buf;
}
