#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <cJSON.h>
#include <time.h>

#include "certificates.h"
#include "secrets.h"

constexpr char SERVER_ORIGIN[] = "https://sabo.judeandrewalaba.com";

constexpr unsigned long POLL_TIMEOUT_MS = 30000;  // Server returns idle after 20 s.
constexpr int COMMAND_LIFETIME_SECONDS = 15;
constexpr time_t MIN_SYNCED_TIME = 1704067200;  // January 1, 2024 UTC
constexpr unsigned long MAX_BACKOFF_MS = 30000;
unsigned long backoffMs = 1000;
String lastCommandId;
const char *ackResult = "";
time_t ackDeadline = 0;

void setup() {
  Serial.begin(115200);
  pinMode(LED_BUILTIN, OUTPUT);
  digitalWrite(LED_BUILTIN, LOW);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  configTime(0, 0, "pool.ntp.org", "time.google.com");
}

int post(const char *path, const String &body, String *reply) {
  WiFiClientSecure tls;
  tls.setCACert(ROOT_CA);
  tls.setHandshakeTimeout(8);

  HTTPClient http;
  String origin(SERVER_ORIGIN);
  if (!origin.startsWith("https://") || !http.begin(tls, origin + path)) {
    return -1;
  }
  http.setConnectTimeout(5000);
  http.setTimeout(reply ? POLL_TIMEOUT_MS : 5000);
  http.setAuthorization(FEEDER_ID, FEEDER_PASSWORD);
  http.addHeader("Content-Type", "application/json");
  int status = http.POST(body);
  if (reply && status == HTTP_CODE_OK && http.getSize() > 0 && http.getSize() <= 256) {
    *reply = http.getString();
  }
  http.end();
  return status;
}

bool acceptCommand(const String &body) {
  cJSON *message = cJSON_ParseWithOpts(body.c_str(), nullptr, true);
  if (!cJSON_IsObject(message)) {
    cJSON_Delete(message);
    return false;
  }
  const char *command = cJSON_GetStringValue(cJSON_GetObjectItemCaseSensitive(message, "command"));
  const char *id = cJSON_GetStringValue(cJSON_GetObjectItemCaseSensitive(message, "id"));
  const cJSON *expiry = cJSON_GetObjectItemCaseSensitive(message, "expires_at");
  bool isBlink = command && strcmp(command, "blink") == 0;
  bool isDispense = command && strcmp(command, "dispense") == 0;
  bool newId = id && strlen(id) == 32 && strspn(id, "0123456789abcdef") == 32 &&
               lastCommandId != id;

  time_t now = time(nullptr);
  bool fresh = cJSON_IsNumber(expiry) && expiry->valuedouble > now &&
               expiry->valuedouble <= now + COMMAND_LIFETIME_SECONDS &&
               expiry->valuedouble == floor(expiry->valuedouble);

  bool valid = cJSON_GetArraySize(message) == 3 && (isBlink || isDispense) && newId && fresh;
  if (valid) {
    lastCommandId = id;
    if (isBlink) {
      digitalWrite(LED_BUILTIN, HIGH);
      delay(200);
      digitalWrite(LED_BUILTIN, LOW);
      Serial.println("Blinked once.");
      ackResult = "blinked";
    } else {
      // Acknowledge receipt only. The motor is not connected yet.
      Serial.println("Dispense request received.");
      ackResult = "received";
    }
    ackDeadline = static_cast<time_t>(expiry->valuedouble);
  }
  cJSON_Delete(message);
  return valid;
}

bool checkIn() {
  if (time(nullptr) >= ackDeadline) {
    String reply;
    int status = post("/api/device/poll/", "", &reply);
    if (status == HTTP_CODE_NO_CONTENT) {
      return true;
    }
    if (status != HTTP_CODE_OK || !acceptCommand(reply)) {
      Serial.printf("Poll failed or invalid command (HTTP %d).\n", status);
      return false;
    }
  }

  // Retry the receipt without repeating the action.
  String body = String("{\"id\":\"") + lastCommandId + "\",\"result\":\"" + ackResult + "\"}";
  int status = post("/api/device/ack/", body, nullptr);
  if (status == HTTP_CODE_NO_CONTENT || status == HTTP_CODE_CONFLICT) {
    ackDeadline = 0;
    Serial.println(status == HTTP_CODE_NO_CONTENT ? "Acknowledged." : "Command no longer active.");
    return true;
  }
  Serial.printf("Acknowledgment failed (HTTP %d).\n", status);
  return false;
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    WiFi.reconnect();
  } else if (time(nullptr) < MIN_SYNCED_TIME) {
    // TLS certificate validation and command expiry both need a synced clock.
    delay(1000);
    return;
  } else if (checkIn()) {
    backoffMs = 1000;
    return;
  }
  delay(backoffMs);
  backoffMs = min(backoffMs * 2, MAX_BACKOFF_MS);
}
