// One message channel per game code. Same tiny interface in both modes:
//   const ch = await openChannel(code, onMessage, onStatus)
//   ch.send(type, payload)
import { CONFIG } from './config.js';

export const MODE = CONFIG.supabaseUrl && CONFIG.supabaseAnonKey ? 'online' : 'local';

let clientPromise = null;
function supabase() {
  clientPromise ||= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
    .then(({ createClient }) => createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
      realtime: { params: { eventsPerSecond: 20 } },
    }));
  return clientPromise;
}

export async function openChannel(code, onMessage, onStatus = () => {}) {
  const name = `kwizlekt-${code}`;

  if (MODE === 'local') {
    const bc = new BroadcastChannel(name);
    bc.onmessage = (e) => onMessage(e.data.type, e.data.payload);
    setTimeout(() => onStatus('SUBSCRIBED'), 0);
    return {
      send: (type, payload) => bc.postMessage({ type, payload }),
      close: () => bc.close(),
    };
  }

  const client = await supabase();
  const ch = client.channel(name, { config: { broadcast: { self: false, ack: false } } });
  ch.on('broadcast', { event: 'msg' }, ({ payload }) => onMessage(payload.type, payload.payload));
  await new Promise((resolve, reject) => {
    let settled = false;
    ch.subscribe((status) => {
      onStatus(status);
      if (settled) return;
      if (status === 'SUBSCRIBED') { settled = true; resolve(); }
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { settled = true; reject(new Error(status)); }
    });
  });
  return {
    send: (type, payload) => ch.send({ type: 'broadcast', event: 'msg', payload: { type, payload } }),
    close: () => client.removeChannel(ch),
  };
}
