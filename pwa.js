/* روزنامة — تسجيل الـ service worker عشان الموقع يشتغل أوفلاين ويتثبّت كتطبيق */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  var ok = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!ok) return;
  function reg() { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {}); }
  if (document.readyState === 'complete') reg();
  else window.addEventListener('load', reg);
})();
