// THE WORD BAKERY — game logic: state, rendering, serving, power-ups,
// timer, day/victory/game-over flow. Reads ORDERS / WORDS / SECRETS from
// data.js. No network, no build step; runs straight from game/index.html.

var ALL = {};
Object.keys(WORDS).forEach(function(k){ WORDS[k].forEach(function(w){ ALL[w] = true; }); });

var POWERUPS = [
  { id: "fresh",  name: "Fresh Tray",   cost: 20, desc: "New pantry rack, same order" },
  { id: "oven",   name: "Extra Oven",   cost: 15, desc: "+30 seconds on the timer" },
  { id: "double", name: "Double Oven",  cost: 25, desc: "Next served word scores x2" },
  { id: "hint",   name: "Hint Crumb",   cost: 10, desc: "The baker whispers a valid word" },
  { id: "wild",   name: "Wild Yeast",   cost: 30, desc: "Add a magic tile: any letter you pick" },
  { id: "spoon",  name: "Golden Spoon", cost: 40, desc: "Serve this order instantly" }
];

var S = null; // game state
function newState() {
  return { idx: 0, score: 0, coins: 0, streak: 0, bestStreak: 0, lives: 3,
    served: [], secrets: [], doubleNext: false, wildLetter: null,
    rack: [], current: [], timeLeft: 0, timer: null, over: false };
}
function order() { return ORDERS[S.idx]; }
function $ (id) { return document.getElementById(id); }
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

function saveBest() {
  try {
    var b = parseInt(localStorage.getItem("wb_best") || "0", 10);
    if (S.score > b) localStorage.setItem("wb_best", String(S.score));
    return Math.max(b, S.score);
  } catch (e) { return S.score; }
}
function readBest() { try { return parseInt(localStorage.getItem("wb_best") || "0", 10); } catch (e) { return 0; } }

function renderHud() {
  $("hScore").textContent = S.score;
  $("hCoins").textContent = S.coins;
  $("hDay").textContent = order() ? order().day : 3;
  var inDay = S.idx % 12;
  if (S.idx >= ORDERS.length) { $("hOrder").textContent = "36/36"; $("hOrderDen").textContent = ""; }
  else { $("hOrder").textContent = (inDay + 1); $("hOrderDen").textContent = "/12"; }
  $("hStreak").textContent = S.streak;
  var w = "";
  for (var i = 0; i < 3; i++) w += (i < S.lives) ? "\u{1F9C8}" : "\u2715";
  $("hLives").textContent = w;
}
function renderOrder() {
  var o = order();
  if (!o) return;
  $("order").classList.toggle("finale", o.kind === "finale");
  $("oWho").textContent = "\u{1F468}\u200D\u{1F373} " + o.customer + " walks in…";
  var quirk = o.quirk ? o.quirk.charAt(0).toUpperCase() + o.quirk.slice(1) + " · " : "";
  $("oMood").textContent = quirk + o.mood + " — day " + o.day + ", order " + (S.idx % 12 + 1) + " of 12";
  $("oWant").innerHTML = "“I would like <b>" + o.text + "</b>, please!”";
  if (o.kind === "finale") {
    $("oReward").textContent = "\u2605 FOOD CRITIC FINALE — every point x3! \u2605  Reward: " + (o.target.length * 10 + o.bonus) + " pts base + streak bonus, all tripled  •  " + o.seconds + "s on the oven timer";
  } else {
    $("oReward").textContent = "Reward: " + (o.target.length * 10 + o.bonus) + " pts base + streak bonus  •  " + o.seconds + "s on the oven timer";
  }
  $("oHint").textContent = "";
}
function renderCurrent() {
  var c = $("current"); c.innerHTML = "";
  for (var i = 0; i < 8; i++) {
    var s = el("div", "slot" + (S.current[i] ? " filled" : ""), S.current[i] ? S.current[i].ch.toUpperCase() : "");
    c.appendChild(s);
  }
}
function renderRack() {
  var r = $("rack"); r.innerHTML = "";
  S.rack.forEach(function(t, i) {
    var d = el("div", "tile" + (t.used ? " used" : "") + (t.wild ? " wild" : ""), t.wild ? "\u2605" : t.ch.toUpperCase());
    d.onclick = function() { useTile(i); };
    r.appendChild(d);
  });
}
function renderShop() {
  var sh = $("shop"); sh.innerHTML = "";
  POWERUPS.forEach(function(p) {
    var row = el("div", "shopitem");
    var left = el("div");
    left.appendChild(el("div", "name", p.name + " — " + p.cost + " coins"));
    left.appendChild(el("div", "desc", p.desc));
    var b = el("button", "", "Buy");
    b.disabled = S.coins < p.cost || S.over;
    b.onclick = function() { buyPower(p.id); };
    row.appendChild(left); row.appendChild(b);
    sh.appendChild(row);
  });
}
function renderBook() {
  var b = $("booklist"); b.innerHTML = "";
  $("bookCount").textContent = "(" + (S.served.length + S.secrets.length) + "/48)";
  if (!S.served.length && !S.secrets.length) {
    b.appendChild(el("span", "empty", "Nothing baked yet — serve your first order!"));
    return;
  }
  S.served.forEach(function(w) { b.appendChild(el("span", "served", w.toUpperCase() + "  ")); });
  S.secrets.forEach(function(s) { b.appendChild(el("span", "secret", "\u2726 " + s + "  ")); });
}
function feedback(msg, good) {
  var f = $("feedback"); f.textContent = msg; f.className = good ? "good" : "bad";
}
function renderAll() { renderHud(); renderOrder(); renderCurrent(); renderRack(); renderShop(); renderBook(); }

