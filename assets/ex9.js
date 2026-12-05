/* แบบฝึกหัด 9: ช่องพิมพ์คำตอบ บันทึกอัตโนมัติ ตรวจด้วยคำสำคัญ และให้คะแนนตามจุดให้คะแนนของเฉลย
   ข้อมูลทั้งหมดเก็บใน localStorage ของเบราว์เซอร์นี้เท่านั้น */
(function () {
  var KEY = 'sa-ex9-';
  function get(k, d) { try { var v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var css = '.ans-box{margin:14px 0 10px;padding:14px 16px;border:1px dashed var(--accent);border-radius:12px;background:var(--accent-soft)}' +
    '.ans-label{display:block;font-weight:700;margin-bottom:8px}.ans-max{font-weight:400;color:var(--muted)}' +
    '.ans-box textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;line-height:1.6;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);resize:vertical}' +
    '.ans-actions{display:flex;gap:10px;align-items:center;margin-top:8px;flex-wrap:wrap}' +
    '.ans-actions button,.set-score button{font:inherit;padding:7px 16px;border-radius:99px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer;font-weight:600}' +
    '.set-score button.ghost{background:var(--surface);color:var(--accent)}' +
    '.ans-saved{color:var(--muted);font-size:13px}' +
    '.ans-result{margin-top:12px;padding:12px 14px;border-radius:10px;background:var(--surface);border:1px solid var(--border)}' +
    '.kw-list{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px;padding:0;list-style:none}' +
    '.kw-list li{padding:2px 10px;border-radius:99px;font-size:13px}.kw-ok{background:var(--ok-soft);color:var(--ok)}.kw-miss{background:var(--bad-soft);color:var(--bad)}' +
    '.rub label{display:flex;gap:8px;align-items:flex-start;margin:4px 0;cursor:pointer}.rub input{margin-top:5px}' +
    '.score-line{font-weight:700;margin-top:8px}' +
    '.set-score{margin:18px 0 28px;padding:14px 16px;border-radius:12px;border:2px solid var(--ok);background:var(--ok-soft)}' +
    '.set-score table{width:100%;border-collapse:collapse;margin:8px 0}.set-score td,.set-score th{padding:4px 8px;border-bottom:1px solid var(--border);text-align:left}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function norm(s) { return String(s).toLowerCase().replace(/\s+/g, ''); }
  function evaluate(box) {
    var text = norm(box.querySelector('textarea').value);
    var kw = JSON.parse(box.getAttribute('data-kw'));
    var found = kw.map(function (k) { return k[1].some(function (a) { return text.indexOf(norm(a)) !== -1; }); });
    return { kw: kw, found: found, n: found.filter(Boolean).length };
  }
  function boxScore(box) {
    var id = box.getAttribute('data-id'), rub = JSON.parse(box.getAttribute('data-rubric'));
    var ticks = get('tick-' + id, []);
    var s = 0; rub.forEach(function (r, i) { if (ticks[i]) s += r[1]; });
    return s;
  }
  function render(box) {
    var id = box.getAttribute('data-id'), max = +box.getAttribute('data-max');
    var rub = JSON.parse(box.getAttribute('data-rubric'));
    var ev = evaluate(box), res = box.querySelector('.ans-result');
    var auto = Math.round(max * ev.n / ev.kw.length);
    var ticks = get('tick-' + id, []);
    var h = '';
    if (!box.querySelector('textarea').value.trim()) h += '<p>⚠️ ยังไม่ได้พิมพ์คำตอบ ลองตอบก่อนแล้วค่อยตรวจ จะได้ประโยชน์มากกว่า</p>';
    h += '<p><b>1) คำสำคัญที่เฉลยคาดหวัง</b> พบ ' + ev.n + ' จาก ' + ev.kw.length + ' (ประเมินอัตโนมัติคร่าว ๆ ≈ ' + auto + '/' + max + ' คะแนน)</p><ul class="kw-list">';
    ev.kw.forEach(function (k, i) { h += '<li class="' + (ev.found[i] ? 'kw-ok">✓ ' : 'kw-miss">✗ ') + esc(k[0]) + '</li>'; });
    h += '</ul><p><b>2) เทียบกับเฉลยด้านล่าง แล้วติ๊กจุดให้คะแนนที่คำตอบของคุณทำได้จริง</b></p><div class="rub">';
    rub.forEach(function (r, i) { h += '<label><input type="checkbox" data-i="' + i + '"' + (ticks[i] ? ' checked' : '') + '><span>' + esc(r[0]) + ' <b>(' + r[1] + ')</b></span></label>'; });
    h += '</div><div class="score-line">คะแนนข้อนี้: <span class="sc">' + boxScore(box) + '</span> / ' + max + '</div>';
    res.innerHTML = h; res.hidden = false;
    res.querySelectorAll('input[type=checkbox]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var t = get('tick-' + id, []); t[+cb.getAttribute('data-i')] = cb.checked; set('tick-' + id, t);
        res.querySelector('.sc').textContent = boxScore(box); updateSets();
      });
    });
    var det = box.nextElementSibling; if (det && det.tagName === 'DETAILS') det.open = true;
    set('checked-' + id, true); updateSets();
  }
  function updateSets() {
    document.querySelectorAll('.set-score').forEach(function (ss) {
      var sn = ss.getAttribute('data-set'), name = ss.getAttribute('data-name');
      var boxes = document.querySelectorAll('.ans-box[data-set="' + sn + '"]');
      var tot = 0, mx = 0, done = 0, autoT = 0, rows = '';
      boxes.forEach(function (b) {
        var id = b.getAttribute('data-id'), m = +b.getAttribute('data-max'), s = boxScore(b), ev = evaluate(b);
        var checked = get('checked-' + id, false);
        mx += m; tot += s; if (checked) done++; autoT += Math.round(m * ev.n / ev.kw.length);
        rows += '<tr><td>ข้อ ' + id.split('-').slice(1).join('.').replace(/[qa]/g, '') + '</td><td>' + (checked ? s + ' / ' + m : '<span style="color:var(--muted)">ยังไม่ตรวจ</span>') + '</td></tr>';
      });
      ss.innerHTML = '<b>📊 สรุปคะแนน' + esc(name) + '</b> · ตรวจแล้ว ' + done + ' / ' + boxes.length + ' ข้อย่อย' +
        '<table><tbody>' + rows + '</tbody></table>' +
        '<div class="score-line">คะแนนจากจุดให้คะแนนที่ติ๊ก: ' + tot + ' / ' + mx + ' · ประเมินจากคำสำคัญ ≈ ' + autoT + ' / ' + mx + '</div>' +
        '<p style="margin:8px 0 0"><button type="button" class="ghost" data-reset="' + sn + '">ล้างคำตอบและคะแนนของ' + esc(name) + '</button></p>';
    });
  }
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.ans-box').forEach(function (box) {
      var id = box.getAttribute('data-id'), ta = box.querySelector('textarea'), sv = box.querySelector('.ans-saved'), tmr;
      ta.value = get('text-' + id, '');
      ta.addEventListener('input', function () {
        clearTimeout(tmr); sv.textContent = 'กำลังบันทึก…';
        tmr = setTimeout(function () { set('text-' + id, ta.value); sv.textContent = 'บันทึกแล้ว ✓'; }, 500);
      });
      box.querySelector('.ans-check').addEventListener('click', function () { set('text-' + id, ta.value); render(box); });
      if (get('checked-' + id, false)) render(box);
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-reset]'); if (!b) return;
      var sn = b.getAttribute('data-reset');
      {
        document.querySelectorAll('.ans-box[data-set="' + sn + '"]').forEach(function (box) {
          var id = box.getAttribute('data-id');
          ['text-', 'tick-', 'checked-'].forEach(function (p) { try { localStorage.removeItem(KEY + p + id); } catch (er) {} });
          box.querySelector('textarea').value = ''; box.querySelector('.ans-result').hidden = true; box.querySelector('.ans-saved').textContent = '';
          var det = box.nextElementSibling; if (det && det.tagName === 'DETAILS') det.open = false;
        });
        updateSets();
      }
    });
    updateSets();
  });
})();
