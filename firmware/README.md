# ⚙️ Firmware

[feeder_blink.ino](feeder_blink/feeder_blink.ino) tests the Arduino Nano ESP32’s connection to Django. A blink flashes the built-in LED for 200 ms. A dispense request prints `Dispense request received.` and acknowledges receipt. Django records that confirmation time. The motor is not connected yet, so a receipt cannot verify food delivery.

## 🔐 Pair the board

1. Sign in to [Sabo's Galley](https://sabo.judeandrewalaba.com), save a feeder name and open **Pair feeder**. The form generates a **Feeder Token**. You can also enter your own token of 12–128 printable characters. Use a separate credential from your sign-in password.
2. Copy [secrets.h.example](feeder_blink/secrets.h.example) to `feeder_blink/secrets.h`. Fill in `WIFI_SSID` and `WIFI_PASSWORD` for a 2.4 GHz network. Set `FEEDER_ID` to the number shown on the pairing screen, in quotes, and `FEEDER_TOKEN` to the token from the form. Select **Save token** after copying both values. Django cannot show the saved token again. Escape double quotes and backslashes in C++ strings.
3. Keep all three sketch files together. [certificates.h](feeder_blink/certificates.h) supplies the public roots for HTTPS. The Nano connects to Sabo's Galley without port forwarding.

**Upgrading an existing board?** Remove the old `SERVER_ORIGIN` line and the entire `ROOT_CA` block from your local `secrets.h` before uploading. If your file uses `FEEDER_PASSWORD`, rename it to `FEEDER_TOKEN` and keep its value and the same feeder ID. Boards already running that sketch still work. If you still use the older `DEVICE_TOKEN` without a feeder ID, pair again and use the new example.

Git ignores `secrets.h`. Keep it and the compiled firmware private. If you replace the feeder token, update the file and upload again.

For a [test backend](../backend/README.md#feeder-led-test), set `SERVER_ORIGIN` in the sketch to its HTTPS origin without a trailing slash. If the test server uses another certificate authority, use its public root in your local copy of `certificates.h`. Keep certificate verification enabled.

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

1. With the board on a different network from Django, select **Test LED** on the dashboard. Look for one flash, `Blinked once.` and `Acknowledged.` Check that the server reports `acknowledged` for the same ID.
2. Disconnect the board. Start a new test, wait 16 seconds and check for `timed_out`. Reconnect the board. The expired command must never flash the LED.
3. Send a fresh test. Confirm one new blink and unchanged snack history.
4. Send a dispense request and check for `Dispense request received.` and `Acknowledged.` in Serial Monitor. Check that only the confirmed request updates the timestamp.

A timeout means Django received no matching acknowledgment before expiry. The LED may still have flashed if the reply was lost. The board retries a failed acknowledgment without repeating the action.
