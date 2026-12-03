// B&C — comportamiento común a todas las páginas

// Cabecera: fondo sólido al bajar
const cabecera = document.getElementById('cabecera');
function marcarScroll() { cabecera.classList.toggle('scrolled', window.scrollY > 40); }
window.addEventListener('scroll', marcarScroll, { passive: true });
marcarScroll();

// Menú en celular
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
navToggle.addEventListener('click', () => {
    const abierto = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', abierto);
    if (abierto) cabecera.classList.add('scrolled');
    else marcarScroll();
});

// Aparición suave de bloques al hacer scroll
const observador = new IntersectionObserver(entradas => {
    entradas.forEach(e => {
        if (e.isIntersecting) {
            e.target.classList.add('visible');
            observador.unobserve(e.target);
        }
    });
}, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });
document.querySelectorAll('.fade-in').forEach(el => observador.observe(el));

// Barra de indicadores (datos que el deploy deja en /data/indicadores.json)
const ticker = document.getElementById('ticker');
const FORMATOS = {
    pesos: v => '$' + v.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    pesos0: v => '$' + v.toLocaleString('es-CL', { maximumFractionDigits: 0 }),
    porcentaje: v => v.toLocaleString('es-CL', { maximumFractionDigits: 2 }) + '%',
    dolarLibra: v => 'US$' + v.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '/lb',
};
const DIAS_MAXIMOS = 5; // con datos más antiguos la barra no se muestra

// "2026-10-19" o una fecha ISO completa → fecha local (sin hora)
function leerFecha(texto) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
const dosDigitos = n => String(n).padStart(2, '0');

if (ticker) {
    fetch('/data/indicadores.json', { cache: 'no-cache' })
        .then(r => (r.ok ? r.json() : Promise.reject()))
        .then(({ items, actualizado }) => {
            if (!items || !items.length) return;

            // Fecha de los datos: la más reciente de los indicadores (o la de actualización)
            const fechas = items.map(i => leerFecha(i.fecha)).filter(Boolean);
            const fecha = fechas.length
                ? new Date(Math.max(...fechas.map(f => f.getTime())))
                : leerFecha(actualizado);
            if (!fecha) return;
            const hoy = new Date();
            hoy.setHours(0, 0, 0, 0);
            if ((hoy - fecha) / 86400000 > DIAS_MAXIMOS) return;
            // En pantallas muy angostas "Valores al" queda solo para lectores de pantalla
            const etiquetaFecha = ticker.querySelector('.ticker-fecha');
            etiquetaFecha.innerHTML = '<span class="ticker-fecha-pre">Valores al </span><span></span>';
            etiquetaFecha.lastChild.textContent =
                `${dosDigitos(fecha.getDate())}-${dosDigitos(fecha.getMonth() + 1)}-${fecha.getFullYear()}`;

            const grupo = document.createElement('div');
            grupo.className = 'ticker-grupo';
            items.forEach(i => {
                const formato = FORMATOS[i.formato] || FORMATOS.pesos;
                const item = document.createElement('span');
                item.className = 'ticker-item';
                item.innerHTML = `<b></b> <span></span>`;
                item.querySelector('b').textContent = i.etiqueta;
                item.querySelector('span').textContent = formato(i.valor);
                grupo.appendChild(item);
            });
            const pista = ticker.querySelector('.ticker-pista');
            pista.appendChild(grupo);
            ticker.hidden = false; // visible antes de medir

            // Con "reducir movimiento" la barra queda estática: un solo grupo, sin copias.
            // La ventana se recorre con scroll horizontal; con tabindex también con las flechas del teclado.
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                const ventana = ticker.querySelector('.ticker-ventana');
                ventana.tabIndex = 0;
                ventana.setAttribute('role', 'group');
                ventana.setAttribute('aria-label', 'Indicadores, desplazable');
                return;
            }

            // Se repite el grupo hasta llenar el ancho y luego se duplica para el bucle sin salto.
            // Los lectores de pantalla leen solo el primer grupo: todas las copias van ocultas.
            const copiar = g => {
                const copia = g.cloneNode(true);
                copia.setAttribute('aria-hidden', 'true');
                return copia;
            };
            const anchoGrupo = grupo.scrollWidth || 1;
            const repeticiones = Math.min(6, Math.ceil((window.innerWidth * 1.2) / anchoGrupo));
            for (let i = 1; i < repeticiones; i++) pista.appendChild(copiar(grupo));
            [...pista.children].forEach(g => pista.appendChild(copiar(g)));

            // Botón para pausar o reanudar el movimiento: cambia su texto y el ícono (clase "pausado"
            // en la barra). No usa aria-pressed: un botón de alternancia debe mantener su nombre fijo.
            const pausa = ticker.querySelector('.ticker-pausa');
            pausa.addEventListener('click', () => {
                const pausado = ticker.classList.toggle('pausado');
                pausa.firstElementChild.textContent = pausado ? 'Reanudar indicadores' : 'Pausar indicadores';
            });
        })
        .catch(() => {});
}

// Transacciones: mostrar todos los logos
const botonLogos = document.getElementById('showMoreBtn');
if (botonLogos) {
    botonLogos.addEventListener('click', () => {
        const visibles = document.getElementById('logosMore').classList.toggle('visible');
        botonLogos.setAttribute('aria-expanded', visibles);
        botonLogos.textContent = visibles ? 'Ver menos' : 'Ver todas las transacciones';
    });
}
