# ⚙️ Firmware

[feeder_blink.ino](feeder_blink/feeder_blink.ino) tests the Arduino Nano ESP32’s connection to Django. A blink flashes the built-in LED for 200 ms. A dispense request prints `Dispense request received.` and acknowledges receipt. Django records that confirmation time. The motor is not connected yet, so a receipt cannot verify food delivery.

## 🔐 Pair the board

1. Start the [HTTPS test backend](../backend/README.md#feeder-led-test). Use a hostname the board can reach. The board initiates every connection, so Richard’s router needs no port forwarding.
2. Sign in to Sabo’s Galley. Save a feeder name and open **Pair feeder**. Choose **Generate** or enter your own feeder password. Use a separate password of 12–128 printable characters. Copy it before selecting **Save password**. You can replace it later, but Django cannot show it again.
3. Copy [secrets.h.example](feeder_blink/secrets.h.example) to `feeder_blink/secrets.h`. Git ignores this local file. Enter the 2.4 GHz Wi-Fi credentials, `SERVER_ORIGIN` (HTTPS with no trailing slash), `FEEDER_ID` (the number as a string) and `FEEDER_PASSWORD`. Escape double quotes and backslashes in C++ strings. Keep your account credentials off the board.
4. For `ROOT_CA`, use the public root certificate from the server’s certificate authority. Replace the entire sample certificate, including both certificate boundary lines. Keep the C++ delimiters `R"PEM(` and `)PEM";` around it. The server must present a valid chain for the configured hostname.

Credentials are compiled into the sketch. Keep the header and compiled binaries private. If you change the password, update the header and upload again. If your sketch uses `DEVICE_TOKEN`, pair again and upload this version with the new header.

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

1. With the board on a different network from Django, open **Manage pairing** and select **Test LED**. Look for one flash, `Blinked once.` and `Acknowledged.` Check that the server reports `acknowledged` for the same ID.
2. Disconnect the board. Start a new test, wait 16 seconds and check for `timed_out`. Reconnect the board. The expired command must never flash the LED.
3. Send a fresh test. Confirm one new blink and unchanged snack history.
4. Send a dispense request and check for `Dispense request received.` and `Acknowledged.` in Serial Monitor. Check that only the confirmed request updates the timestamp.

A timeout means Django received no matching acknowledgment before expiry. The LED may still have flashed if the reply was lost. The board retries a failed acknowledgment without repeating the action.