function startTimer() {
  clearInterval(S.timer);
  S.timeLeft = order().seconds;
  tickTimer();
  S.timer = setInterval(function() {
    S.timeLeft -= 1;
    if (S.timeLeft <= 0) { timeOut(); return; }
    tickTimer();
  }, 1000);
}
function tickTimer() {
  var f = $("timerfill");
  var o = order();
  if (!o) { f.style.width = "100%"; return; }
  var pct = Math.max(0, Math.round(100 * S.timeLeft / o.seconds));
  f.style.width = pct + "%";
  f.className = S.timeLeft <= 10 ? "low" : "";
  f.id = "timerfill";
}
function stopTimer() { clearInterval(S.timer); }

function useTile(i) {
  var t = S.rack[i];
  if (t.used || S.current.length >= 8) return;
  if (t.wild && !S.wildLetter) { showLetterPick(i); return; }
  t.used = true;
  S.current.push({ rackIdx: i, ch: t.wild ? S.wildLetter : t.ch });
  renderCurrent(); renderRack();
}
function showLetterPick(rackIdx) {
  var lp = $("letterpick"); lp.style.display = "flex"; lp.innerHTML = "";
  lp.appendChild(el("span", "", "Wild Yeast — pick a letter: "));
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(function(L) {
    var b = el("button", "", L);
    b.onclick = function() {
      S.wildLetter = L.toLowerCase();
      S.rack[rackIdx].used = true;
      S.current.push({ rackIdx: rackIdx, ch: S.wildLetter });
      lp.style.display = "none"; lp.innerHTML = "";
      renderCurrent(); renderRack();
    };
    lp.appendChild(b);
  });
}
function currentWord() { return S.current.map(function(c) { return c.ch; }).join(""); }
function clearWord() {
  S.current.forEach(function(c) { S.rack[c.rackIdx].used = false; });
  S.current = [];
  renderCurrent(); renderRack();
}

