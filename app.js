const CATS = [
  ["胸", [["bench","ベンチプレス","kg"],["dbpress","ダンベルプレス","kg"],["dbfly","ダンベルフライ","kg"],["incline","インクライン系","kg"],["decline","デクライン系","kg"]]],
  ["肩・腕", [["shpress","ショルダープレス","kg"],["milpress","ミリタリープレス","kg"],["upright","アップライトロウ","kg"],["reardelt","リアデルトフライ","kg"],["curl","アームカール","kg"],["kickback","キックバック","kg"],["french","フレンチプレス","kg"]]],
  ["背中", [["bor","ベントオーバーロウ","kg"],["onerow","ワンハンドロウ","kg"],["shrug","シュラッグ","kg"]]],
  ["脚", [["squat","スクワット","kg"],["deadlift","デッドリフト","kg"],["bulgsq","ブルガリアンスクワット","kg"],["rdl","ルーマニアンデッドリフト","kg"],["hipthrust","ヒップリフト","kg"],["sidelunge","シャフトサイドランジ","kg"],["isosq","アイソメトリクススクワット","sec"]]],
  ["体幹", [["landmine","ランドマイン","kg"],["slrdl","片足ルーマニアンデッド","kg"]]],
  ["爆発力", [["clean","クリーン","kg"],["highpull","ハイプル","kg"],["jerk","ジャーク","kg"]]],
  ["機能的", [["platerot","プレートローテーション","kg"],["gbpress","グルートブリッジプレス","kg"],["pinsq","二―オンピンスクワット","kg"],["depthland","デプス着地","bw"],["depthjump","デプスジャンプ","bw"],["onearmdb","片手ダンベルプレス","kg"],["bridgedb","ブリッジデッドバグ","bw"],["kbslide","ケトルベルスライド","kg"],["boxjump","ボックスジャンプ","bw"]]],
  ["アジリティ", [["bulgjump","ブルガリアンスクワットジャンプ","bw"],["skater","スケータージャンプ","bw"]]],
  ["アップ", [["walldrill","ウォールドリル","bw"],["sidelungedrop","サイドランジドロップ","bw"],["anklehop","アンクルホップ","bw"]]],
];
const EX = {};
CATS.forEach(([c, list]) => list.forEach(([id, name, kind]) => { EX[id] = { id, name, kind, cat: c }; }));
const KINDS = { kg: { w: 20, r: 10, s: 3 }, bw: { r: 10, s: 3 }, sec: { t: 20, s: 3 } };
const KIND_LABEL = { kg: "重量と回数", bw: "回数だけ", sec: "時間(秒)" };
const DOW = ["月","火","水","木","金","土","日"];
const BIG3 = [["bench","ベンチ"],["squat","スクワット"],["deadlift","デッド"]];
const WEEK_GOAL = 3, PT_ATT = 10, PT_WEEK = 20, PT_PB = 5;
const TITLES = [[0, "ルーキー"], [100, "ブロンズ"], [300, "シルバー"], [600, "ゴールド"], [1000, "プラチナ"]];
const PERIODS = [["week", "今週"], ["month", "今月"], ["all", "通算"]];

const S = {
  uid: null, myName: "", loaded: false, timedOut: false, authState: "loading", authMode: "login", busy: false, noMember: false, shown: false, online: navigator.onLine !== false,
  members: {}, mine: {}, myAtt: {}, custom: [], meta: { nick: "", position: "" }, cx: {},
  docExists: false, pending: 0, names: {},
  tab: "log", date: today(), cat: "recent", sel: null, draft: null, adding: false,
  pos: "all", attPer: "week", rkPer: "month", rkMode: "points", boardEx: "bench", meEx: null, calMonth: today().slice(0, 7), armed: null,
};

