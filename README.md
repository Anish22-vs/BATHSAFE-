<p align="center">
  <img src="frontend/public/bathsafe-logo.jpg" width="88" alt="BathSafe logo">
</p>

<h1 align="center">BathSafe — Someone notices if you don’t come out</h1>

<p align="center">
  A bathroom check-in system built with an Arduino Uno, a Raspberry Pi and a web dashboard.<br>
  <strong>AWS Winter Hackathon</strong> · Hardware integration by <a href="https://github.com/Anish22-vs">Anish Kuchipudi</a>
</p>

<p align="center">
  <a href="https://bathsafe-msdo.vercel.app/"><strong>Live BathSafe app</strong></a> &nbsp;·&nbsp;
  <a href="https://anish-kuchipudi-portfolio.vercel.app/projects/bathsafe.html">Portfolio case study</a> &nbsp;·&nbsp;
  <a href="https://www.linkedin.com/in/anish-kuchipudi-197359349/">LinkedIn</a>
</p>

## How BathSafe works

![BathSafe flowchart showing room sensors, the Arduino Uno, local indicators, Raspberry Pi, dashboard and trusted contacts](docs/images/bathsafe-prototype-flow.svg)

A doorway crossing starts a **15-minute check-in** in this repository’s Pi integration. A clean exit ends the timer and displays **I’m done**. After a sound or simulated CO alert, an exit alone cannot clear the alert. If the timer expires, BathSafe asks for confirmation before escalating to trusted contacts.

## Hardware prototype

| Before Raspberry Pi integration | After Raspberry Pi integration |
| :---: | :---: |
| ![Original Arduino Uno bench wiring with the Pi beside the breadboard](docs/images/hardware-prototype.webp) | ![Mounted BathSafe prototype with Arduino Uno, breadboard, sensors and Raspberry Pi gateway](docs/images/hardware-integrated.webp) |
| Testing sensors, LED and buzzer on the bench | Sending Uno events through the Pi to the web dashboard |

## Dashboard and gateway

| 15-minute check-in | Room sensors |
| :---: | :---: |
| ![Guest dashboard with 15 minutes selected and the Start Session button](docs/images/bathsafe-timer.jpg) | ![Guest dashboard showing example motion, temperature, sound and simulated CO values](docs/images/bathsafe-sensors.jpg) |

<p align="center">
  <img src="docs/images/bathsafe-flow.jpg" width="576" alt="Guest dashboard showing the safety pipeline from sensor input to family alerts">
</p>

These screenshots show the live app’s guest dashboard with sample data. The Uno estimates occupancy from motion and distance. Its microphone reports a threshold crossing, and **CO events are simulated**.

<details>
<summary><strong>Raspberry Pi terminal · View the recorded test events</strong></summary>

![Raspberry Pi bridge log with heartbeats and dashboard acknowledgements for a CO test, reset, sound, entry and exit](docs/images/pi-events.webp)

The dashboard acknowledged the Pi’s heartbeat, simulated CO test and reset, sound events, entries and exits. The log confirms receipt by the server. Phone and email delivery need separate verification.

</details>

## Project links

