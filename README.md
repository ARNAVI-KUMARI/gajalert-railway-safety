# Driver Alert App

A cab-side alert app that warns a train driver when an elephant is detected ahead on the track, early enough to stop.

It is the driver-facing part of the **Elephant Detection and Railway Collision Avoidance System** (MDP, VIT Chennai), where solar-powered poles beside the track detect elephants and radio the alert to the station and the train.

## Table of Contents

- [Features](#features)
- [How It Works](#how-it-works)
- [Alert Levels](#alert-levels)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API](#api)
- [Configuration](#configuration)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [License](#license)

## Features

- **Readable at a glance:** high-contrast dark screen with very large text, usable in bright sun and in a dark cab.
- **Clear alert levels:** each level has its own colour and its own wording, so it works for colour-blind drivers.
- **Stopping-distance aware:** urgency depends on how the elephant's distance compares with the train's stopping distance at its current speed.
- **Repeating alarm:** sound and vibration repeat until the driver taps **Acknowledge**.
- **Link-loss warning:** if no data arrives for 10 seconds, the screen shows `NO DATA`, because silence is not the same as safe.
- **Multiple elephants:** the nearest one is shown large; others are listed below.
- **Works on a phone or a cab screen:** any browser on the same network.

## How It Works

```
 Station receiver ──POST /api/alert──►  Node backend    ◄──GET /api/status (every 1 s)──  Driver screen
 Train GPS/speed  ──POST /api/train──►  (Express)        ◄──POST /api/ack──────────────  (browser)
```

1. A pole alert (pole number, position, confidence) arrives at `/api/alert` and is saved.
2. The train's position and speed arrive at `/api/train`.
3. On every status request, the backend computes the distance to each elephant and the stopping distance:

   ```
   S(v) = v·t_r + v² / (2a)
   ```

   `v` is speed in m/s, `t_r` is driver reaction time and `a` is braking deceleration.
4. The screen refreshes every second and plays the alarm until the driver acknowledges.

## Alert Levels

| Level | Screen text | Condition |
|---|---|---|
| Watch | `ELEPHANT AHEAD` | Distance is more than 2.5 × stopping distance |
| Warning | `WARNING` | Distance is within 2.5 × stopping distance |
| Critical | `BRAKE NOW` | Distance is within 1.25 × stopping distance |
| No link | `NO DATA` | No train data for 10 seconds |

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express |
| Storage | In memory (resets on restart); a database comes with hosting |
| Front end | HTML, CSS, JavaScript (Web Audio and Vibration APIs) |

## Project Structure

```
driver-alert-app/
├── server.js              # Backend: API, stopping-distance logic
├── package.json           # Project info + dependency list (Express)
├── simulate.py            # Fake train + pole for testing without hardware
├── templates/
│   └── driver.html        # Driver screen structure
├── static/
│   ├── style.css          # Colours and layout
│   └── app.js             # Polls the backend, updates screen, plays alarm
└── README.md
```

## Getting Started

**Requirements:** Node.js 18 or newer (and Python 3 only for the test simulator).

```bash
npm install
node server.js
```

Open <http://localhost:3000> and press **Start Duty**. Browsers need one tap before they allow sound.

To test without hardware, run the simulator in a second terminal:

```bash
python3 simulate.py
```

The screen moves from `ALL CLEAR` to `ELEPHANT AHEAD`, `WARNING` and then `BRAKE NOW`.

To open it on a phone, connect to the same Wi-Fi and visit `http://<your-computer-ip>:3000`.

## API

| Method | Endpoint | Body | Purpose |
|---|---|---|---|
| `POST` | `/api/alert` | `{pole, km, confidence}` | A pole detected an elephant |
| `POST` | `/api/train` | `{km, speed}` | Train position (km) and speed (km/h) |
| `POST` | `/api/ack` | none | Driver acknowledges open alerts |
| `GET` | `/api/status` | none | Link state, train data and active alerts |

## Configuration

Set these at the top of `server.js`:

| Constant | Meaning | Default |
|---|---|---|
| `REACTION_S` | Driver reaction time in seconds | `3.0` |
| `BRAKE` | Braking deceleration in m/s² | `0.7` |

Both defaults are assumptions. Replace them with real figures for your train type.

## Limitations

- Train position is simulated; real GPS is not connected yet.
- Alerts are stored in memory and lost on restart; a database is needed for hosting.
- No login or authentication, so run it only on a trusted network.
- Only open alerts are shown; there is no history screen.
- Not tested on real hardware or a real track.

## Roadmap

- [ ] Real train position from GPS
- [ ] Connect the real station receiver to `/api/alert`
- [ ] Alert history screen
- [ ] Login for station and driver
- [ ] Installable phone app (PWA)

## License

This project is open-source and available under the [MIT License](LICENSE). Feel free to fork, modify, and use it for your own learning needs.

<br>

<div align="center">

**Built by a curious mess**

<sub>Laziness is the mother of automation.</sub>

</div>
