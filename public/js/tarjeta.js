// Botones "copiar" y aviso "Copiado" de las tarjetas personales (byc.cl/nombre-apellido).
// Se carga al final del <body> desde las páginas que genera equipo/generar.mjs.
// Va en un archivo aparte porque la CSP del sitio no admite scripts en línea.
(function () {
  var aviso = document.getElementById('aviso');
  var timer;
  function mostrar(msg) {
    aviso.textContent = msg;
    aviso.classList.add('visible');
    clearTimeout(timer);
    timer = setTimeout(function () { aviso.classList.remove('visible'); }, 1800);
  }
  function copiarFallback(texto) {
    var t = document.createElement('textarea');
    t.value = texto;
    t.setAttribute('readonly', '');
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    t.setSelectionRange(0, texto.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(t);
    return ok;
  }
  document.querySelectorAll('[data-copiar]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var texto = btn.getAttribute('data-copiar');
      function listo() {
        btn.classList.add('ok');
        mostrar('Copiado');
        setTimeout(function () { btn.classList.remove('ok'); }, 1800);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(texto).then(listo, function () {
          copiarFallback(texto) ? listo() : mostrar('No se pudo copiar');
        });
      } else {
        copiarFallback(texto) ? listo() : mostrar('No se pudo copiar');
      }
    });
  });
})();