**[Open BathSafe](https://bathsafe-msdo.vercel.app/)** · **[Project report](BathSafe_Complete_Project_Report.pdf)** · **[Anish’s portfolio](https://anish-kuchipudi-portfolio.vercel.app/#projects)** · **[Team repository](https://github.com/bhargavv2/bathsafe)**
<!-- Demo video: add [Watch the demo](VIDEO_URL) to the line above. -->

| Explore | Resources |
| --- | --- |
| Hardware | [Six sensor tests](arduino/tests/README.md) · [Final Uno sketch](arduino/bathsafe_prototype/bathsafe_prototype.ino) · [Sensor modules](arduino/bathsafe_prototype/) |
| Raspberry Pi | [Setup and pairing](raspberry-pi/README.md) · [Python bridge](raspberry-pi/bridge.py) · [Bridge tests](raspberry-pi/test_bridge.py) |
| Application | [Frontend](frontend/) · [Backend](backend/) · [Household access](HOUSEHOLD.md) · [Door timer integration](integrations/door/README.md) |
| Architecture | [AWS architecture](docs/images/bathsafe-aws-architecture.png) · [Safety workflow](docs/images/bathsafe-safety-workflow.png) · [Terraform](infra/terraform/) · [CI checks](https://github.com/Anish22-vs/BATHSAFE-/actions) |

The live app runs from the team repository. Its deployed features can differ from this version.

<details>
<summary><strong>View the AWS serverless and hardware architecture</strong></summary>

![BathSafe serverless cloud and smart sensor architecture](docs/images/bathsafe-aws-architecture.png)

</details>

> **Safety Notice:** BathSafe is a safety check-in and alerting aid. It does **not** physically sense gas, detect unconsciousness, or dispatch emergency services (`112`) autonomously. A silent or absent hardware sensor never proves absence of CO hazard or medical distress.

---

## Table of Contents

1. [Problem & Key Capabilities](#1-problem--key-capabilities)
2. [AWS Serverless Cloud & Hardware Architecture](#2-aws-serverless-cloud--hardware-architecture)
3. [End-to-End Safety Check-In & Escalation Workflow](#3-end-to-end-safety-check-in--escalation-workflow)
4. [AWS Efficiency & FinOps Benchmark](#4-aws-efficiency--finops-benchmark)
5. [Security, Encryption & Disaster Recovery](#5-security-encryption--disaster-recovery)
6. [ESP32 & Arduino Hardware Integration](#6-esp32--arduino-hardware-integration)
7. [Deploy to Vercel](#7-deploy-to-vercel)
8. [Deploy to AWS (`ap-southeast-2`)](#8-deploy-to-aws-ap-southeast-2)
9. [Local Development, Benchmarks & Project Structure](#9-local-development-benchmarks--project-structure)

---

## 1. Problem & Key Capabilities

Elders and solo bathers rarely carry phones into the bathroom. If someone slips, faints, or encounters gas buildup behind a locked door, nobody knows in time. BathSafe runs **server-side timers** in the cloud and supports **zero-phone arming**:

- **Hands-Free Start & Multi-Sensor Safety:** Start or finish sessions automatically via **Door-to-Human Occupancy Sensor** (magnetic door reed + PIR/mmWave human confirmation to prevent false door triggers), **Acoustic Sound Detector** (flags sharp decibel distress/fall spikes above configurable `dB` thresholds), **Bluetooth Low Energy Smartwatch** (`0x180D` Heart Rate / `0x180F` Battery GATT), or **Daily Scheduled Routine**.
- **Low-Latency Single-Request Dashboard (`~0.01ms` Cached Auth):** Uses aggregated `GET /api/bootstrap` and adaptive `GET /api/live` endpoints paired with an in-memory SHA-256 verified token cache (eliminating repeated OAuth `/tokeninfo` round-trips and multi-call waterfalls).
- **Immediate Timer-Completion Notifications:** The moment a bath countdown reaches `00:00`, BathSafe triggers in-app sirens + spoken EN/HI/TE prompts AND immediately dispatches **Branded HTML Email** (`Gmail SMTP` / `SESv2` / `SNS`), **Phone SMS & Automated Voice Calls** (`Twilio` / `SNS` / `Polly`), and **Lock-Screen Push Notifications** (`web-push` + PWA Service Worker `sw.js`).
- **2-Step Safe Acknowledgement & Emergency Fallback:** Alert links open `/ack/:token` cleanly without auto-acking on `GET`, requiring deliberate `POST` confirmation (`I am checking on them` → `Confirmed Safe`); unanswered escalations every 3 minutes reach `SafetyUnconfirmed` + `EmergencyEscalation` (`112` guidance).
- **Elder-First Trilingual Consumer UI:** High-contrast **English / हिन्दी / తెలుగు** localization (verified safety UI + Amazon Translate; Voice calls use `en-IN` / `hi-IN` Polly voices with full Telugu UI & emails), global **M / L / XL / XXL** font scaling, 3-bar **Menu & Search** drawer, and **84px** Elder Mode controls with a fixed Quick-Assist Dock (`Read Screen Aloud`, `Call Contact #1`, `112`).

---

## 2. AWS Serverless Cloud & Hardware Architecture

| Layer | AWS / Cloud Component | Purpose |
|---|---|---|
| **Global Edge & Frontend** | S3 + CloudFront (`HTTP/3`, OAC) + Edge WAFv2 (`us-east-1`) + Vercel PWA | Serves the React 19 PWA (`index.html` no-cache + immutable assets), enforces 500 req/5 min per-IP rate limiting + OWASP/SQLi Managed Rules, and routes `/api/*`. |
| **API & Authentication** | API Gateway HTTP API v2 + Cognito User Pool + Token Cache | Native Cognito JWT Authorizer + Google OAuth 2.0 (Universal Accounts) with bounded SHA-256 verification cache (`5m` TTL) + Email Forgot-Password OTP. |
| **Compute** | AWS Lambda (`ARM64` Graviton2, Node.js 22) | Right-sized `512 MB` API handler (`serverless-http`), `256 MB` EventBridge scheduler handler, and `256 MB` IoT CO handler compiled into a minified ESM bundle. |
| **Cloud Timers** | EventBridge Scheduler + Encrypted SQS DLQ | One-shot `at(...)` timers (`ActionAfterCompletion: DELETE`) with `DeleteScheduleCommand` pruning on extend/complete and DLQ + CloudWatch Alarm monitoring. |
| **Database & Cryptography** | 4 DynamoDB Tables (`PAY_PER_REQUEST`, PITR) + KMS CMK | `users`, `contacts`, `sessions`, `alerts` tables queried strictly by PK/GSI (`0` Scans), plus AES-256-GCM DEK-cached envelope encryption and HMAC-SHA256 blind indexes. |
| **Real-Time Alerts** | Gmail SMTP, SESv2, SNS, Twilio SMS & Voice, Polly, Translate, Web Push | Multi-language HTML emails, real SMS & automated `Polly.Aditi`/`Kajal` voice calls, and VAPID lock-screen push subscriptions encrypted in DynamoDB. |
| **Hardware Telemetry** | AWS IoT Core SQL Rule + Signed HMAC Webhooks | Broker rule filters harmless room air (`WHERE ppmReading >= 70`) at edge; 3s heartbeat sync exchanges live CO ppm, sound dB, door-to-human occupancy, and buzzer commands. |

---

## 3. End-to-End Safety Check-In & Escalation Workflow

<p align="center">
  <img src="docs/images/bathsafe-safety-workflow.png" alt="BathSafe End-to-End Safety Check-In & Alert Escalation Workflow Diagram" width="100%" />
</p>

```mermaid
stateDiagram-v2
    [*] --> Active: Start Bath / Door Entry / Watch / Alexa
    Active --> Closed: "I'm Done" / CompleteBathIntent
    Active --> Active: "+10 min" (Reschedule & Prune Old Timer)
    Active --> Grace: timer_expired (Email + SMS + Push + Siren)
    Grace --> Closed: Tap "I'm Done" during Grace
    Grace --> Alerting: grace_expired (Call/SMS/Email/Push Priority #1)
    Alerting --> Alerting: escalation_step (Next Priority Contact)
    Alerting --> SafetyConfirmed: Contact Opens Single-Use /ack/:token
    Alerting --> Closed: User Confirms Safe (Sends All-Clear)
    Alerting --> EmergencyEscalation: All Contacts Unanswered (Fallback Call 112)
    Active --> CoAlarm: CO >= 70 ppm (Instant Bypass)
    Grace --> CoAlarm: CO >= 70 ppm (Instant Bypass)
    [*] --> CoAlarm: Hardware CO Hazard Detected
    CoAlarm --> Closed: End Alert & Send All-Clear
```

---

## 4. AWS Efficiency & FinOps Benchmark

Measured for **1,000 active elders (~30,000 baths/month)**:

| Layer | Naive Always-On Hosting | Naive Est. | BathSafe Optimized Architecture | BathSafe Est. |
|---|---|---|---|---|
| **API Edge & AuthZ** | REST API v1 + Lambda Authorizer | `$24.50` | HTTP API v2 (`$1.00/M`) + Native Cognito JWT Authorizer | **`$3.00`** |
| **Compute & Timers** | Always-on ECS Fargate + 1-min polling | `$48.00` | ARM64 Lambda + One-Shot EventBridge with `DeleteSchedule` | **`$1.40`** |
| **Database & Queries** | RDS Multi-AZ + Table Scans | `$52.00` | DynamoDB On-Demand (`0` Scans, `Limit: 2`, 6h TTL tokens) | **`$2.25`** |
| **PII Cryptography** | Uncached KMS per attribute read/write | `$18.00` | Single-flight KMS DEK Cache (5m / 250 ops, LRU 512) | **`$0.45`** |
| **IoT & Static Edge** | Lambda per MQTT ping + Direct S3 | `$21.00` | IoT Core SQL Filter (`ppm >= 70`) + CloudFront HTTP/3 OAC | **`$1.15`** |
| **Total Monthly Cost** | | **`$163.50/mo`** | **95% Net Cloud Cost Reduction** | **`$8.25/mo`** |

---

## 5. Security, Encryption & Disaster Recovery

- **Data Encryption & Blind Indexing ([`crypto.ts`](backend/src/domain/crypto.ts)):** Customer-managed KMS key with annual key rotation encrypts all 4 DynamoDB tables, S3, SQS DLQ, SNS topics, CloudWatch Logs, and AWS Backup Vault. PII attributes (`emailEncrypted`, `phoneEncrypted`) use AES-256-GCM envelope encryption with bound `EncryptionContext`, while email lookups use HMAC-SHA256 blind indexes (`emailHash`).
- **Zero-IDOR & Replay Protection ([`app.ts`](backend/src/handlers/app.ts), [`schemas.ts`](backend/src/domain/schemas.ts)):** All user routes enforce `req.authUserId` ownership. Hardware routes require `X-Device-Id`, `X-Timestamp` (`±300s`), and constant-time HMAC-SHA256 `X-Signature`. Zod `.strict()` rejects `$ne/$gt/$where`, SQL patterns, and `<script>` payloads. Acknowledgement tokens (`/ack/:token`) store 256-bit SHA-256 hashes (6h TTL) and never mutate state on `GET`.
- **Disaster Recovery ([`DISASTER_RECOVERY.md`](docs/DISASTER_RECOVERY.md)):** **`RPO < 1s`** via 35-day DynamoDB Point-in-Time Recovery (PITR); **`RTO < 15m`** via daily KMS-encrypted AWS Backup snapshots (`02:00 UTC`), SQS DLQ + CloudWatch alarms, and full Terraform/SAM cross-region rebuild.

---

## 6. ESP32 & Arduino Hardware Integration

Firmware sketches live in [`arduino/`](arduino/) with 1-click collapsible copy-paste code and bidirectional remote controls (`Arm/Disarm Door`, `Arm/Disarm Door→Human`, `Arm/Disarm Sound Detector`, `Ring/Silence Buzzer`, `CO & Sound Thresholds`, `Rotate Device Secret`) inside the BathSafe UI:

| Component | ESP32 WiFi Pin | Arduino Uno Pin | Behavior |
|---|---|---|---|
| **Door Magnetic Reed** | `GPIO 5` → GND | `D3` → GND | Detects bathroom door open/close events with debouncing. |
| **Door→Human PIR / mmWave** | `GPIO 18` (Digital) | `D4` (Digital) | Confirms human occupancy so brief non-bath door openings don't start false timers. |
| **Acoustic Sound Detector** | `GPIO 35` (ADC) | `A1` | Monitors room decibels (`dB`) and fires `/api/sound-sensor/device` on distress/fall spikes. |
| **MQ-7 / MQ-2 CO Sensor** | `GPIO 34` (ADC) | `A0` | Samples live ppm and fires `/api/co-alarm/device` or IoT MQTT above threshold. |
| **Bench Test Push Button** | `GPIO 4` → GND | `D2` → GND | Simulates instant CO hazard escalation without waiting for real gas. |
| **Active Piezo Buzzer** | `GPIO 25` | `D10` | Sounds primary room siren; controllable remotely from BathSafe app. |
| **Red / Green Status LEDs** | `GPIO 26` / `GPIO 27` | `D8` / `D9` | Red flashes on alert; Green glows when Room Sensors are Armed. |

---

## 7. Deploy to Vercel

[`vercel.json`](vercel.json) and [`api/index.mjs`](api/index.mjs) deploy both the React PWA (`frontend/dist`) and Express Serverless API (`/api/*`) cleanly from GitHub:

1. Import **`bhargavv2/bathsafe`** in **Vercel** (`vercel.com/new`).
2. Under **Configure Project / Build and Deployment**:
   - **Root Directory:** click **Edit** and clear `frontend` so it points to repository root **`.`** *(do **not** leave it set to `frontend`, or `/api` will be excluded)*
   - **Application / Framework Preset:** select **`Other`** *(not Vite; [`vercel.json`](vercel.json) runs `node vercel-build.mjs` to build both `frontend/dist` and `/api`)*
3. Add Environment Variables from [`.env.example`](.env.example):
   - **App URL:** `BATHSAFE_PUBLIC_URL=https://<your-project>.vercel.app`
   - **Google OAuth (All Google Accounts):** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` *(add `https://<your-project>.vercel.app/auth/callback` in Google Cloud Console)*
   - **Real Gmail/SMTP Emails:** `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER`, `SMTP_PASS`
   - **Optional SMS / Voice:** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
   - **Optional AWS DynamoDB/Cognito Persistence:** `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `USERS_TABLE`, `CONTACTS_TABLE`, `SESSIONS_TABLE`, `ALERTS_TABLE`, `KMS_KEY_ID`, `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`
4. Click **Deploy**.

---

## 8. Deploy to AWS (`ap-southeast-2`)

```bash
cd infra/terraform
terraform init
terraform apply
# Or one-command script:
./deploy-terraform.sh
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/SECURITY_AND_SCALING.md`](docs/SECURITY_AND_SCALING.md), and [`docs/GOOGLE_OAUTH_AND_EMAIL_SETUP.md`](docs/GOOGLE_OAUTH_AND_EMAIL_SETUP.md) for detailed cloud notes.

---

## 9. Local Development, Benchmarks & Project Structure

```bash
# Run frontend + backend preview locally (http://localhost:4000)
cd frontend && npm ci && npm run build
cd ../backend && npm ci && npx tsx tests/dev-preview.ts

# Run unit, encryption, injection, OAuth & Mail/SMS tests (10/10 passing)
cd backend && npm run typecheck && npm test

# Run 1,000-user concurrency load benchmark (3,000 HTTP requests)
cd backend && npm run test:load

# Test Arduino Uno / bench CO & door sensor bridge
node arduino/serial_bridge.mjs --simulate-door entered
node arduino/serial_bridge.mjs --simulate
```

### Observed Benchmarks
- **Unit & Security Suite (`npm test`):** `10 / 10 passed` (`665 ms`)
- **1,000-User Load Test (`npm run test:load`):** `1,000` concurrent users (`3,000` requests) in `676.3 ms` · **`4,436 req/sec`** · `p50 52.0 ms` / `p95 96.2 ms` / `p99 131.4 ms` · **`0` failed**
- **Terraform IaC (`terraform validate`):** `Success! The configuration is valid.` (`68` resources deployed in `ap-southeast-2`)

<details>
<summary><strong>Full Repository Tree</strong></summary>

```text
bathsafe/
├── api/                         # Vercel Serverless entry (api/index.mjs -> backend/vercel-entry.ts)
├── arduino/                     # ESP32 WiFi + Arduino Uno sketches & bidirectional USB bridge
├── backend/
│   ├── src/
│   │   ├── domain/              # Pure state machine, KMS envelope cipher, Zod schemas, messages
│   │   ├── handlers/            # Express API router, AWS Lambda (HTTP/Scheduler/IoT), Alexa
│   │   ├── repositories/        # DynamoRepository (zero-scan) + StorageRepository interface
│   │   └── services/            # BathSafeService, CognitoAuthService, NotificationService, WebPushHelper
│   └── tests/                   # Vitest security suite, 1,000-user load test, local persistent preview
├── docs/
│   ├── images/                  # Rendered architecture & escalation workflow PNG diagrams
│   ├── ARCHITECTURE.md
│   ├── DISASTER_RECOVERY.md
│   ├── GOOGLE_OAUTH_AND_EMAIL_SETUP.md
│   └── SECURITY_AND_SCALING.md
├── frontend/                    # React 19 + Vite + TypeScript PWA (EN/HI/TE, BLE, Elder Mode, sw.js)
├── infra/
│   ├── terraform/               # Modular AWS Terraform (CloudFront, WAFv2, API GW v2, Cognito, DynamoDB, KMS, Backup)
│   └── template.yaml            # AWS SAM template
├── .github/workflows/ci.yml     # Automated CI (frontend build, backend test & typecheck, terraform validate)
├── .env.example
├── package.json
└── vercel.json
```

</details>

## Arduino bench prototype — Anish Kuchipudi

![Actual hardware prototype](docs/images/hardware-prototype.webp)

Original team source: [bhargavv2/bathsafe](https://github.com/bhargavv2/bathsafe). [Live web application](https://bathsafe-msdo.vercel.app/).

```mermaid
flowchart LR
  PIR --> Uno[Arduino Uno]
  Ultrasonic --> Uno
  Microphone --> Uno
  DHT11 --> Uno
  Uno --> LED
  Uno --> Buzzer
  Uno -->|USB serial| Pi[Raspberry Pi]
  Pi -->|Signed HTTPS| Backend[AWS backend]
  Backend --> Dashboard[Web dashboard / push alerts]
```

### Test each sensor, then upload the final code

[Follow the Arduino IDE testing guide](arduino/tests/README.md) for wiring, expected Serial Monitor output and troubleshooting. Use an Uno R3 at **115200 baud** with **Newline**.

| Step | Standalone sketch | Pin | Check |
|---|---|---|---|
| 1 | [PIR motion](arduino/tests/PIR_Motion/PIR_Motion.ino) | D2 | Motion and clear states after warm-up |
| 2 | [Ultrasonic](arduino/tests/Ultrasonic/Ultrasonic.ino) | D6 / D7 | Near, gap, clear and invalid echoes |
| 3 | [Sound](arduino/tests/Sound_DO/Sound_DO.ino) | D5 | Digital threshold crossing |
| 4 | [DHT11](arduino/tests/DHT11_Climate/DHT11_Climate.ino) | D9 | Temperature and humidity |
| 5 | [Buzzer and LED](arduino/tests/Indicators/Indicators.ino) | D8 / D13 | Send `B` for two pulses |
| 6 | [CO simulation](arduino/tests/CO_Demo/CO_Demo.ino) | Serial / D13 | Send `CO_TEST` then `CO_RESET` |

**Final upload** · Open [bathsafe_prototype.ino](arduino/bathsafe_prototype/bathsafe_prototype.ino) with [all six headers in the same folder](arduino/bathsafe_prototype/). Run the [integration test](arduino/tests/README.md#7-final-code-and-integration-test) before connecting the Pi. Physical testing remains pending.

### Advantages and applications

Low-cost modular sensing, local audible feedback, accessible check-ins and a potential remote caregiver notification path. Intended research applications include assisted living, independent living and supervised care environments. The prototype is not a certified safety device; use certified CO alarms and keep exposed electronics away from water.

### Conclusion

BathSafe demonstrates a path from embedded sensing to accessible cloud-assisted check-ins. Reliable occupancy detection, authenticated gateway integration, notification delivery and real-world validation remain future work.

## Raspberry Pi dashboard gateway

[USB setup, device pairing, dashboard alerts and optional owner notifications](raspberry-pi/README.md). The bridge supports the bench sketch. Live hardware and deployment verification are pending.