function testConstraint(o, w) {
  if (o.kind === "length") return w.length === parseInt(o.text.replace(/[^0-9]/g, ""), 10);
  if (o.kind === "starts") return w[0] === o.text.slice(-1).toLowerCase();
  if (o.kind === "ends") return w.endsWith("e");
  if (o.kind === "contains") return w.indexOf(o.text.slice(-1).toLowerCase()) !== -1;
  if (o.kind === "double") return /(.)\\1/.test(w);
  if (o.kind === "vowels") return (w.match(/[aeiou]/g) || []).length >= 2;
  if (o.kind === "norepeat") return new Set(w).size === w.length;
  if (o.kind === "rare") return /[qzxjk]/.test(w);
  if (o.kind === "finale") return w.length === 8 && /[qzxjk]/.test(w) && /(.)\\1/.test(w);
  return true;
}
function constraintHint(o) {
  if (o.kind === "starts") return "It must start with " + o.text.slice(-1) + ".";
  if (o.kind === "ends") return "It must end in E.";
  if (o.kind === "contains") return "It must contain the letter " + o.text.slice(-1) + ".";
  if (o.kind === "double") return "It needs a double letter, like OO or LL.";
  if (o.kind === "vowels") return "It needs at least 2 vowels.";
  if (o.kind === "norepeat") return "No letter may appear twice.";
  if (o.kind === "rare") return "It needs a rare letter: Q, Z, X, J or K.";
  if (o.kind === "finale") return "It needs 8 letters, a rare letter AND a double letter — the Critic accepts nothing less.";
  return "Check the length!";
}

function serve() {
  var w = currentWord();
  var o = order();
  if (w.length < 3) { feedback("Too short — bake at least 3 letters!", false); return; }
  if (!ALL[w]) { feedback("“" + w.toUpperCase() + "” is not a real word — the bakery checks!", false); S.streak = 0; renderHud(); return; }
  if (!testConstraint(o, w)) { feedback("Tasty word, but wrong order! " + constraintHint(o), false); S.streak = 0; renderHud(); return; }
  // Served!
  stopTimer();
  var pts = w.length * 10 + o.bonus + S.streak * 5;
  if (o.kind === "finale") pts *= 3; // Food Critic finale: triple points
  if (S.doubleNext) { pts *= 2; S.doubleNext = false; }
  S.score += pts;
  var coins = Math.floor(pts / 10);
  S.coins += coins;
  S.streak += 1;
  S.bestStreak = Math.max(S.bestStreak, S.streak);
  S.served.push(w);
  if (/[qzxjk]/.test(w) && S.secrets.length < SECRETS.length) {
    S.secrets.push(SECRETS[S.secrets.length]);
    feedback("Served “" + w.toUpperCase() + "”! +" + pts + " pts, +" + coins + " coins — secret recipe unlocked: " + S.secrets[S.secrets.length - 1] + "!", true);
  } else {
    feedback("Served “" + w.toUpperCase() + "”! +" + pts + " pts, +" + coins + " coins. Streak x" + S.streak + "!" + (o.kind === "finale" ? " FOOD CRITIC FINALE 3× — the Critic is impressed!" : ""), true);
  }
  S.wildLetter = null;
  renderAll(); // refresh HUD + recipe book immediately, not only at next order
  setTimeout(nextOrder, 1100);
}

