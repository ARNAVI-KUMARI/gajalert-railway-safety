// ===== FRONT END behaviour: ask the backend every second, then update the screen =====
const $ = id => document.getElementById(id);   // short helper: find an element by its id
let audioCtx = null, lastBeep = 0;             // sound engine + time of last beep

// Browsers block sound until the user taps something once, so we have a START button.
$("start").onclick = () => {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  $("start").hidden = true;
};

function beep(freq) {                          // play one short beep
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();       // a tone generator
  o.frequency.value = freq;                    // pitch in Hz
  o.connect(audioCtx.destination);             // send it to the speaker
  o.start(); o.stop(audioCtx.currentTime + 0.4);
  if (navigator.vibrate) navigator.vibrate(300); // buzz the phone (where supported)
}

$("ack").onclick = () => fetch("/api/ack", { method: "POST" }); // tell backend: seen

const TEXT = { critical: "BRAKE NOW", warning: "WARNING", watch: "ELEPHANT AHEAD" };
const GAP  = { critical: 1000, warning: 2500 };  // how often to repeat the beep (ms)

async function tick() {
  let d = null;
  try { d = await (await fetch("/api/status")).json(); } catch (e) {} // null if server unreachable
  const p = $("panel"), now = Date.now();

  if (!d || !d.link_ok) {                      // NO DATA is not the same as SAFE, so say it loudly
    p.className = "nolink"; $("title").textContent = "NO DATA";
    $("dist").textContent = "!"; $("sub").textContent = "Alert link lost. Drive with normal caution.";
    $("link").className = "pill down"; $("ack").hidden = true; $("list").innerHTML = "";
    if (now - lastBeep > 5000) { beep(300); lastBeep = now; }
    return;
  }
  $("link").className = "pill";
  $("train").textContent = Math.round(d.train.speed) + " km/h";

  const a = d.alerts;                          // list sorted nearest first
  if (a.length === 0) {                        // nothing to worry about
    p.className = "clear"; $("title").textContent = "ALL CLEAR";
    $("dist").textContent = "\u2014"; $("sub").textContent = ""; $("ack").hidden = true;
    $("list").innerHTML = ""; return;
  }
  const top = a[0];                            // the most urgent elephant
  p.className = top.level;
  $("title").textContent = TEXT[top.level];
  $("dist").textContent = Math.max(0, Math.round(top.distance_m)) + " m";
  $("sub").textContent = "Needs " + Math.round(top.stop_m) + " m to stop \u00b7 Pole " + top.pole +
    " \u00b7 " + Math.round(top.confidence * 100) + "% sure \u00b7 " + Math.round(top.age_s) + " s ago";
  $("ack").hidden = false;

  $("list").innerHTML = "";                    // other elephants, smaller list
  a.slice(1).forEach(x => {
    const li = document.createElement("li");
    li.textContent = "Pole " + x.pole + ": " + Math.round(x.distance_m) + " m (" + x.level + ")";
    $("list").appendChild(li);
  });

  // Repeat the alarm until the driver acknowledges (slide 15)
  if (GAP[top.level] && now - lastBeep > GAP[top.level]) {
    beep(top.level === "critical" ? 1200 : 800); lastBeep = now;
  }
}
setInterval(tick, 1000);                       // run tick() every 1000 ms
tick();