/* Televisores: se marcan (html[data-tv]) y, si el navegador del televisor dice que la pantalla es angosta, se le pide un ancho de 1280
   para que muestre SIEMPRE la versión de computador (con el menú a la izquierda) y nunca la de celular. Va justo después del meta viewport. */
(function () {
  try {
    var ua = navigator.userAgent || '';
    var TV = /SMART-?TV|SmartTV|Tizen|Web0S|WebOS|NetCast|HbbTV|BRAVIA|AFT[A-Z]{1,3}\b|Android TV|GoogleTV|CrKey|AppleTV|VIDAA|Roku|Hisense|Philips.*TV|\bTV\b|Large Screen/i;
    if (!TV.test(ua)) return;
    document.documentElement.setAttribute('data-tv', '1');
    if ((window.innerWidth || 0) < 1024) {
      var m = document.querySelector('meta[name="viewport"]');
      if (m) m.setAttribute('content', 'width=1280, viewport-fit=cover');
    }
  } catch (e) { /* nada */ }
})();
