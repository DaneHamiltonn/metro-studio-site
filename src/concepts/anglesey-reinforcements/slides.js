// The home page photographs. Without this file the first one simply stays put.
(function () {
  var hero = document.querySelector('.hero'), slides = hero.querySelectorAll('img'), at = 0;
  function show(step) {
    slides[at].classList.remove('on');
    at = (at + step + slides.length) % slides.length;
    slides[at].classList.add('on');
  }
  [['.prev', -1], ['.next', 1]].forEach(function (b) {
    var button = hero.querySelector(b[0]);
    button.hidden = false;
    button.addEventListener('click', function () { show(b[1]); });
  });
})();
