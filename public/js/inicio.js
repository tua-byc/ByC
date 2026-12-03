// B&C — página de inicio

// Enlaces antiguos de la web de una sola página (byc.cl/#servicios, etc.)
const PAGINAS = {
    acerca: '/quienes-somos',
    equipo: '/quienes-somos#equipo',
    servicios: '/servicios',
    transacciones: '/transacciones',
    contacto: '/contacto',
};
const ancla = location.hash.slice(1);
if (PAGINAS[ancla]) location.replace(PAGINAS[ancla]);

// Intro con el logo (1,2 s): se quita al terminar o con un clic/tecla. No bloquea el scroll.
const raiz = document.documentElement;
const intro = document.getElementById('intro');
function terminarIntro(saltada) {
    if (!raiz.classList.contains('intro-activa')) return;
    try { sessionStorage.setItem('byc-intro', '1'); } catch (e) {}
    raiz.classList.remove('intro-activa');
    // Si se salta antes de tiempo, el texto del hero entra de inmediato
    if (saltada) raiz.classList.remove('con-intro');
    if (intro) intro.remove();
}
if (intro && raiz.classList.contains('intro-activa')) {
    intro.addEventListener('animationend', e => { if (e.animationName === 'introSale') terminarIntro(false); });
    intro.addEventListener('click', () => terminarIntro(true));
    window.addEventListener('keydown', () => terminarIntro(true), { once: true });
    // Respaldo por si no llega el evento de la animación (dura 1,2 s)
    setTimeout(() => terminarIntro(false), 1500);
} else if (intro) {
    intro.remove();
}

// Video del mar: solo en pantallas anchas y sin "reducir movimiento", y recién después
// de que la página terminó de cargar, para no competir con el primer pintado
const video = document.querySelector('.hero-mar video');
const botonPausa = document.querySelector('.hero-pausa');
const pantallaAncha = window.matchMedia('(min-width: 861px)');
const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

// El botón cambia su texto ("Pausar video" / "Reproducir video") y su ícono (clase "pausado").
// No usa aria-pressed: un botón de alternancia debe mantener su nombre fijo.
let pausadoPorUsuario = false;
function marcarPausa(pausado) {
    if (!botonPausa) return;
    botonPausa.classList.toggle('pausado', pausado);
    botonPausa.textContent = pausado ? 'Reproducir video' : 'Pausar video';
}

function cargarVideo() {
    if (!video || video.src || sinMovimiento.matches) return;
    video.addEventListener('loadeddata', () => {
        if (botonPausa) botonPausa.hidden = false;
    }, { once: true });
    video.addEventListener('play', () => marcarPausa(false));
    video.addEventListener('pause', () => marcarPausa(true));
    video.src = video.dataset.src;
    video.play().catch(() => marcarPausa(true));
}

if (botonPausa && video) {
    botonPausa.addEventListener('click', () => {
        pausadoPorUsuario = !video.paused;
        if (video.paused) video.play().catch(() => {});
        else video.pause();
    });
}

// Si la pantalla se angosta (p. ej., al girar una tableta) el video queda oculto: se pausa,
// y se reanuda al volver a ser ancha, salvo que la persona lo haya pausado
function cambioDeAncho(e) {
    if (!video) return;
    if (!e.matches) {
        if (video.src && !video.paused) video.pause();
    } else if (!video.src) {
        cargarVideo();
    } else if (video.paused && !pausadoPorUsuario) {
        video.play().catch(() => {});
    }
}

function iniciarVideo() {
    if (pantallaAncha.matches) cargarVideo();
    pantallaAncha.addEventListener('change', cambioDeAncho);
}
if (document.readyState === 'complete') iniciarVideo();
else window.addEventListener('load', iniciarVideo, { once: true });
