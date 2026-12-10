// ===== BACKEND in Node.js + Express (replaces app.py) =====
// Same job as before: receive alerts from poles, work out how dangerous they are,
// and serve the driver screen. The front end files do NOT change.
const express = require("express");   // Express = web framework (like Flask, but for JavaScript)
const path = require("path");         // helps build file paths that work on every computer

const app = express();                // create the web app
app.use(express.json());              // lets us read JSON sent by poles / the screen
app.use("/static", express.static(path.join(__dirname, "static"))); // serve style.css and app.js

// Latest train info (kept in memory). In the real train this comes from GPS.
const TRAIN = { km: 0, speed: 0, seen: 0 };
const REACTION_S = 3.0;               // driver reaction time (tr) in seconds <- ASSUMPTION, tune it
const BRAKE = 0.7;                    // braking deceleration (a) in m/s^2    <- ASSUMPTION, tune it

// Alerts live in this list. NOTE: it is wiped when the server restarts.
// A hosting plan usually comes with a real database; we would swap this list for it.
let alerts = [];
let nextId = 1;

const nowSec = () => Date.now() / 1000;   // current time in seconds

function stopDist(speedKmph) {
  // Slide 8 formula: S(v) = v*tr + v^2 / (2a)   (v must be in m/s)
  const v = speedKmph / 3.6;
  return v * REACTION_S + (v * v) / (2 * BRAKE);
}

function level(dist, stop) {
  // The closer the elephant is compared with the stopping distance, the higher the level.
  if (dist <= stop * 1.25) return "critical";  // BRAKE NOW
  if (dist <= stop * 2.5) return "warning";    // get ready to brake
  return "watch";                              // far away, be aware
}

app.get("/", (req, res) => {                   // the driver opens this address
  res.sendFile(path.join(__dirname, "templates", "driver.html"));
});

app.post("/api/alert", (req, res) => {         // the station receiver calls this when a pole sends an alert
  const pole = Number(req.body.pole);
  const km = Number(req.body.km);
  const confidence = Number(req.body.confidence);
  if ([pole, km, confidence].some(Number.isNaN)) {      // reject bad data
    return res.status(400).json({ ok: false, error: "pole, km, confidence must be numbers" });
  }
  const open = alerts.find(a => a.pole === pole && !a.acked);
  if (open) {                                  // same pole already has an open alert -> just refresh it
    open.ts = nowSec();
    open.confidence = confidence;
  } else {                                     // otherwise save a new one
    alerts.push({ id: nextId++, pole, km, confidence, ts: nowSec(), acked: false });
    if (alerts.length > 500) alerts.shift();   // keep memory small
  }
  res.json({ ok: true });
});

app.post("/api/train", (req, res) => {         // train position + speed arrive here (every second)
  TRAIN.km = Number(req.body.km);
  TRAIN.speed = Number(req.body.speed);
  TRAIN.seen = nowSec();
  res.json({ ok: true });
});

app.post("/api/ack", (req, res) => {           // driver pressed ACKNOWLEDGE -> stop repeating the alarm
  alerts.forEach(a => { a.acked = true; });
  res.json({ ok: true });
});

app.get("/api/status", (req, res) => {         // the screen asks this every second
  const now = nowSec();
  const stop = stopDist(TRAIN.speed);
  const out = [];
  for (const a of alerts) {
    if (a.acked) continue;                     // only open alerts
    const dist = (a.km - TRAIN.km) * 1000;     // metres from train to that pole
    if (dist < -100) continue;                 // train already passed it, ignore
    out.push({ pole: a.pole, confidence: a.confidence, distance_m: dist,
               stop_m: stop, level: level(dist, stop), age_s: now - a.ts });
  }
  out.sort((x, y) => x.distance_m - y.distance_m);      // nearest elephant first
  res.json({ link_ok: now - TRAIN.seen < 10,            // false if no data for 10 s
            train: TRAIN, alerts: out });
});

// Hosting services decide the port and give it to us in process.env.PORT.
// On your laptop that is not set, so we use 3000.
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => console.log("Driver app running on port " + PORT));