(function () {
  'use strict';
  var secciones = Array.prototype.slice.call(document.querySelectorAll('main section'));
  var contador = document.getElementById('contador');
  var total = secciones.length;
  var actual = 0;

  function marcar(i) {
    actual = i;
    if (contador) contador.textContent = (i + 1) + ' / ' + total;
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) marcar(secciones.indexOf(e.target));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    secciones.forEach(function (s) { io.observe(s); });
  }

  // Flechas y avance de página saltan de lámina en lámina.
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA') return;
    var paso = 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) paso = 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) paso = -1;
    if (e.key === 'Home') { e.preventDefault(); secciones[0].scrollIntoView(); return; }
    if (e.key === 'End') { e.preventDefault(); secciones[total - 1].scrollIntoView(); return; }
    if (!paso) return;
    var destino = Math.max(0, Math.min(total - 1, actual + paso));
    if (destino === actual) return;
    e.preventDefault();
    secciones[destino].scrollIntoView();
  });

  // Desalienta guardar las láminas con clic derecho o arrastre.
  document.addEventListener('contextmenu', function (e) {
    if (e.target && e.target.tagName === 'IMG') e.preventDefault();
  });
  document.addEventListener('dragstart', function (e) {
    if (e.target && e.target.tagName === 'IMG') e.preventDefault();
  });
})();
