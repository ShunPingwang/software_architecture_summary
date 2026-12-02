/* โครงนำทางของเว็บไซต์: แถบบน สารบัญด้านข้าง (ทุกหน้า + หัวข้อของหน้าปัจจุบัน) ค้นหาหัวข้อทั้งเว็บไซต์
   ธีมสว่าง/มืด การติดตามหน้าที่อ่านแล้ว ปุ่มก่อนหน้า/ถัดไป และการขยายรูป
   ข้อมูลรายการหน้าและหัวข้อมาจาก assets/toc.js (window.SA_TOC) ซึ่งสร้างตอนประกอบเว็บไซต์ */
(function () {
  var TOC = window.SA_TOC || [];
  var here = 'index.html';
  try { here = decodeURIComponent(location.pathname.split('/').pop() || 'index.html') || 'index.html'; } catch (e) {}

  var store = {
    get: function (k) { try { return localStorage.getItem('sa-' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('sa-' + k, v); } catch (e) {} }
  };

  var savedTheme = store.get('theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function pageLabel(p) { return (p.n ? p.n + ' · ' : '') + p.t; }
  function highlight(text, q) {
    var i = text.toLowerCase().indexOf(q);
    if (i === -1) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }

  document.addEventListener('DOMContentLoaded', function () {
    var content = document.querySelector('.content');
    var main = document.querySelector('main');
    if (!content || !main) return;

    // ----- แถบบน -----
    var top = el('header', { class: 'topbar' });
    top.innerHTML =
      '<button class="icon-btn" id="menuBtn" aria-label="เปิดสารบัญ">☰ สารบัญ</button>' +
      '<a class="brand" href="index.html">สถาปัตยกรรมซอฟต์แวร์<small>819710 · สื่อการเรียนฉบับเรียบเรียงใหม่</small></a>' +
      '<span class="spacer"></span>' +
      '<a class="top-link" href="toc.html">สารบัญทุกหัวข้อ</a>' +
      '<button class="icon-btn" id="themeBtn" title="สลับโหมดสว่าง/มืด" aria-label="สลับโหมดสว่างหรือมืด">◐</button>' +
      '<div class="progress-bar" id="progressBar"></div>';
    document.body.insertBefore(top, document.body.firstChild);

    // ----- หัวข้อของหน้านี้ (id ถูกกำหนดไว้แล้วตอนประกอบหน้า) -----
    var heads = Array.prototype.slice.call(content.querySelectorAll('h2, h3'));
    var n = 0;
    heads.forEach(function (h) { if (!h.id) h.id = 'sec-' + (++n); });

    // ----- แถบสารบัญด้านข้าง -----
    var side = el('nav', { class: 'sidebar', 'aria-label': 'สารบัญ' });
    var search = el('input', { class: 'search', type: 'search', placeholder: 'ค้นหาหัวข้อทั้งเว็บไซต์…', id: 'navSearch', 'aria-label': 'ค้นหาหัวข้อทั้งเว็บไซต์' });
    var results = el('div', { class: 'nav-results', id: 'navResults' });
    var list = el('div', { class: 'nav-list' });
    results.hidden = true;
    side.appendChild(search); side.appendChild(results); side.appendChild(list);

    TOC.forEach(function (p) {
      var wrap = el('div', { class: 'nav-ch' + (p.s ? ' sub' : '') + (p.f === here ? ' current' : '') });
      var done = store.get('read-' + p.f) === '1' ? '<span class="done" title="อ่านแล้ว">✓</span>' : '';
      var num = p.n ? p.n.replace('บทที่ ', 'บท ') : (p.f === 'index.html' ? '⌂' : '☰');
      wrap.appendChild(el('a', { href: p.f }, '<span class="num">' + esc(num) + '</span><span class="ttl">' + esc(p.t) + '</span>' + done));
      if (p.f === here && heads.length) {
        var ul = el('ul', { class: 'nav-sub' + (heads.length <= 24 ? ' all-open' : '') });
        var grp = -1;
        heads.forEach(function (h) {
          var isH2 = h.tagName === 'H2';
          if (isH2) grp++;
          var li = el('li', { class: isH2 ? 'h2' : 'h3', 'data-grp': String(grp) });
          li.appendChild(el('a', { href: '#' + h.id, 'data-target': h.id }, esc(h.textContent)));
          ul.appendChild(li);
        });
        wrap.appendChild(ul);
      }
      list.appendChild(wrap);
    });

    var layout = el('div', { class: 'layout' });
    main.parentNode.insertBefore(layout, main);
    layout.appendChild(side);
    layout.appendChild(main);

    // ----- ค้นหาหัวข้อจากทุกหน้า -----
    function runSearch() {
      var raw = search.value.trim(), q = raw.toLowerCase();
      if (q.length < 2) { results.hidden = true; results.innerHTML = ''; list.hidden = false; return; }
      var out = [], count = 0, shown = 0, LIMIT = 120;
      TOC.forEach(function (p) {
        var items = [];
        if (pageLabel(p).toLowerCase().indexOf(q) !== -1) items.push({ href: p.f, t: pageLabel(p), l: 1 });
        (p.h || []).forEach(function (h) { if (h[2].toLowerCase().indexOf(q) !== -1) items.push({ href: p.f + '#' + h[1], t: h[2], l: h[0] }); });
        if (!items.length) return;
        count += items.length;
        if (shown >= LIMIT) return;
        out.push('<div class="res-page">' + esc(pageLabel(p)) + '</div>');
        items.forEach(function (it) {
          if (shown >= LIMIT) return;
          shown++;
          out.push('<a class="res l' + it.l + '" href="' + esc(it.href) + '">' + (it.l === 1 ? 'เปิดหน้านี้' : highlight(it.t, q)) + '</a>');
        });
      });
      results.innerHTML = count
        ? '<div class="res-count">พบ ' + count + ' รายการ' + (count > shown ? ' (แสดง ' + shown + ' รายการแรก พิมพ์เพิ่มเพื่อให้แคบลง)' : '') + '</div>' + out.join('')
        : '<div class="res-count">ไม่พบหัวข้อที่มีคำว่า "' + esc(raw) + '"</div>';
      results.hidden = false; list.hidden = true;
    }
    search.addEventListener('input', runSearch);
    document.addEventListener('keydown', function (e) {
      var t = e.target && e.target.tagName;
      if (e.key === '/' && t !== 'INPUT' && t !== 'TEXTAREA') { e.preventDefault(); document.body.classList.add('nav-open'); search.focus(); }
    });

    // ----- เมนูบนมือถือ -----
    document.getElementById('menuBtn').addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
    side.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) document.body.classList.remove('nav-open'); });

    // ----- สลับธีม -----
    document.getElementById('themeBtn').addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      var dark = cur ? cur === 'dark' : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      var next = dark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      store.set('theme', next);
    });

    // ----- ไฮไลต์หัวข้อที่กำลังอ่าน + แถบความคืบหน้า + ปุ่มกลับขึ้นบน -----
    var links = Array.prototype.slice.call(side.querySelectorAll('.nav-sub a'));
    var items = Array.prototype.slice.call(side.querySelectorAll('.nav-sub li'));
    var bar = document.getElementById('progressBar');
    var toTop = el('button', { class: 'to-top', type: 'button', 'aria-label': 'กลับขึ้นด้านบน', title: 'กลับขึ้นด้านบน' }, '↑');
    document.body.appendChild(toTop);
    toTop.addEventListener('click', function () { window.scrollTo(0, 0); });
    var lastActive = null, ticking = false;
    function update() {
      ticking = false;
      var active = null;
      for (var i = 0; i < heads.length; i++) {
        var h = heads[i];
        if (h.offsetParent === null) continue;
        if (h.getBoundingClientRect().top <= 96) active = h.id; else break;
      }
      if (active !== lastActive) {
        lastActive = active;
        var grp = null;
        links.forEach(function (a) {
          var on = a.getAttribute('data-target') === active;
          a.classList.toggle('active', on);
          if (on) {
            grp = a.parentNode.getAttribute('data-grp');
            var r = a.getBoundingClientRect(), s = side.getBoundingClientRect();
            if (r.top < s.top + 60 || r.bottom > s.bottom - 20) side.scrollTop += r.top - s.top - s.height / 3;
          }
        });
        items.forEach(function (li) { if (li.className.indexOf('h3') !== -1) li.classList.toggle('open', grp !== null && li.getAttribute('data-grp') === grp); });
      }
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%';
      toTop.classList.toggle('show', window.scrollY > 700);
    }
    function onScroll() { if (!ticking) { ticking = true; (window.requestAnimationFrame || setTimeout)(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    // ----- ทำเครื่องหมายว่าอ่านแล้ว + ปุ่มก่อนหน้า/ถัดไป (ตามลำดับการเรียน) -----
    var SEQ = TOC.filter(function (p) { return !p.x; });
    var idx = -1;
    SEQ.forEach(function (p, i) { if (p.f === here) idx = i; });
    if (idx > 0) {
      var mr = el('div', { class: 'mark-read' });
      var btn = el('button', { type: 'button' });
      var paint = function () {
        var d = store.get('read-' + here) === '1';
        btn.textContent = d ? '✓ อ่านหน้านี้แล้ว' : 'ทำเครื่องหมายว่าอ่านหน้านี้แล้ว';
        btn.classList.toggle('is-done', d);
      };
      btn.addEventListener('click', function () { store.set('read-' + here, store.get('read-' + here) === '1' ? '0' : '1'); paint(); });
      paint(); mr.appendChild(btn); content.appendChild(mr);
    }
    if (idx !== -1) {
      var pager = el('div', { class: 'pager' });
      if (idx > 0) pager.appendChild(el('a', { href: SEQ[idx - 1].f, class: 'prev' }, '<small>← ก่อนหน้า</small>' + esc(pageLabel(SEQ[idx - 1]))));
      if (idx < SEQ.length - 1) pager.appendChild(el('a', { href: SEQ[idx + 1].f, class: 'next' }, '<small>ถัดไป →</small>' + esc(pageLabel(SEQ[idx + 1]))));
      content.appendChild(pager);
    }

    // ----- ขยายรูป -----
    var lb = el('div', { class: 'lightbox' }, '<img alt="">');
    document.body.appendChild(lb);
    Array.prototype.forEach.call(content.querySelectorAll('figure img'), function (img) {
      img.addEventListener('click', function () {
        var big = lb.querySelector('img');
        big.src = img.currentSrc || img.src; big.alt = img.alt || '';
        lb.classList.add('open');
      });
    });
    lb.addEventListener('click', function () { lb.classList.remove('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { lb.classList.remove('open'); document.body.classList.remove('nav-open'); } });

    // ----- หน้าแรกและหน้าสารบัญ: แสดงหน้าที่อ่านแล้ว -----
    Array.prototype.forEach.call(content.querySelectorAll('[data-ch]'), function (e) {
      if (store.get('read-' + e.getAttribute('data-ch')) === '1') e.insertAdjacentHTML('beforeend', ' <span class="tag read-tag">✓ อ่านแล้ว</span>');
    });

    // ----- หน้าสารบัญละเอียด: กรองหัวข้อ -----
    var tf = document.getElementById('tocFilter');
    if (tf) {
      var secs = Array.prototype.slice.call(content.querySelectorAll('.toc-page'));
      var cnt = document.getElementById('tocCount');
      var own = function (li) { var a = li.querySelector('a'); return a && a.parentNode === li ? a.textContent.toLowerCase() : ''; };
      tf.addEventListener('input', function () {
        var q = tf.value.trim().toLowerCase(), total = 0;
        secs.forEach(function (sec) {
          var title = sec.querySelector('h2') ? sec.querySelector('h2').textContent.toLowerCase() : '';
          var pageHit = !q || title.indexOf(q) !== -1, any = false;
          Array.prototype.forEach.call(sec.querySelectorAll('li.l2'), function (li2) {
            var hit2 = !q || own(li2).indexOf(q) !== -1, anyChild = false;
            Array.prototype.forEach.call(li2.querySelectorAll('li.l3'), function (li3) {
              var hit3 = !q || li3.textContent.toLowerCase().indexOf(q) !== -1;
              li3.style.display = (hit3 || hit2 || pageHit) ? '' : 'none';
              if (hit3) { anyChild = true; if (q) total++; }
            });
            if (hit2 && q) total++;
            var show = hit2 || anyChild || pageHit;
            li2.style.display = show ? '' : 'none';
            if (hit2 || anyChild) any = true;
          });
          sec.style.display = (pageHit || any) ? '' : 'none';
        });
        if (cnt) cnt.textContent = q ? ('พบ ' + total + ' หัวข้อที่มีคำว่า "' + tf.value.trim() + '"') : '';
      });
    }
  });
})();
