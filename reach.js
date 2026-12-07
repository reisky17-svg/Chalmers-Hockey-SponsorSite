/* Klippen: spela bara den video som syns, och ladda ingen video innan den är nära.
   Sparar mobildata och gör sidan snabbare (filerna är 10–20 MB styck). */
(function () {
  var videos = document.querySelectorAll('.clip-media video');
  if (!videos.length) return;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) return; // kontrollerna finns kvar, användaren startar själv

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && e.intersectionRatio >= 0.6) {
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else if (!v.paused) {
        v.pause();
      }
    });
  }, { threshold: [0, 0.6] });

  videos.forEach(function (v) { io.observe(v); });
})();