function pad(n){ return String(n).padStart(2, "0"); }
function fmt(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function today(){ return fmt(new Date()); }
function parseD(s){ const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function addDays(s, n){ const d = parseD(s); d.setDate(d.getDate() + n); return fmt(d); }
function weekStart(s){ return addDays(s, -((parseD(s).getDay() + 6) % 7)); }
function mdw(s){ const d = parseD(s); return (d.getMonth() + 1) + "/" + d.getDate() + "(" + DOW[(d.getDay() + 6) % 7] + ")"; }
function md(s){ const d = parseD(s); return (d.getMonth() + 1) + "/" + d.getDate(); }
function weekDates(){ const w = weekStart(today()); return Array.from({ length: 7 }, (_, i) => addDays(w, i)); }
function num(v){ return Math.round(v * 100) / 100; }
function r1(v){ return Math.round(v * 10) / 10; }
function inRange(d, per){
  if (per === "all") return true;
  if (per === "week") { const w = weekDates(); return d >= w[0] && d <= w[6]; }
  return d.startsWith(today().slice(0, 7));
}
function h(tag, attrs, ...kids){
  const el = document.createElement(tag);
  for (const k in (attrs || {})) {
    const v = attrs[k];
    if (v === false || v == null) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) { if (c == null || c === false) continue; el.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return el;
}
function clear(el){ while (el.firstChild) el.removeChild(el.firstChild); return el; }
function $(id){ return document.getElementById(id); }
function chipRow(el, items, cur, on){
  clear(el);
  items.forEach(([k, l]) => el.append(h("button", { class: "chip", type: "button", "aria-pressed": String(cur === k), onclick: () => on(k) }, l)));
}

/* ---------- exercise info ---------- */
const est = e => e.w ? e.w * (1 + (e.r || 1) / 30) : 0;
function rebuildCx(){
  const cx = {};
  S.custom.forEach(c => { cx[c.id] = { id: c.id, name: c.n, kind: c.k, cat: "自分の種目" }; });
  Object.keys(S.mine).forEach(d => (S.mine[d] || []).forEach(e => { if (!EX[e.e] && e.nm && !cx[e.e]) cx[e.e] = { id: e.e, name: e.nm, kind: e.k || "bw", cat: "自分の種目" }; }));
  S.cx = cx;
}
const exOf = id => EX[id] || S.cx[id] || null;
const einfo = e => EX[e.e] || { id: e.e, name: e.nm || "(種目)", kind: e.k || (e.w ? "kg" : e.t ? "sec" : "bw") };
function entryText(e){
  const k = einfo(e).kind;
  if (k === "kg") return num(e.w) + "kg × " + e.r + "回 × " + e.s + "セット";
  if (k === "sec") return e.t + "秒 × " + e.s + "セット";
  return e.r + "回 × " + e.s + "セット";
}
function sortedDates(days){ return Object.keys(days).filter(d => (days[d] || []).length).sort(); }
function lastFor(id){
  for (const d of sortedDates(S.mine).reverse()) {
    if (d === S.date) continue;
    const list = S.mine[d].filter(e => e.e === id);
    if (list.length) return { e: list[list.length - 1], date: d };
  }
  const own = (S.mine[S.date] || []).filter(e => e.e === id);
  return own.length ? { e: own[own.length - 1], date: S.date } : null;
}
function bestOf(days, id){
  let best = null;
  for (const d of Object.keys(days)) for (const e of (days[d] || [])) {
    if (e.e !== id || !e.w) continue;
    const v = est(e);
    if (!best || v > best.v) best = { v, w: e.w, r: e.r, date: d };
  }
  return best;
}
function recentIds(){
  const cnt = {};
  for (const d of Object.keys(S.mine)) for (const e of (S.mine[d] || [])) cnt[e.e] = (cnt[e.e] || 0) + 1;
  return Object.keys(cnt).filter(id => exOf(id)).sort((a, b) => cnt[b] - cnt[a]).slice(0, 8);
}

/* ---------- attendance / points ---------- */
function statusOf(r, date){ if ((r.days[date] || []).length) return "p"; return (r.att && r.att[date]) || ""; }
function attDates(r){
  const set = new Set(sortedDates(r.days));
  Object.keys(r.att || {}).forEach(d => { if (r.att[d] === "p") set.add(d); });
  return [...set].sort();
}
function countStatus(r, per){
  const o = { p: 0, r: 0, a: 0 };
  const all = new Set([...sortedDates(r.days), ...Object.keys(r.att || {})]);
  all.forEach(d => { if (!inRange(d, per)) return; const s = statusOf(r, d); if (s) o[s]++; });
  return o;
}
function weekGoals(r, per){
  const byW = {}; attDates(r).forEach(d => { const w = weekStart(d); byW[w] = (byW[w] || 0) + 1; });
  return Object.keys(byW).filter(w => byW[w] >= WEEK_GOAL && inRange(w, per)).length;
}
function streak(r){
  const byW = {}; attDates(r).forEach(d => { const w = weekStart(d); byW[w] = (byW[w] || 0) + 1; });
  const ok = w => (byW[w] || 0) >= WEEK_GOAL;
  let w = weekStart(today()), n = 0;
  if (!ok(w)) w = addDays(w, -7);
  while (ok(w)) { n++; w = addDays(w, -7); }
  return n;
}
function pbDates(r){
  const best = {}, out = [];
  sortedDates(r.days).forEach(d => {
    const day = {};
    r.days[d].forEach(e => { if (e.w) day[e.e] = Math.max(day[e.e] || 0, est(e)); });
    Object.keys(day).forEach(id => { if (best[id] != null && day[id] > best[id] + 0.01) out.push(d); best[id] = Math.max(best[id] || 0, day[id]); });
  });
  return out;
}
function points(r, per){
  const att = countStatus(r, per).p, wk = weekGoals(r, per), pb = pbDates(r).filter(d => inRange(d, per)).length;
  return { pt: att * PT_ATT + wk * PT_WEEK + pb * PT_PB, att, wk, pb };
}
function growth(r, per){
  const byEx = {};
  sortedDates(r.days).forEach(d => r.days[d].forEach(e => { if (e.w) (byEx[e.e] = byEx[e.e] || []).push({ d, v: est(e) }); }));
  const vals = [];
  Object.keys(byEx).forEach(id => {
    const L = byEx[id], inP = L.filter(x => inRange(x.d, per)); if (!inP.length) return;
    const first = inP[0].d, before = L.filter(x => x.d < first);
    let base;
    if (before.length) base = Math.max(...before.map(x => x.v));
    else { const dates = new Set(inP.map(x => x.d)); if (dates.size < 2) return; base = Math.max(...inP.filter(x => x.d === first).map(x => x.v)); }
    const cur = Math.max(...inP.map(x => x.v));
    vals.push(Math.max(0, (cur - base) / base * 100));
  });
  return vals.length ? { v: vals.reduce((a, b) => a + b, 0) / vals.length, n: vals.length } : null;
}
const titleOf = p => TITLES.filter(t => p >= t[0]).pop()[1];
const nextTitle = p => TITLES.find(t => t[0] > p) || null;

let toastTimer = null;
function toast(msg, pb){
  const box = clear($("toastbox"));
  box.append(h("div", { class: "toast" + (pb ? " pb" : "") }, msg));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => clear(box), pb ? 3600 : 2000);
}

/* ---------- writes ---------- */
const canEdit = () => !!(S.uid && S.docExists);
let writeChain = Promise.resolve();
function enqueue(fn){ S.pending++; const p = writeChain.then(fn); writeChain = p.catch(() => {}).then(() => { S.pending--; }); return p; }
async function save(patch){ await Backend.update(S.uid, patch); }
function refreshAll(){ rebuildCx(); renderBanner(); renderLog(); renderAtt(); renderRank(); renderMe(); }

/* ---------- banner ---------- */
function renderBanner(){
  const b = clear($("banner")); let msg = "";
  if (!S.online) msg = "オフラインです。記録は端末に保存され、電波が戻ると自動で共有されます。";
  else if (S.timedOut && !S.loaded) msg = "データをまだ取得できません。電波の良い場所で、そのままお待ちください。";
  if (msg) b.append(h("div", { class: "banner" }, msg));
  const nm = S.meta.nick || S.myName || "";
  $("who").textContent = nm ? nm + " さん" : "";
}

/* ---------- 記録タブ ---------- */
function renderDatebar(){
  const t = today(); const bar = clear($("datebar"));
  const move = n => { const s = addDays(S.date, n); if (s <= t) { S.date = s; renderLog(); } };
  bar.append(
    h("button", { class: "ib", type: "button", "aria-label": "前の日", onclick: () => move(-1) }, "◀"),
    h("div", { class: "d" }, S.date === t ? "今日" : mdw(S.date), h("small", null, S.date === t ? mdw(S.date) : "タップで今日へ")),
    h("button", { class: "ib", type: "button", "aria-label": "次の日", disabled: S.date >= t, onclick: () => move(1) }, "▶"),
  );
  if (S.date !== t) bar.children[1].addEventListener("click", () => { S.date = t; renderLog(); });
}
function renderCats(){
  const items = [["recent", "よく使う"], ...CATS.map(([c]) => [c, c]), ["mine", "自分の種目"]];
  chipRow($("cats"), items, S.cat, k => { S.cat = k; S.adding = false; try { localStorage.setItem("rl_cat", k); } catch (e) {} renderCats(); renderExGrid(); renderAddEx(); });
}
function renderExGrid(){
  const g = clear($("exgrid")); g.style.display = "";
  let ids;
  if (S.cat === "recent") {
    ids = recentIds();
    if (!ids.length) { g.style.display = "block"; g.append(h("p", { class: "empty" }, "まだ記録がありません。上のカテゴリから種目をえらんでください。")); return; }
  } else if (S.cat === "mine") ids = S.custom.map(c => c.id);
  else ids = (CATS.find(c => c[0] === S.cat) || [0, []])[1].map(x => x[0]);
  ids.forEach(id => {
    const x = exOf(id); if (!x) return; const l = lastFor(id);
    g.append(h("button", { class: "ex", type: "button", "aria-pressed": String(S.sel === id), onclick: () => selectEx(id) }, x.name, l ? h("small", null, "前回 " + entryText(l.e)) : null));
  });
  if (S.cat === "mine") g.append(h("button", { class: "ex add", type: "button", disabled: !canEdit(), onclick: () => { S.adding = true; renderAddEx(); } }, "＋ 種目を追加"));
}
function renderAddEx(){
  const box = clear($("addex"));
  if (S.cat !== "mine") return;
  if (!S.custom.length && !S.adding) box.append(h("p", { class: "empty", style: "margin-top:10px" }, "リストにない種目は、「＋ 種目を追加」で自分用に登録できます。"));
  if (!S.adding) return;
  let kind = "kg";
  const name = h("input", { type: "text", id: "ax-name", maxlength: "20", placeholder: "例: ファーマーズウォーク" });
  const seg = h("div", { class: "seg" });
  const draw = () => { clear(seg); Object.keys(KIND_LABEL).forEach(k => seg.append(h("button", { type: "button", "aria-pressed": String(kind === k), onclick: () => { kind = k; draw(); } }, KIND_LABEL[k]))); };
  draw();
  const err = h("p", { class: "err", role: "alert" });
  const ok = h("button", { class: "primary", type: "button", onclick: async () => {
    const n = name.value.trim();
    if (!n) { err.textContent = "種目名を入力してください"; return; }
    if (S.custom.length >= 30) { err.textContent = "追加できる種目は30個までです"; return; }
    if (S.custom.some(c => c.n === n) || Object.values(EX).some(x => x.name === n)) { err.textContent = "同じ名前の種目がすでにあります"; return; }
    const c = { id: "c" + Date.now().toString(36), n, k: kind };
    S.custom = [...S.custom, c]; rebuildCx();
    try { await enqueue(() => save({ custom: S.custom })); } catch (e) { err.textContent = "保存できませんでした。通信を確認してください"; return; }
    S.adding = false; toast("「" + n + "」を追加しました"); renderExGrid(); renderAddEx(); selectEx(c.id); renderMe();
  } }, "この種目を追加");
  box.append(h("div", { class: "card", style: "margin:12px 0 0;background:var(--bg)" }, h("h2", null, "新しい種目"),
    h("div", { class: "field" }, h("label", { for: "ax-name" }, "種目名(20文字まで)"), name),
    h("div", { class: "field" }, h("label", null, "記録のしかた"), seg), ok, err,
    h("button", { class: "ghost", type: "button", style: "margin-top:8px;width:100%", onclick: () => { S.adding = false; renderAddEx(); } }, "やめる")));
}
function selectEx(id){
  S.sel = id; const x = exOf(id); const l = lastFor(id);
  S.draft = Object.assign({}, KINDS[x.kind], l ? pick(l.e) : {}, { n: "" });
  renderExGrid(); renderForm();
  const w = $("formwrap"); if (w.scrollIntoView) w.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
function pick(e){ const o = {}; ["w", "r", "s", "t"].forEach(k => { if (e[k] != null) o[k] = e[k]; }); return o; }
function stepper(key, label, unit, steps, id){
  const input = h("input", { type: "number", inputmode: "decimal", id, min: "0", step: "any", value: String(S.draft[key]) });
  input.addEventListener("input", () => { S.draft[key] = parseFloat(input.value) || 0; setErr(""); });
  const bump = n => () => { S.draft[key] = Math.max(0, num((S.draft[key] || 0) + n)); input.value = String(S.draft[key]); setErr(""); };
  const row = h("div", { class: "row" });
  steps.slice().reverse().forEach(s => row.append(h("button", { type: "button", "aria-label": label + " −" + s, onclick: bump(-s) }, "−" + s)));
  row.append(input);
  steps.forEach(s => row.append(h("button", { type: "button", "aria-label": label + " +" + s, onclick: bump(s) }, "+" + s)));
  row.append(h("span", { class: "unit" }, unit));
  return h("div", { class: "stp" }, h("label", { for: id }, label), row);
}
function setErr(t){ const e = $("formerr"); if (e) e.textContent = t; }
function renderForm(){
  const wrap = clear($("formwrap"));
  const x = S.sel && exOf(S.sel); if (!x) return;
  const l = lastFor(S.sel); const card = h("div", { class: "card form" });
  card.append(h("h2", null, "2. " + x.name));
  if (l) card.append(h("p", { class: "last" }, "前回(" + md(l.date) + "): " + entryText(l.e) + " を入れてあります"));
  if (x.kind === "kg") card.append(stepper("w", "重量", "kg", [2.5, 5], "f-w"));
  if (x.kind === "sec") card.append(stepper("t", "時間", "秒", [5, 10], "f-t"));
  if (x.kind !== "sec") card.append(stepper("r", "回数", "回", [1], "f-r"));
  card.append(stepper("s", "セット数", "セット", [1], "f-s"));
  const memo = h("input", { class: "memo", id: "f-n", type: "text", maxlength: "30", placeholder: "メモ(任意) 例: 箱40cm、きつかった", value: S.draft.n || "" });
  memo.addEventListener("input", () => { S.draft.n = memo.value; });
  card.append(h("div", { class: "field" }, h("label", { for: "f-n" }, "メモ"), memo));
  card.append(h("button", { class: "primary", type: "button", disabled: !canEdit(), onclick: onAdd }, canEdit() ? "記録する" : "記録できません"), h("p", { class: "err", id: "formerr", role: "alert" }));
  wrap.append(card);
}
async function onAdd(){
  const x = exOf(S.sel); const d = S.draft; const e = { e: x.id };
  if (x.kind === "kg") { if (!(d.w > 0)) return setErr("重量を入力してください"); e.w = d.w; }
  if (x.kind === "sec") { if (!(d.t > 0)) return setErr("時間を入力してください"); e.t = d.t; }
  if (x.kind !== "sec") { if (!(d.r >= 1)) return setErr("回数を入力してください"); e.r = Math.round(d.r); }
  if (!(d.s >= 1)) return setErr("セット数を入力してください");
  e.s = Math.round(d.s);
  if (!EX[x.id]) { e.nm = x.name; e.k = x.kind; }
  if (d.n && d.n.trim()) e.n = d.n.trim().slice(0, 30);
  const prev = bestOf(S.mine, x.id); const date = S.date;
  const next = [...(S.mine[date] || []), e];
  S.mine[date] = next;
  try {
    await enqueue(() => save({ days: { [date]: S.mine[date] } }));
    const isPb = x.kind === "kg" && prev && est(e) > prev.v + 0.01;
    toast(isPb ? "自己ベスト更新! +" + PT_PB + "pt " + x.name + " 推定" + r1(est(e)) + "kg" : "記録しました", isPb);
    S.sel = null; S.draft = null; refreshAll();
  } catch (err) {
    S.mine[date] = next.slice(0, -1); setErr("保存できませんでした。通信を確認して、もう一度押してください。");
  }
}
function renderToday(){
  const card = clear($("today")); const list = S.mine[S.date] || [];
  card.append(h("h2", null, (S.date === today() ? "今日" : mdw(S.date)) + "の記録"));
  if (!list.length) { card.append(h("p", { class: "empty" }, "まだ記録がありません。上の種目をタップして始めましょう。")); return; }
  list.forEach((e, i) => {
    const key = S.date + "#" + i; const armed = S.armed === key;
    const del = h("button", { class: "del" + (armed ? " arm" : ""), type: "button", disabled: !canEdit(), "aria-label": einfo(e).name + "を削除",
      onclick: async () => {
        if (S.armed !== key) { S.armed = key; renderToday(); setTimeout(() => { if (S.armed === key) { S.armed = null; renderToday(); } }, 3000); return; }
        S.armed = null; const date = S.date;
        S.mine[date] = (S.mine[date] || []).filter((_, j) => j !== i);
        try { await enqueue(() => save({ days: { [date]: S.mine[date] } })); toast("削除しました"); } catch (err) { toast("削除できませんでした"); }
        refreshAll();
      } }, armed ? "もう一度で削除" : "削除");
    card.append(h("div", { class: "entry" }, h("div", { class: "t" }, h("b", null, einfo(e).name), h("span", null, entryText(e) + (e.n ? "  / " + e.n : ""))), del));
  });
  const vol = list.reduce((a, e) => a + (e.w ? e.w * e.r * e.s : 0), 0);
  card.append(h("p", { class: "small muted", style: "margin:10px 0 0" }, list.length + "件" + (vol ? " ・ 総挙上量 " + Math.round(vol).toLocaleString("ja-JP") + "kg" : "")));
}
function renderAttRow(){
  const card = clear($("attrow")); card.append(h("h2", null, (S.date === today() ? "今日" : mdw(S.date)) + "の出席"));
  if ((S.mine[S.date] || []).length) { card.append(h("p", { class: "small muted", style: "margin:0" }, "筋トレの記録があるので、出席として数えます。")); return; }
  const seg = h("div", { class: "seg" });
  [["p", "出席", ""], ["r", "見学", "r"], ["a", "欠席", "a"]].forEach(([code, label, cls]) => {
    seg.append(h("button", { class: cls, type: "button", disabled: !canEdit(), "aria-pressed": String(S.myAtt[S.date] === code), onclick: async () => {
      const date = S.date, cur = S.myAtt[date], val = cur === code ? "" : code;
      S.myAtt[date] = val;
      try { await enqueue(() => save({ att: { [date]: val } })); } catch (e) { S.myAtt[date] = cur; toast("保存できませんでした"); }
      refreshAll();
    } }, label));
  });
  card.append(seg, h("p", { class: "small muted", style: "margin:10px 0 0" }, "筋トレをしなかった日も、出席・見学(けがなどで別メニュー)・欠席を残せます。もう一度タップで取り消します。"));
}
function settingsForm(after){
  let pos = S.meta.position || "FW";
  const name = h("input", { type: "text", id: "set-" + Math.random().toString(36).slice(2, 7), maxlength: "12", value: S.meta.nick || S.myName || "", placeholder: "例: 田中" });
  const seg = h("div", { class: "seg" });
  const draw = () => { clear(seg); ["FW", "BK", "その他"].forEach(p => seg.append(h("button", { type: "button", "aria-pressed": String(pos === p), onclick: () => { pos = p; draw(); } }, p))); };
  draw();
  const err = h("p", { class: "err", role: "alert" });
  const btn = h("button", { class: "primary", type: "button", onclick: async () => {
    const nick = name.value.trim();
    if (!nick) { err.textContent = "表示名を入力してください"; return; }
    const old = S.meta; S.meta = { nick, position: pos };
    try { await enqueue(() => save({ nick, position: pos })); toast("保存しました"); after && after(); refreshAll(); }
    catch (e) { S.meta = old; err.textContent = "保存できませんでした。通信を確認してください"; }
  } }, "保存する");
  btn.disabled = !canEdit();
  return h("div", null, h("div", { class: "field" }, h("label", { for: name.id }, "表示名(12文字まで)"), name), h("div", { class: "field" }, h("label", null, "ポジション"), seg), btn, err);
}
function renderLog(){ renderDatebar(); renderCats(); renderExGrid(); renderAddEx(); renderForm(); renderToday(); renderAttRow(); }

/* ---------- team data ---------- */
function memberList(){
  const rows = Object.keys(S.members).filter(u => u !== S.uid).map(uid => { const m = S.members[uid]; return { uid, nick: m.nick || "", position: m.position || "", days: m.days || {}, att: m.att || {} }; });
  if (S.uid && (S.docExists || S.meta.nick || Object.keys(S.mine).length || Object.keys(S.myAtt).length)) rows.push({ uid: S.uid, nick: S.meta.nick, position: S.meta.position, days: S.mine, att: S.myAtt });
  return rows;
}
const nameOf = r => r.nick || S.names[r.uid] || (r.uid === S.uid ? S.myName : "") || "部員";
function filtered(){
  const all = memberList();
  return all.filter(r => S.pos === "all" || (S.pos === "other" ? r.position !== "FW" && r.position !== "BK" : r.position === S.pos));
}
function posChips(el){ chipRow(el, [["all", "全員"], ["FW", "FW"], ["BK", "BK"], ["other", "その他"]], S.pos, k => { S.pos = k; renderAtt(); renderRank(); }); }
const nameCell = r => [nameOf(r), r.position ? h("span", { class: "tag" }, r.position) : null];

/* ---------- 出席タブ ---------- */
function renderAtt(){
  posChips($("attpos"));
  chipRow($("attper"), PERIODS.slice(0, 2), S.attPer, k => { S.attPer = k; renderAtt(); });
  const rows = filtered(), t = today(), wk = weekDates();
  const sum = clear($("attsum")), list = clear($("attlist"));
  $("atth").textContent = S.attPer === "week" ? "今週の出席状況" : "今月の出席状況";
  if (!S.loaded) list.append(h("p", { class: "empty" }, "読み込み中…"));
  else if (!rows.length) list.append(h("p", { class: "empty" }, "まだ誰も登録していません。最初の記録や出席をつけてみましょう。"));
  else {
    const info = rows.map(r => ({ r, c: countStatus(r, S.attPer), g: weekGoals(r, S.attPer), s: streak(r) }));
    info.sort((a, b) => b.c.p - a.c.p || nameOf(a.r).localeCompare(nameOf(b.r), "ja"));
    const here = info.filter(i => i.c.p > 0).length;
    sum.append(h("p", { class: "small muted", style: "margin:0 0 8px" }, (S.attPer === "week" ? "今週は " : "今月は ") + here + " / " + rows.length + "人が出席  ・  週" + WEEK_GOAL + "回で目標達成"));
    if (S.attPer === "week") {
      const none = info.filter(i => i.c.p === 0).map(i => nameOf(i.r));
      if (none.length) sum.append(h("div", { class: "alert" }, "今週まだ出席がない人: " + none.join("、")));
    }
    const elapsed = S.attPer === "month" ? parseD(t).getDate() : 1;
    info.forEach(({ r, c, g, s }) => {
      if (S.attPer === "week") {
        const dots = h("div", { class: "dots" }, wk.map((d, i) => { const st = statusOf(r, d); return h("span", { class: "dot" + (st === "p" ? " on" : st === "r" ? " obs" : st === "a" ? " abs" : "") + (d === t ? " today" : ""), title: md(d) }, DOW[i]); }));
        list.append(h("div", { class: "wk" + (r.uid === S.uid ? " me" : "") }, h("div", { class: "nm" }, nameCell(r)), dots, h("div", { class: "cnt" }, c.p)));
      } else {
        list.append(h("div", { class: "bar" + (r.uid === S.uid ? " me" : "") },
          h("div", { class: "main" }, h("div", { class: "nm" }, nameCell(r)), h("div", { class: "track" }, h("div", { class: "fill", style: "width:" + Math.min(100, Math.round(c.p / elapsed * 100)) + "%" }))),
          h("div", { class: "val" }, h("b", null, c.p + "日"), h("span", null, "見学" + c.r + " 欠席" + c.a + " 目標" + g + "週"))));
      }
    });
  }
  const fd = clear($("feed")), items = [];
  rows.forEach(r => sortedDates(r.days).forEach(d => items.push({ r, d, list: r.days[d] })));
  items.sort((a, b) => b.d.localeCompare(a.d) || nameOf(a.r).localeCompare(nameOf(b.r), "ja"));
  if (!items.length) fd.append(h("p", { class: "empty" }, "記録があると、ここに新しい順で表示されます。"));
  items.slice(0, 12).forEach(({ r, d, list }) => {
    const names = list.slice(0, 4).map(e => einfo(e).name + " " + entryText(e).replace(/ × /g, "×").replace("セット", "set"));
    fd.append(h("div", { class: "feed" }, h("div", { class: "hd" }, md(d) + "  " + nameOf(r)), h("div", { class: "bd" }, names.join(" / ") + (list.length > 4 ? " ほか" + (list.length - 4) + "件" : ""))));
  });
}

/* ---------- ランキングタブ ---------- */
function ranked(items){ return items.map(x => Object.assign({ rank: 1 + items.filter(y => y.v > x.v).length }, x)); }
function renderRank(){
  posChips($("rkpos"));
  chipRow($("rkper"), PERIODS, S.rkPer, k => { S.rkPer = k; renderRank(); });
  chipRow($("rkmode"), [["points", "ポイント"], ["att", "出席"], ["growth", "伸び率"], ["best", "ベスト記録"]], S.rkMode, k => { S.rkMode = k; renderRank(); });
  const per = S.rkPer, rows = filtered(), list = clear($("rklist")), info = clear($("rkinfo"));
  const perLabel = PERIODS.find(p => p[0] === per)[1];
  $("rkh").textContent = ({ points: "総合ポイント", att: "出席日数", growth: "伸び率", best: "ベスト記録" })[S.rkMode] + (S.rkMode === "best" ? "" : "(" + perLabel + ")");
  const rules = clear($("rules"));
  rules.append(h("ul", null,
    h("li", null, "出席した日(筋トレの記録、または「出席」)  1日 " + PT_ATT + "pt"),
    h("li", null, "週" + WEEK_GOAL + "日以上出席した週  +" + PT_WEEK + "pt"),
    h("li", null, "自己ベスト(推定1RM)を更新  1回 +" + PT_PB + "pt"),
    h("li", null, "見学・欠席はポイントなし(出席の記録は大切です)")),
    h("p", { class: "small muted", style: "margin:8px 0 4px" }, "称号は通算ポイントで決まります。"),
    h("ul", null, TITLES.map(t => h("li", null, t[1] + "  " + t[0] + "pt〜"))),
    h("p", { class: "small muted", style: "margin:8px 0 0" }, "伸び率は、期間中の推定1RMが、期間前(なければ最初の日)に比べて何%伸びたかを、種目ごとに平均した値です。体格に関係なく比べられます。"));
  if (!S.loaded) { list.append(h("p", { class: "empty" }, "読み込み中…")); return; }
  if (!rows.length) { list.append(h("p", { class: "empty" }, "まだ誰も登録していません。")); return; }
  let items = [];
  if (S.rkMode === "points") {
    items = rows.map(r => { const p = points(r, per), all = points(r, "all").pt; return { r, v: p.pt, main: p.pt + "pt", sub: "出席" + p.att + " 目標" + p.wk + "週 PB" + p.pb, tag: titleOf(all) }; });
  } else if (S.rkMode === "att") {
    items = rows.map(r => { const c = countStatus(r, per); return { r, v: c.p, main: c.p + "日", sub: "見学" + c.r + " 欠席" + c.a + " 連続" + streak(r) + "週" }; });
  } else if (S.rkMode === "growth") {
    items = rows.map(r => ({ r, g: growth(r, per) })).filter(x => x.g).map(x => ({ r: x.r, v: x.g.v, main: "+" + r1(x.g.v) + "%", sub: x.g.n + "種目の平均" }));
    info.append(h("p", { class: "small muted", style: "margin:0 0 8px" }, "2回以上記録した重量種目が対象です。"));
  } else {
    const used = new Set(); rows.forEach(r => Object.keys(r.days).forEach(d => (r.days[d] || []).forEach(e => { if (EX[e.e] && EX[e.e].kind === "kg") used.add(e.e); })));
    ["bench", "squat", "deadlift"].forEach(id => used.add(id));
    const ids = [...used].filter(id => EX[id]); if (!ids.includes(S.boardEx)) S.boardEx = "bench";
    info.append(h("select", { "aria-label": "種目", onchange: e => { S.boardEx = e.target.value; renderRank(); } }, ids.map(id => h("option", { value: id, selected: id === S.boardEx }, EX[id].name))));
    items = rows.map(r => ({ r, b: bestOf(r.days, S.boardEx) })).filter(x => x.b).map(x => ({ r: x.r, v: x.b.v, main: r1(x.b.v) + "kg", sub: num(x.b.w) + "kg × " + x.b.r + "回(推定1RM)" }));
  }
  items = items.filter(x => x.v > 0);
  if (!items.length) { list.append(h("p", { class: "empty" }, "この条件の記録はまだありません。")); return; }
  items.sort((a, b) => b.v - a.v || nameOf(a.r).localeCompare(nameOf(b.r), "ja"));
  const max = items[0].v;
  ranked(items).forEach(x => list.append(h("div", { class: "bar" + (x.r.uid === S.uid ? " me" : "") }, h("div", { class: "rk" + (x.rank <= 3 ? " top3" : "") }, x.rank),
    h("div", { class: "main" }, h("div", { class: "nm" }, nameCell(x.r), x.tag ? h("span", { class: "tag rank" }, x.tag) : null), h("div", { class: "track" }, h("div", { class: "fill", style: "width:" + Math.max(4, Math.round(x.v / max * 100)) + "%" }))),
    h("div", { class: "val" }, h("b", null, x.main), h("span", null, x.sub)))));
}

/* ---------- 自分タブ ---------- */
function renderMe(){
  const days = S.mine, me = { uid: S.uid, days: S.mine, att: S.myAtt };
  const dates = sortedDates(days), wk = weekDates(), mo = today().slice(0, 7);
  const st = clear($("mystats")), cnt = per => countStatus(me, per).p;
  [[cnt("week"), "今週の出席"], [cnt("month"), "今月の出席"], [cnt("all"), "累計の出席"]].forEach(([v, l]) => st.append(h("div", { class: "stat" }, h("b", null, v), h("span", null, l))));
  const pts = clear($("mypts")), all = points(me, "all"), nx = nextTitle(all.pt);
  pts.append(h("div", { class: "pbs" },
    h("div", { class: "pb" }, h("span", null, "通算ポイント"), h("b", null, all.pt + "pt"), h("span", null, "今月 " + points(me, "month").pt + "pt")),
    h("div", { class: "pb" }, h("span", null, "称号"), h("b", null, titleOf(all.pt)), h("span", null, nx ? "次まで " + (nx[0] - all.pt) + "pt" : "最高の称号")),
    h("div", { class: "pb" }, h("span", null, "連続達成"), h("b", null, streak(me) + "週"), h("span", null, "週" + WEEK_GOAL + "日以上"))));
  const pb = clear($("pbs"));
  BIG3.forEach(([id, label]) => { const b = bestOf(days, id);
    pb.append(h("div", { class: "pb" }, h("span", null, label), h("b", null, b ? r1(b.v) + "kg" : "—"), h("span", null, b ? num(b.w) + "kg × " + b.r + "回" : "未記録"))); });
  renderCal();
  const tr = clear($("trend")); const ids = [...new Set(dates.flatMap(d => days[d].map(e => e.e)))].filter(id => exOf(id));
  if (!ids.length) tr.append(h("p", { class: "empty" }, "記録をつけると、ここに推移のグラフが表示されます。"));
  else {
    if (!S.meEx || !ids.includes(S.meEx)) S.meEx = ids.includes("bench") ? "bench" : ids[0];
    const sel = h("select", { "aria-label": "種目", onchange: () => { S.meEx = sel.value; renderMe(); } }, ids.map(id => h("option", { value: id, selected: id === S.meEx }, exOf(id).name)));
    tr.append(sel);
    const x = exOf(S.meEx), pts2 = [];
    dates.forEach(d => { const l = days[d].filter(e => e.e === S.meEx); if (!l.length) return;
      const y = x.kind === "kg" ? Math.max(...l.map(est)) : x.kind === "sec" ? Math.max(...l.map(e => e.t)) : Math.max(...l.map(e => e.r));
      pts2.push({ date: d, y: r1(y) }); });
    const top = Math.max(...pts2.map(p => p.y)); pts2.forEach(p => { p.best = p.y === top; });
    tr.append(h("p", { class: "small muted", style: "margin:0 0 4px" }, x.kind === "kg" ? "1日の最大の推定1RM(kg)" : x.kind === "sec" ? "1日の最長時間(秒)" : "1日の最大回数(回)"), chart(pts2));
    const tb = h("table", { class: "hist" }, h("tr", null, h("th", null, "日付"), h("th", null, "内容")));
    pts2.slice(-8).reverse().forEach(p => { const l = days[p.date].filter(e => e.e === S.meEx); tb.append(h("tr", null, h("td", null, md(p.date)), h("td", null, l.map(entryText).join(" / ")))); });
    tr.append(tb);
  }
  const cu = clear($("mycustom"));
  if (!S.custom.length) cu.append(h("p", { class: "empty" }, "「記録」タブの「自分の種目」から追加できます。"));
  S.custom.forEach(c => {
    const key = "cx:" + c.id, armed = S.armed === key;
    cu.append(h("div", { class: "mx" }, h("div", { class: "nm" }, c.n, h("span", { class: "small muted" }, "  " + KIND_LABEL[c.k])),
      h("button", { class: "del" + (armed ? " arm" : ""), type: "button", disabled: !canEdit(), onclick: async () => {
        if (!armed) { S.armed = key; renderMe(); setTimeout(() => { if (S.armed === key) { S.armed = null; renderMe(); } }, 3000); return; }
        S.armed = null; const old = S.custom; S.custom = old.filter(x => x.id !== c.id);
        try { await enqueue(() => save({ custom: S.custom })); toast("リストから外しました(過去の記録は残ります)"); } catch (e) { S.custom = old; toast("削除できませんでした"); }
        refreshAll();
      } }, armed ? "もう一度で削除" : "削除")));
  });
  renderAccount();
  const se = $("settings");
  if (!se.firstChild || se.dataset.uid !== String(S.uid) || se.dataset.ready !== String(S.loaded)) { clear(se); se.dataset.uid = String(S.uid); se.dataset.ready = String(S.loaded);
    if (canEdit()) se.append(settingsForm(null)); else se.append(h("p", { class: "empty" }, "ログインして書き込み権限があると設定できます。")); }
}
function renderCal(){
  const box = clear($("mycal")), t = today(), [y, m] = S.calMonth.split("-").map(Number);
  const first = new Date(y, m - 1, 1), last = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const me = { days: S.mine, att: S.myAtt };
  const shift = n => { const d = new Date(y, m - 1 + n, 1); S.calMonth = d.getFullYear() + "-" + pad(d.getMonth() + 1); renderCal(); };
  const nextOk = S.calMonth < t.slice(0, 7);
  box.append(h("div", { class: "datebar", style: "margin:0 0 4px" },
    h("button", { class: "ib", type: "button", "aria-label": "前の月", onclick: () => shift(-1) }, "◀"), h("div", { class: "d" }, y + "年" + m + "月"),
    h("button", { class: "ib", type: "button", "aria-label": "次の月", disabled: !nextOk, onclick: () => shift(1) }, "▶")));
  const grid = h("div", { class: "cal" }); DOW.forEach(d => grid.append(h("div", { class: "h" }, d)));
  for (let i = 0; i < lead; i++) grid.append(h("div", { class: "c none" }));
  for (let d = 1; d <= last; d++) { const ds = y + "-" + pad(m) + "-" + pad(d), s = statusOf(me, ds);
    grid.append(h("div", { class: "c" + (s === "p" ? " on" : s === "r" ? " obs" : s === "a" ? " abs" : "") + (ds === t ? " today" : "") }, d)); }
  box.append(grid, h("div", { class: "legend" }, h("span", null, h("i", { style: "background:var(--accent)" }), "出席"), h("span", null, h("i", { style: "background:var(--warn)" }), "見学"), h("span", null, h("i", { style: "background:var(--danger-soft);border:1px solid var(--danger)" }), "欠席")));
}
function chart(pts){
  const NS = "http://www.w3.org/2000/svg", W = 360, H = 220, L = 42, R = 18, T = 20, B = 30;
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const svg = el("svg", { viewBox: "0 0 " + W + " " + H, class: "chart", role: "img", "aria-label": "推移のグラフ" });
  let lo = Math.min(...pts.map(p => p.y)), hi = Math.max(...pts.map(p => p.y));
  if (hi === lo) { lo = lo * 0.9; hi = hi * 1.1 || 1; }
  const pad2 = (hi - lo) * 0.15; lo = Math.max(0, lo - pad2); hi = hi + pad2;
  const sy = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const t0 = parseD(pts[0].date).getTime(), t1 = parseD(pts[pts.length - 1].date).getTime();
  const sx = p => pts.length === 1 || t1 === t0 ? (L + W - R) / 2 : L + (W - L - R) * (parseD(p.date).getTime() - t0) / (t1 - t0);
  for (let i = 0; i <= 3; i++) { const v = lo + (hi - lo) * i / 3, y = sy(v);
    svg.append(el("line", { class: "gl", x1: L, x2: W - R, y1: y, y2: y }), el("text", { class: "ax", x: L - 6, y: y + 4, "text-anchor": "end" }, String(Math.round(v)))); }
  svg.append(el("text", { class: "ax", x: L, y: H - 8, "text-anchor": "start" }, md(pts[0].date)));
  if (pts.length > 1) svg.append(el("text", { class: "ax", x: W - R, y: H - 8, "text-anchor": "end" }, md(pts[pts.length - 1].date)), el("polyline", { class: "ln", points: pts.map(p => sx(p) + "," + sy(p.y)).join(" ") }));
  pts.forEach(p => svg.append(el("circle", { class: "pt" + (p.best ? " best" : ""), cx: sx(p), cy: sy(p.y), r: p.best ? 5 : 4 })));
  const b = pts.find(p => p.best);
  svg.append(el("text", { class: "vl", x: Math.min(W - R - 14, Math.max(L + 14, sx(b))), y: sy(b.y) - 10, "text-anchor": "middle" }, String(b.y)));
  return svg;
}

/* ---------- tabs / boot ---------- */
function showTab(t){
  S.tab = t;
  ["log", "att", "rank", "me"].forEach(k => { $("tab-" + k).hidden = k !== t; });
  document.querySelectorAll(".nav button").forEach(b => { if (b.dataset.tab === t) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  if (t === "att") renderAtt(); if (t === "rank") renderRank(); if (t === "me") renderMe();
  window.scrollTo(0, 0);
}
document.querySelectorAll(".nav button").forEach(b => b.addEventListener("click", () => showTab(b.dataset.tab)));
try { const c = localStorage.getItem("rl_cat"); if (c && (c === "recent" || c === "mine" || CATS.some(x => x[0] === c))) S.cat = c; } catch (e) {}

function onSnap(snap){
  const members = {};
  snap.docs.forEach(d => { if (d.exists) members[d.id] = d.data() || {}; });
  S.members = members; S.loaded = true;
  const mine = members[S.uid]; S.docExists = !!mine;
  if (mine && S.pending === 0) {
    S.mine = JSON.parse(JSON.stringify(mine.days || {})); S.myAtt = Object.assign({}, mine.att || {});
    S.custom = Array.isArray(mine.custom) ? mine.custom.slice() : []; S.meta = { nick: mine.nick || "", position: mine.position || "" };
  }
  rebuildCx(); renderBanner();
  if (!S.sel) { renderCats(); renderExGrid(); renderForm(); }
  renderToday(); renderAttRow();
  if (S.tab === "att") renderAtt(); if (S.tab === "rank") renderRank(); if (S.tab === "me") renderMe();
  showApp();
}
/* ---------- account ---------- */
function renderAccount(){
  const b = clear($("account"));
  b.append(h("p", { class: "small muted", style: "margin:0 0 10px" }, "ログインID: " + (Backend.loginId() || "")),
    h("button", { class: "ghost", type: "button", style: "width:100%", onclick: () => Backend.logout() }, "ログアウト"));
}

/* ---------- auth screens ---------- */
function authErr(e){
  const c = (e && e.code) || "";
  if (c === "auth/email-already-in-use") return "このIDはすでに使われています。別のIDにするか、ログインしてください。";
  if (c === "auth/weak-password") return "パスワードは6文字以上にしてください。";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-login-credentials"].includes(c)) return "IDまたはパスワードが違います。";
  if (c === "auth/network-request-failed") return "通信できません。電波を確認してください。";
  if (c === "auth/operation-not-allowed") return "メール/パスワードのログイン方法が有効になっていません。管理者に連絡してください。";
  if (c === "auth/too-many-requests") return "試行が多すぎます。しばらく待ってからやり直してください。";
  if (c === "auth/invalid-email") return "IDに使えない文字があります。";
  if (c === "permission-denied") return "合言葉が違います。";
  return "うまくいきませんでした(" + (c || "不明") + ")。";
}
function inp(id, label, attrs, hint){
  return h("div", { class: "field" }, h("label", { for: id }, label), h("input", Object.assign({ type: "text", id }, attrs)), hint ? h("p", { class: "note" }, hint) : null);
}
function posSeg(getPos, setPos){
  const seg = h("div", { class: "seg" });
  const draw = () => { clear(seg); ["FW", "BK", "その他"].forEach(p => seg.append(h("button", { type: "button", "aria-pressed": String(getPos() === p), onclick: () => { setPos(p); draw(); } }, p))); };
  draw(); return seg;
}
const ID_RE = /^[a-z0-9_-]{3,20}$/;
function renderAuth(){
  const box = clear($("authbox"));
  if (Backend.status === "noconfig") { box.append(h("div", { class: "card" }, h("h2", null, "設定がまだ終わっていません"), h("p", { class: "small", style: "margin:0" }, "firebase-config.js に、Firebase の設定を貼り付けてください(手順書を参照)。"))); return; }
  if (Backend.status === "nosdk") { box.append(h("div", { class: "card" }, h("h2", null, "読み込めませんでした"), h("p", { class: "small", style: "margin:0" }, "通信を確認して、もう一度開き直してください。"))); return; }
  if (S.authState === "loading") { box.append(h("p", { class: "empty" }, "読み込み中…")); return; }
  const mode = S.authState === "in" ? "complete" : S.authMode;
  const club = (window.CLUB_NAME || "ラグビー部");
  const err = h("p", { class: "err", role: "alert" });
  const card = h("div", { class: "card" });
  let pos = "FW";
  if (mode === "login") {
    const id = inp("a-id", "ログインID", { autocomplete: "username", autocapitalize: "none", autocorrect: "off", spellcheck: "false", maxlength: "20" });
    const pw = h("div", { class: "field" }, h("label", { for: "a-pw" }, "パスワード"), h("input", { type: "password", id: "a-pw", autocomplete: "current-password" }));
    const go = async () => {
      const i = id.querySelector("input").value.trim().toLowerCase(), p = pw.querySelector("input").value;
      if (!i || !p) { err.textContent = "IDとパスワードを入力してください。"; return; }
      err.textContent = ""; S.busy = true;
      try { await Backend.login(i, p); } catch (e) { err.textContent = authErr(e); } finally { S.busy = false; }
    };
    pw.querySelector("input").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    card.append(h("h2", null, "ログイン"), h("p", { class: "auth-sub" }, club + " 筋トレ記録"), id, pw,
      h("button", { class: "primary", type: "button", onclick: go }, "ログイン"), err,
      h("div", { style: "text-align:center;margin-top:8px" }, h("button", { class: "linkbtn", type: "button", onclick: () => { S.authMode = "register"; renderAuth(); } }, "はじめての方は新規登録")));
  } else {
    const isComplete = mode === "complete";
    const id = isComplete ? null : inp("a-id", "ログインID(半角英数字 3〜20文字)", { autocomplete: "username", autocapitalize: "none", autocorrect: "off", spellcheck: "false", maxlength: "20" }, "例: tanaka10。あとで変えられません。");
    const pw = isComplete ? null : h("div", { class: "field" }, h("label", { for: "a-pw" }, "パスワード(6文字以上)"), h("input", { type: "password", id: "a-pw", autocomplete: "new-password" }), h("p", { class: "note" }, "忘れないようにしてください。他のサービスと同じものは避けてください。"));
    const nick = inp("a-nick", "表示名(12文字まで)", { maxlength: "12", placeholder: "例: 田中" });
    const seg = h("div", { class: "field" }, h("label", null, "ポジション"), posSeg(() => pos, p => { pos = p; }));
    const code = inp("a-code", "部の合言葉", { autocapitalize: "none", autocorrect: "off", spellcheck: "false" }, "コーチから聞いてください。");
    const go = async () => {
      const i = id ? id.querySelector("input").value.trim().toLowerCase() : "";
      const p = pw ? pw.querySelector("input").value : "";
      const n = nick.querySelector("input").value.trim(), c = code.querySelector("input").value.trim();
      if (!isComplete && !ID_RE.test(i)) { err.textContent = "IDは半角の英数字と _ - で、3〜20文字にしてください。"; return; }
      if (!isComplete && p.length < 6) { err.textContent = "パスワードは6文字以上にしてください。"; return; }
      if (!n) { err.textContent = "表示名を入力してください。"; return; }
      if (!c) { err.textContent = "合言葉を入力してください。"; return; }
      err.textContent = ""; S.busy = true;
      const doc = { nick: n, position: pos, days: {}, att: {}, custom: [], code: c };
      try {
        if (isComplete) await Backend.create(S.uid, doc); else await Backend.register({ id: i, password: p, doc });
        S.myName = n; S.noMember = false; startSub();
      } catch (e) { err.textContent = authErr(e); } finally { S.busy = false; }
    };
    card.append(h("h2", null, isComplete ? "登録を完了する" : "新規登録"), h("p", { class: "auth-sub" }, isComplete ? "あと少しです。表示名・ポジション・合言葉を入力してください。" : club + " 筋トレ記録"),
      id, pw, nick, seg, code, h("button", { class: "primary", type: "button", onclick: go }, isComplete ? "登録を完了" : "登録する"), err,
      h("div", { style: "text-align:center;margin-top:8px" }, isComplete
        ? h("button", { class: "linkbtn", type: "button", onclick: () => Backend.logout() }, "ログアウト")
        : h("button", { class: "linkbtn", type: "button", onclick: () => { S.authMode = "login"; renderAuth(); } }, "ログインはこちら")));
  }
  box.append(card);
}
function showApp(){
  const authed = S.authState === "in" && !S.noMember && S.docExists;
  $("main").hidden = !authed; $("nav").hidden = !authed; $("authwrap").hidden = authed;
  if (authed) { if (!S.shown) { S.shown = true; refreshAll(); } } else { S.shown = false; renderAuth(); }
}

/* ---------- subscription / boot ---------- */
let unsub = null;
function stopSub(){ if (unsub) { try { unsub(); } catch (e) {} unsub = null; } }
function startSub(){
  stopSub(); S.timedOut = false; S.loaded = false;
  const timer = setTimeout(() => { if (!S.loaded) { S.timedOut = true; renderBanner(); } }, 10000);
  unsub = Backend.subscribe(snap => { clearTimeout(timer); S.noMember = false; onSnap(snap); },
    err => {
      clearTimeout(timer);
      if (err && err.code === "permission-denied") { if (!S.busy) { S.noMember = true; S.docExists = false; showApp(); } }
      else { S.timedOut = true; renderBanner(); }
    });
}
function resetState(){
  stopSub();
  Object.assign(S, { members: {}, mine: {}, myAtt: {}, custom: [], meta: { nick: "", position: "" }, cx: {}, docExists: false, loaded: false, noMember: false, sel: null, draft: null, myName: "" });
}
(function boot(){
  window.addEventListener("online", () => { S.online = true; renderBanner(); });
  window.addEventListener("offline", () => { S.online = false; renderBanner(); });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("./sw.js").catch(() => {});
  renderBanner(); renderLog(); renderAtt(); renderRank(); renderMe();
  if (Backend.status !== "ok") { S.authState = "out"; showApp(); return; }
  Backend.onWriteError = () => toast("保存できませんでした。通信やログインを確認してください");
  showApp();
  Backend.onAuth(u => {
    if (u) { S.uid = u.uid; S.authState = "in"; startSub(); }
    else { S.uid = null; S.authState = "out"; S.authMode = S.authMode || "login"; resetState(); refreshAll(); }
    showApp();
  });
})();

