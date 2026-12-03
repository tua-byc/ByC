// Se carga de forma síncrona en el <head> de todas las páginas generadas, antes de pintar.
// - Marca <html class="js"> para que el CSS sepa que hay JavaScript.
// - En la portada (<html data-pagina="inicio">) decide si se muestra la intro del logo,
//   para que no parpadee: solo la primera vez en la sesión y sin "reducir movimiento".
(function () {
    var html = document.documentElement;
    html.classList.add('js');
    if (html.getAttribute('data-pagina') !== 'inicio') return;
    try {
        if (!sessionStorage.getItem('byc-intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            html.classList.add('con-intro', 'intro-activa');
        }
    } catch (e) {}
})();