function nextOrder() {
  S.idx += 1;
  if (S.idx >= ORDERS.length) { winGame(); return; }
  if (S.idx % 12 === 0) { dayComplete(); return; }
  setupOrder();
}
function setupOrder() {
  var o = order();
  S.rack = o.rack.map(function(ch) { return { ch: ch, used: false, wild: false }; });
  S.current = [];
  S.wildLetter = false;
  renderAll();
  startTimer();
}
// The order card behind a modal must never show a stale order: before any
// overlay opens, the card is re-rendered as a summary of what just ended,
// the rack is cleared and the timer bar reset to full.
function renderSummaryCard(who, mood, want, reward) {
  $("order").classList.remove("finale");
  $("oWho").textContent = who;
  $("oMood").textContent = mood;
  $("oWant").innerHTML = want;
  $("oReward").textContent = reward;
  $("oHint").textContent = "";
}
function renderBehindModal() {
  renderHud(); renderShop(); renderBook();
  S.current = []; S.rack = [];
  renderCurrent(); renderRack();
  var f = $("timerfill"); f.style.width = "100%"; f.className = "";
}
function dayComplete() {
  stopTimer();
  var day = ORDERS[S.idx - 1].day;
  saveBest();
  $("dayTitle").textContent = "Day " + day + " complete!";
  $("dayText").textContent = "The ovens cool, the customers go home happy. Day " + (day + 1) + " brings pickier customers and bigger rewards — spend your coins first!";
  $("dayStats").innerHTML = "";
  [["Score", S.score], ["Coins", S.coins], ["Served", S.served.length + "/36"], ["Best streak", S.bestStreak]].forEach(function(p) {
    var s = el("span", "pill", p[0] + " " + p[1]); $("dayStats").appendChild(s);
  });
  renderSummaryCard("Day " + day + " done — the ovens cool…", S.served.length + " of 36 orders served • best streak " + S.bestStreak, "“Day " + (day + 1) + " brings pickier customers — and bigger rewards.”", "Spend your coins before the next day begins!");
  renderBehindModal();
  $("ovDay").classList.remove("hidden");
}
function winGame() {
  stopTimer(); S.over = true;
  var best = saveBest();
  $("winStats").innerHTML = "";
  [["Final score", S.score], ["Best score", best], ["Coins left", S.coins], ["Best streak", S.bestStreak], ["Recipe book", (S.served.length + S.secrets.length) + "/48"]].forEach(function(p) {
    $("winStats").appendChild(el("span", "pill", p[0] + " " + p[1]));
  });
  $("winBook").textContent = "Words you baked: " + S.served.map(function(w) { return w.toUpperCase(); }).join(", ") + ".";
  renderSummaryCard("All 36 orders served — the bakery is yours!", "Master Baker • best streak " + S.bestStreak, "“The recipe book holds your 36 words.”", "Final score " + S.score + " • " + (S.served.length + S.secrets.length) + "/48 recipes");
  renderBehindModal();
  $("ovWin").classList.remove("hidden");
}
function loseGame(reason) {
  stopTimer(); S.over = true;
  saveBest();
  $("loseText").textContent = reason + " You served " + S.served.length + " of 36 orders before the bakery closed.";
  $("loseStats").innerHTML = "";
  [["Score", S.score], ["Served", S.served.length + "/36"], ["Best streak", S.bestStreak]].forEach(function(p) {
    $("loseStats").appendChild(el("span", "pill", p[0] + " " + p[1]));
  });
  renderSummaryCard("The last whisk is gone — the bakery closed.", S.served.length + " of 36 orders served • best streak " + S.bestStreak, "“The ovens go cold. Tomorrow is another day.”", "Score " + S.score + " — try again tomorrow!");
  renderBehindModal();
  $("ovLose").classList.remove("hidden");
}
function timeOut() {
  stopTimer();
  S.lives -= 1; S.streak = 0;
  if (S.lives <= 0) { renderAll(); loseGame("The oven timer ran out three times — the last whisk is gone."); return; }
  feedback("Time! The order went cold — one whisk lost (" + S.lives + " left).", false);
  renderAll();
  setTimeout(nextOrder, 1200);
}

function buyPower(id) {
  var p = null;
  POWERUPS.forEach(function(x) { if (x.id === id) p = x; });
  if (!p || S.coins < p.cost || S.over) return;
  S.coins -= p.cost;
  if (id === "fresh") {
    var o = order();
    var fillers = "etaoinshrdlucmfwypvbgkqjxz".split("");
    var letters = o.target.split("");
    while (letters.length < 7) letters.push(fillers[Math.floor(Math.random() * fillers.length)]);
    for (var i = letters.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = letters[i]; letters[i] = letters[j]; letters[j] = t; }
    S.rack = letters.map(function(ch) { return { ch: ch, used: false, wild: false }; });
    S.current = [];
    feedback("Fresh tray! New pantry letters, same order.", true);
  } else if (id === "oven") {
    S.timeLeft += 30;
    tickTimer();
    feedback("Extra oven time! +30 seconds.", true);
  } else if (id === "double") {
    S.doubleNext = true;
    feedback("Double Oven lit! Your next served word scores x2.", true);
  } else if (id === "hint") {
    $("oHint").textContent = "Baker's whisper: try “" + order().target.toUpperCase() + "”.";
    feedback("Hint served — the baker whispered a valid word.", true);
  } else if (id === "wild") {
    S.rack.push({ ch: "*", used: false, wild: true });
    feedback("Wild Yeast added! Click the ★ tile and pick any letter.", true);
  } else if (id === "spoon") {
    feedback("Golden Spoon! The order serves itself.", true);
    S.current = [];
    var w = order().target;
    S.current = w.split("").map(function(ch, i) { return { rackIdx: -1, ch: ch }; });
    serve();
    return;
  }
  renderAll();
}

