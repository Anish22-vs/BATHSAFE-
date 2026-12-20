import { useState } from 'react';
import { api } from '../api';
import type { DeviceInfo } from '../types';

export function HubSharing({ devices, refresh }: { devices: DeviceInfo[]; refresh: () => Promise<void> }) {
  const linked = devices.find(d => d.sharing);
  const hubs = devices.filter(d => d.deviceId !== 'bathsafe-arduino-01' && d.sharing !== 'member');
  const [selected, select] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [issued, setIssued] = useState<{ code: string; expires: number }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const deviceId = selected || linked?.deviceId || hubs[0]?.deviceId;
  const active = linked?.sharing === 'member' || linked?.sharing === 'owner';

  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
      setCode('');
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="card" style={{ minWidth: 0, display: 'grid', gap: 12 }}>
    <div className="eyebrow">Household access</div>
    <h2 style={{ margin: 0 }}>{active ? 'Shared hub · ' + linked?.label : 'Share a sensor hub'}</h2>
    <p>Both people can see room readings and new events, including entry and exit. Contacts stay private.
      Entry starts 15 minutes for the owner. Members must start their own timer first to use their contacts. A clean exit stops the timer.</p>
    {!active && hubs.length > 0 && <form style={{ display: 'grid', gap: 8 }} onSubmit={e => {
      e.preventDefault();
      void perform(async () => setIssued(await api.inviteHub(deviceId, email.trim())));
    }}>
      <label>Hub to share
        <select className="input" value={deviceId} onChange={e => select(e.target.value)}>
          {hubs.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label} · {d.deviceId}</option>)}
        </select>
      </label>
      <label>Recipient’s sign-in email
        <input className="input" required type="email" value={email} onChange={e => setEmail(e.target.value)} />
      </label>
      <button disabled={busy} className="btn btn-primary">{linked ? 'Replace invitation' : 'Create invitation'}</button>
    </form>}
    {issued && !active && <label>Send this code privately. It expires at {new Date(issued.expires).toLocaleTimeString()}.
      <input className="input" readOnly value={issued.code} onFocus={e => e.target.select()} />
    </label>}
    {linked ? <button className="btn btn-outline" disabled={busy} onClick={() => {
      if (window.confirm('End access now? Any running timer continues independently.')) {
        void perform(async () => { await api.leaveHub(); setIssued(undefined); });
      }
    }}>{linked.sharing === 'pending' ? 'Cancel invitation' : linked.sharing === 'owner' ? 'Stop sharing' : 'Leave shared hub'}</button>
      : <form style={{ display: 'grid', gap: 8 }} onSubmit={e => {
        e.preventDefault();
        void perform(async () => { await api.joinHub(code.trim()); setIssued(undefined); });
      }}>
        <label>Have an invitation? Paste the one-time code
          <input className="input" required autoComplete="off" value={code} onChange={e => setCode(e.target.value)} />
        </label>
        <button disabled={busy} className="btn btn-outline">Join shared hub</button>
      </form>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

export function SharedReadings({ device: d }: { device: DeviceInfo }) {
  return <section>
    <h3>{d.label} · Read only</h3>
    <p>{d.lastSeenAt ? 'Last update ' + new Date(d.lastSeenAt).toLocaleString() : 'Waiting for the first reading'}</p>
    <p>Temperature {d.pi?.temperatureC ?? '—'} °C · Humidity {d.pi?.humidityPct ?? '—'}% · Distance {d.pi?.distanceCm ?? '—'} cm</p>
    <p>CO is simulated. Sound events indicate a threshold crossing.</p>
    {d.pi?.events.map(e => <div key={e.id}>{new Date(e.at).toLocaleTimeString()} · {e.message}</div>)}
  </section>;
}
