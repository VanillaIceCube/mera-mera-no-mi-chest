# ⚙️ Firmware

[feeder_blink.ino](feeder_blink/feeder_blink.ino) tests the Arduino Nano ESP32’s connection to Django. It flashes the built-in LED for 200 ms and reports the result. It never drives a motor or records a snack.

## 🔐 Pair the board

1. Start the [HTTPS test backend](../backend/README.md#feeder-led-test). Use a hostname the board can reach. The board initiates every connection, so Richard’s router needs no port forwarding.
2. Sign in to Sabo’s Galley and choose or add a feeder. Its saved address is separate from the Django server address. Follow the [pairing instructions](../backend/README.md#feeder-led-test) to obtain the device token.
3. Copy [secrets.h.example](feeder_blink/secrets.h.example) to `feeder_blink/secrets.h`. Git ignores this local file. Fill in the 2.4 GHz Wi-Fi name and password, the HTTPS server origin without a trailing slash, and the device token. Keep your account access token off the board.
4. For `ROOT_CA`, use the public root certificate from the server’s certificate authority. Replace the entire sample certificate, including both certificate boundary lines. Keep the C++ delimiters `R"PEM(` and `)PEM";` around it. The server must present a valid chain for the configured hostname.

Credentials are compiled into the sketch. Keep the header and compiled binaries private. If the token is exposed, rotate it in Django, replace it locally and upload again.

## 🔌 Upload

In Arduino IDE, install **Arduino ESP32 Boards** by Arduino (tested with `2.0.18-arduino.5`). Open the sketch, select **Arduino Nano ESP32** and the board’s USB port, then upload. The board package includes WiFi, WiFiClientSecure, HTTPClient and cJSON. No additional libraries are required.

Alternatively, from the repository root, replace `COM5` with the port shown by `board list`.

```powershell
arduino-cli core update-index
arduino-cli core install arduino:esp32@2.0.18-arduino.5
arduino-cli board list
arduino-cli compile --fqbn arduino:esp32:nano_nora firmware/feeder_blink
arduino-cli upload --fqbn arduino:esp32:nano_nora --port COM5 firmware/feeder_blink
```

## 💡 Verify the connection

Open Serial Monitor at 115200 baud. The board needs network time for certificate and expiry checks. It sends one HTTPS request at a time and starts another after each idle response. On failures it waits progressively longer, up to 30 seconds.

1. With the board on a different network from Django, [start a blink test](../backend/README.md#feeder-led-test). Look for one flash, `Blinked once.` and `Acknowledged.` Check that the server reports `acknowledged` for the same ID.
2. Disconnect the board. Start a new test, wait 16 seconds and check for `timed_out`. Reconnect the board. The expired command must never flash the LED.
3. Send a fresh test. Confirm one new blink and unchanged snack history.

A timeout means Django received no matching acknowledgment before expiry. The LED may still have flashed if the reply was lost. The board retries a failed acknowledgment without repeating the blink.