function startGame() {
  S = newState();
  $("ovStart").classList.add("hidden");
  $("ovWin").classList.add("hidden");
  $("ovLose").classList.add("hidden");
  $("ovDay").classList.add("hidden");
  setupOrder();
}

$("btnStart").onclick = startGame;
$("btnAgain").onclick = startGame;
$("btnRetry").onclick = startGame;
$("btnNextDay").onclick = function() { $("ovDay").classList.add("hidden"); setupOrder(); };
$("btnServe").onclick = serve;
$("btnClear").onclick = clearWord;
$("btnShuffle").onclick = function() {
  var free = S.rack.filter(function(t) { return !t.used; });
  for (var i = free.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = free[i]; free[i] = free[j]; free[j] = t; }
  var k = 0;
  S.rack.forEach(function(t) { if (!t.used) { t.ch = free[k].ch; t.wild = free[k].wild; k++; } });
  renderRack();
};
document.addEventListener("keydown", function(e) {
  if ($("ovStart").classList.contains("hidden") === false) { if (e.key === "Enter") startGame(); return; }
  if (S.over) return;
  if (e.key === "Enter") { serve(); return; }
  if (e.key === "Backspace") {
    var c = S.current.pop();
    if (c && c.rackIdx >= 0) S.rack[c.rackIdx].used = false;
    renderCurrent(); renderRack();
    return;
  }
  var L = e.key.toLowerCase();
  if (/^[a-z]$/.test(L)) {
    for (var i = 0; i < S.rack.length; i++) {
      if (!S.rack[i].used && S.rack[i].ch === L) { useTile(i); break; }
    }
  }
});

// First paint: show order #1 behind the start overlay so the first
// screenshot already shows the HUD, the order card and the rack.
S = newState();
var b0 = readBest();
$("bestLine").textContent = b0 > 0 ? "Your best score so far: " + b0 + " points. Beat it!" : "No best score yet — be the first master baker!";
setupOrderForPreview();
function setupOrderForPreview() {
  var o = order();
  S.rack = o.rack.map(function(ch) { return { ch: ch, used: false, wild: false }; });
  S.current = [];
  renderAll();
  stopTimer();
  S.timeLeft = o.seconds;
  tickTimer();
}

// Tiny debug hook used only to capture the victory / game-over screenshots.
// Every demo value is computed from the real orders with exactly the same
// maths as serve() (length x10 + day bonus + streak x5, finale x3), so the
// numbers on screen are always arithmetically coherent: a perfect Day 1 is
// 990 pts / 96 coins / streak 12, a perfect full run is 6450 pts.
function perfectRun(n) {
  var score = 0, coins = 0, secrets = [];
  for (var i = 0; i < n; i++) {
    var o = ORDERS[i];
    var pts = o.target.length * 10 + o.bonus + i * 5;
    if (o.kind === "finale") pts *= 3;
    score += pts;
    coins += Math.floor(pts / 10);
    if (/[qzxjk]/.test(o.target) && secrets.length < SECRETS.length) secrets.push(SECRETS[secrets.length]);
  }
  return { score: score, coins: coins, streak: n, secrets: secrets,
    served: ORDERS.slice(0, n).map(function(o) { return o.target; }) };
}
function applyPerfect(n) {
  var r = perfectRun(n);
  S.served = r.served; S.secrets = r.secrets;
  S.score = r.score; S.coins = r.coins;
  S.streak = r.streak; S.bestStreak = r.streak;
}
window.__wb = {
  state: function() { return S; },
  orders: function() { return ORDERS; },
  win: function() { S.idx = ORDERS.length - 1; applyPerfect(ORDERS.length); nextOrder(); },
  lose: function() { loseGame("The oven timer ran out three times — the last whisk is gone."); },
  day: function() { S.idx = 11; applyPerfect(11); nextOrder(); },
  jump: function(n) { S.idx = n - 2; applyPerfect(n - 1); nextOrder(); }
};
