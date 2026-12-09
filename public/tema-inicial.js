/* Se ejecuta ANTES de dibujar la página para que no haya un destello de tema equivocado. */
(function () {
  try {
    var t = localStorage.getItem('tm_tema');
    if (t !== 'claro' && t !== 'oscuro') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
    document.documentElement.dataset.tema = t;
  } catch (e) { document.documentElement.dataset.tema = 'claro'; }
})();

/* Festividad recordada: la pantalla de arranque sale ya con sus colores (los guarda efectos.js la última vez que se aplicó). */
(function () {
  try {
    var c = JSON.parse(localStorage.getItem('tm_fiesta_pre') || 'null'), d = new Date();
    var hoy = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    if (!c || !c.id || (c.dia !== '*' && c.dia !== hoy)) return;
    var h = document.documentElement;
    h.dataset.fiesta = c.id;
    var mezcla = false; try { mezcla = !!(window.CSS && CSS.supports && CSS.supports('color', 'color-mix(in srgb, red 50%, blue)')); } catch (e2) { /* viejo */ }
    h.style.setProperty('--pre-a', mezcla ? c.a : c.b); h.style.setProperty('--pre-b', c.b); h.style.setProperty('--pre-c', c.c);   /* televisores sin color-mix: sin mezcla */
  } catch (e) { /* sin almacenamiento */ }
})();
