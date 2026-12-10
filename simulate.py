# Pretends to be the train + a pole, so you can test WITHOUT hardware.
# Run the backend first (node server.js), then run this in a second terminal.
import json, time, urllib.request

def post(path, data):                          # send JSON to the backend
    req = urllib.request.Request("http://localhost:3000" + path,
          json.dumps(data).encode(), {"Content-Type": "application/json"})
    urllib.request.urlopen(req)

km, speed, SPEEDUP = 0.0, 80.0, 3              # SPEEDUP makes the demo 3x faster
for second in range(120):
    km += speed / 3600 * SPEEDUP               # distance moved in one second (km)
    post("/api/train", {"km": km, "speed": speed})   # train reports itself
    if second == 3:                            # at 3 s, pole 7 (at km 1.8) sees an elephant
        post("/api/alert", {"pole": 7, "km": 1.8, "confidence": 0.91})
        print("Elephant alert sent from pole 7")
    time.sleep(1)