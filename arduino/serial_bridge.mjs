#!/usr/bin/env node
/**
 * BathSafe Unified Arduino USB Serial <-> Bidirectional App Sync Bridge
 * ----------------------------------------------------------------------
 * Bridges Smart Door Sensor + MQ-7 CO events over USB Serial -> HMAC-signed HTTPS,
 * AND forwards remote App commands (Arm/Disarm, CO Threshold, Ring/Silence Siren) back to Arduino.
 *
 * Usage:
 *   1. Physical Arduino Uno/Nano over USB:
 *        node arduino/serial_bridge.mjs --port /dev/cu.usbmodem1101
 *   2. Bench simulation without physical hardware:
 *        node arduino/serial_bridge.mjs --simulate
 *        node arduino/serial_bridge.mjs --simulate-door entered
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import readline from 'node:readline';

const args = process.argv.slice(2);
function getArg(flag, fallback) {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}

const BASE_URL = getArg('--url', process.env.BATHSAFE_API_URL ?? 'http://localhost:4000').replace(/\/+$/, '');
const DEVICE_ID = getArg('--device-id', process.env.BATHSAFE_DEVICE_ID ?? 'bathsafe-arduino-01');
const DEVICE_SECRET = getArg('--secret', process.env.BATHSAFE_DEVICE_SECRET ?? 'bathsafe-arduino-demo-secret-2026');
const SERIAL_PORT = getArg('--port', process.env.ARDUINO_PORT ?? '');
const SIMULATE_CO = args.includes('--simulate');
const SIMULATE_DOOR = getArg('--simulate-door', '');

async function signedPost(routePath, payload) {
  const timestampSec = Math.floor(Date.now() / 1000);
  const rawBody = JSON.stringify({ deviceId: DEVICE_ID, ...payload });
  const signature = crypto
    .createHmac('sha256', DEVICE_SECRET)
    .update(`${DEVICE_ID}:${timestampSec}:${rawBody}`, 'utf8')
    .digest('hex');

  const res = await fetch(`${BASE_URL}${routePath}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Device-Id': DEVICE_ID,
      'X-Timestamp': String(timestampSec),
      'X-Signature': signature,
    },
    body: rawBody,
  });

  const json = await res.json().catch(() => ({}));
  console.log(`[Bridge] ${res.status} ${routePath} ->`, json);
  return json;
}

if (SIMULATE_CO) {
  await signedPost('/api/co-alarm/device', {
    ppmReading: 215,
    triggerSource: 'test_button',
    simulated: true,
  });
  process.exit(0);
}

if (SIMULATE_DOOR) {
  await signedPost('/api/door-sensor/device', {
    event: SIMULATE_DOOR === 'exited' ? 'exited' : 'entered',
    ppmReading: 6,
    simulated: true,
  });
  process.exit(0);
}

if (!SERIAL_PORT) {
  console.error('Provide --port /dev/cu.usb... or use --simulate / --simulate-door entered');
  process.exit(1);
}

console.log(`[Bridge] Connecting bidirectional stream on ${SERIAL_PORT} <-> ${BASE_URL}`);
const fd = fs.openSync(SERIAL_PORT, 'r+');
const readStream = fs.createReadStream(null, { fd, encoding: 'utf8', autoClose: false });
const writeSerial = (line) => fs.write(fd, `${line}\n`, () => {});
const rl = readline.createInterface({ input: readStream });

function forwardConfigToArduino(res) {
  if (!res || !res.ok) return;
  writeSerial(res.doorArmed ? 'ARM_DOOR' : 'DISARM_DOOR');
  if (typeof res.coThresholdPpm === 'number') {
    writeSerial(`THRESHOLD:${res.coThresholdPpm}`);
  }
  if (res.command === 'test_siren') writeSerial('TEST_SIREN');
  if (res.command === 'silence_siren') writeSerial('SILENCE_SIREN');
  if (res.command === 'reset_alarm') writeSerial('RESET_ALARM');
}

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed.startsWith('{')) return;
  try {
    const evt = JSON.parse(trimmed);
    if (evt.event === 'co_alarm') {
      await signedPost('/api/co-alarm/device', {
        ppmReading: Number(evt.ppm ?? 210),
        triggerSource: evt.source ?? 'test_button',
        simulated: true,
      });
    } else if (evt.event === 'door') {
      const res = await signedPost('/api/door-sensor/device', {
        event: evt.state === 'exited' ? 'exited' : 'entered',
        ppmReading: Number(evt.ppm ?? 6),
        simulated: false,
      });
      forwardConfigToArduino(res);
    } else if (evt.event === 'telemetry') {
      const res = await signedPost('/api/devices/heartbeat', {
        ppmReading: Number(evt.ppm ?? 6),
        doorState: evt.doorState === 'open' ? 'open' : 'closed',
      });
      forwardConfigToArduino(res);
    }
  } catch (err) {
    console.error('[Bridge] Failed to handle serial message:', trimmed, err);
  }
});
