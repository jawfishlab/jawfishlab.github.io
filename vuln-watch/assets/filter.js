/* Perimeter Risk Monitor — トップページの絞り込み (静的サイトのまま、HTML に書き出したカードの表示を切り替える)
 * 条件: キーワード (CVE 番号・製品名)、製品グループ、対応区分、公表の年・月。組み合わせて使える。
 * 条件は URL のクエリ (?q=&product=&tier=&year=&month=) にも反映し、そのまま共有できる。外部ライブラリは使わない。 */
(function () {
  "use strict";

  var SECTIONS = { must: "対応必須", rec: "対応推奨", watch: "注視", waiting: "評価材料待ち" };
  var form = document.getElementById("filters");
  if (!form) return;
  var el = {
    q: document.getElementById("f-q"),
    product: document.getElementById("f-product"),
    tier: document.getElementById("f-tier"),
    year: document.getElementById("f-year"),
    month: document.getElementById("f-month"),
    reset: document.getElementById("f-reset"),
    status: document.getElementById("f-status")
  };
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-tier]"));
  var PARAMS = { q: el.q, product: el.product, tier: el.tier, year: el.year, month: el.month };

  function normalize(s) {
    // 全角英数を半角に、大文字を小文字にそろえる (「cve-2026」「ＣＶＥ」どちらでも当たるように)
    return (s || "").replace(/[！-～]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    }).toLowerCase().trim();
  }

  function read() {
    return {
      terms: normalize(el.q.value).split(/\s+/).filter(Boolean),
      product: el.product.value,
      tier: el.tier.value,
      year: el.year.value,
      month: el.month.value
    };
  }

  function active(f) {
    return f.terms.length > 0 || !!(f.product || f.tier || f.year || f.month);
  }

  function matches(node, f) {
    if (f.tier && node.getAttribute("data-tier") !== f.tier) return false;
    if (f.product && node.getAttribute("data-groups").split("|").indexOf(f.product) === -1) return false;
    var ym = node.getAttribute("data-month") || "";
    if (f.year && ym.slice(0, 4) !== f.year) return false;
    if (f.month && ym.slice(5, 7) !== f.month) return false;
    var hay = node.getAttribute("data-search") || "";
    for (var i = 0; i < f.terms.length; i++) {
      if (hay.indexOf(f.terms[i]) === -1) return false;
    }
    return true;
  }

  function apply() {
    var f = read();
    var on = active(f);
    var total = 0;
    items.forEach(function (node) {
      var ok = matches(node, f);
      node.hidden = !ok;
      if (ok) total += 1;
    });
    Object.keys(SECTIONS).forEach(function (id) {
      var sec = document.getElementById(id);
      if (!sec) return;
      var all = sec.querySelectorAll("[data-tier]");
      var shown = 0;
      for (var i = 0; i < all.length; i++) if (!all[i].hidden) shown += 1;
      // 対応区分を指定したときは、ほかの対応区分の欄ごと隠す
      sec.hidden = !!(f.tier && SECTIONS[id] !== f.tier);
      var count = sec.querySelector(".sec-count");
      if (count) count.textContent = on ? "（" + shown + " / " + all.length + " 件）" : "";
      var empty = sec.querySelector(".filtered-empty");
      if (empty) empty.hidden = !(on && all.length > 0 && shown === 0);
      var table = sec.querySelector("table");
      if (table) table.hidden = on && shown === 0;
      var details = sec.querySelector("details");
      if (details && on && shown > 0) details.open = true;
    });
    el.status.textContent = on ? "条件に合うもの " + total + " 件（全 " + items.length + " 件）" : "全 " + items.length + " 件";
    sync();
  }

  function sync() {
    if (!window.history || !window.history.replaceState) return;
    var qs = [];
    Object.keys(PARAMS).forEach(function (k) {
      var v = PARAMS[k].value.trim();
      if (v) qs.push(encodeURIComponent(k) + "=" + encodeURIComponent(v));
    });
    var url = window.location.pathname + (qs.length ? "?" + qs.join("&") : "") + window.location.hash;
    window.history.replaceState(null, "", url);
  }

  function restore() {
    var search = window.location.search.replace(/^\?/, "");
    if (!search) return;
    search.split("&").forEach(function (pair) {
      var kv = pair.split("=");
      var key = decodeURIComponent(kv[0] || "");
      var val = decodeURIComponent((kv[1] || "").replace(/\+/g, " "));
      var input = PARAMS[key];
      if (!input) return;
      if (input.tagName === "SELECT") {
        for (var i = 0; i < input.options.length; i++) {
          if (input.options[i].value === val) { input.value = val; break; }
        }
      } else {
        input.value = val;
      }
    });
  }

  form.hidden = false;
  el.status.hidden = false;
  restore();
  el.q.addEventListener("input", apply);
  [el.product, el.tier, el.year, el.month].forEach(function (s) { s.addEventListener("change", apply); });
  el.reset.addEventListener("click", function () {
    el.q.value = "";
    [el.product, el.tier, el.year, el.month].forEach(function (s) { s.value = ""; });
    apply();
    el.q.focus();
  });
  apply();
})();
