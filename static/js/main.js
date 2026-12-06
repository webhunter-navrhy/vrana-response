// Vrána Response – menu, plánovač ročního programu, záložky, výběr zájmu, formulář.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- mobilní menu ---------- */
  var menuTl = $('.menu-tl'), menu = $('#menu');
  if (menuTl && menu) {
    var zavri = function () { menu.classList.remove('otevreno'); menuTl.setAttribute('aria-expanded', 'false'); };
    menuTl.addEventListener('click', function () {
      var o = menu.classList.toggle('otevreno');
      menuTl.setAttribute('aria-expanded', o ? 'true' : 'false');
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', zavri); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zavri(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.hlavicka')) zavri(); });
  }

  /* ---------- formulář: zájem ---------- */
  var form = $('form.formular');
  function zaskrtni(hodnota) {
    if (!form) return;
    $$('input[name="zajem"]', form).forEach(function (i) { if (i.value === hodnota) i.checked = true; });
  }
  $$('[data-zajem]').forEach(function (a) {
    a.addEventListener('click', function () { zaskrtni(a.getAttribute('data-zajem')); });
  });

  /* ---------- roční program: 12 témat od zvoleného měsíce ---------- */
  var p = $('[data-planovac]');
  var dataEl = $('#okruhy-data');
  if (p && dataEl) {
    var okruhy = JSON.parse(dataEl.textContent);
    var MESICE = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
    var elMesice = $('[data-mesice]', p), elStart = $('[data-start]', p);
    var dvojmistne = function (n) { return (n < 10 ? '0' : '') + n; };

    var plan = function () {
      var start = parseInt(elStart.value, 10) || 0;
      var vysl = [];
      for (var i = 0; i < 12; i++) vysl.push({ m: (start + i) % 12, kurz: i + 1, o: okruhy[i] });
      return vysl;
    };

    var vykresli = function () {
      elMesice.textContent = '';
      plan().forEach(function (x, idx) {
        var li = document.createElement('li');
        li.className = 'mesic' + (x.o ? '' : ' mesic-prazdny');
        li.style.animationDelay = (idx * 25) + 'ms';
        var m = document.createElement('span'); m.className = 'mesic-m'; m.textContent = MESICE[x.m];
        var sm = document.createElement('small'); sm.textContent = x.kurz + '. školení · cca 4 h'; m.appendChild(sm);
        var n = document.createElement('span'); n.className = 'mesic-n'; n.textContent = x.o ? x.o.nazev : 'Téma doplníme';
        li.appendChild(m); li.appendChild(n);
        if (x.o) { var c = document.createElement('span'); c.className = 'mesic-c'; c.textContent = dvojmistne(x.o.c); li.appendChild(c); }
        elMesice.appendChild(li);
      });
    };
    elStart.addEventListener('change', vykresli);

    var tlPlan = $('[data-poptat-plan]', p);
    if (tlPlan && form) {
      tlPlan.addEventListener('click', function () {
        var radky = plan().map(function (x) { return MESICE[x.m] + ': ' + (x.o ? x.o.nazev : '(téma doplníme)'); });
        $('textarea[name="plan"]', form).value = tlPlan.getAttribute('data-zajem-plan') + ' po cca 4 h, až 25 lidí, začátek: ' + MESICE[parseInt(elStart.value, 10) || 0] + '\n' + radky.join('\n');
        $('.pole-plan', form).hidden = false;
        $$('input[data-plan]', form).forEach(function (i) { i.checked = true; });
      });
    }
    vykresli();
  }

  if (form) {
    var zrusit = $('.plan-zrusit', form);
    if (zrusit) zrusit.addEventListener('click', function () {
      $('textarea[name="plan"]', form).value = '';
      $('.pole-plan', form).hidden = true;
      $$('input[data-plan]', form).forEach(function (i) { i.checked = false; });
    });
  }

  /* ---------- záložky (Kurzy a ceny, Pro koho) – každá skupina zvlášť ---------- */
  $$('[role="tablist"]').forEach(function (seznam) {
    var taby = $$('[role="tab"]', seznam);
    var vyber = function (t, fokus) {
      taby.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(x.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (fokus) t.focus();
    };
    taby.forEach(function (t, i) {
      t.addEventListener('click', function () { vyber(t); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = taby[(i + 1) % taby.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = taby[(i - 1 + taby.length) % taby.length];
        else if (e.key === 'Home') n = taby[0];
        else if (e.key === 'End') n = taby[taby.length - 1];
        if (n) { e.preventDefault(); vyber(n, true); }
      });
    });
  });

  /* ---------- formulář: demo / ostrý režim ---------- */
  $$('form.formular').forEach(function (f) {
    var stav = f.querySelector('.formular-stav');
    f.addEventListener('submit', function (e) {
      var endpoint = f.getAttribute('data-endpoint');
      var demo = f.getAttribute('data-demo') === '1';
      e.preventDefault();
      if (f.querySelector('.past input').value) return;
      if (demo || !endpoint) {
        stav.textContent = 'Ukázka formuláře: nic se neodesílá. Po spuštění webu bude poptávka doručena na e-mail.';
        return;
      }
      stav.textContent = 'Odesílám…';
      fetch(endpoint, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); f.reset(); stav.textContent = 'Děkujeme, poptávka byla odeslána. Ozveme se co nejdříve.'; })
        .catch(function () { stav.textContent = 'Odeslání se nepodařilo. Napište prosím na e-mail uvedený vlevo.'; });
    });
  });
})();
