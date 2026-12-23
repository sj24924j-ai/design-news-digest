// claude.ai の room 機能の代役。BroadcastChannel で同じブラウザの別タブ（Node なら同じプロセス）とつながる。
export function fakeClaude({ delay = 60 } = {}) {
  const peer = Math.random().toString(36).slice(2, 12);
  const join = async (name) => {
    const bus = new BroadcastChannel(`room/${name}`);
    const listeners = new Set();
    const others = new Map();
    let mine = {};
    let snapshot = [];
    const self = (presence) => ({ peer, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence });
    const changed = () => {
      snapshot = Object.freeze([self(mine), ...others.values()]);
      queueMicrotask(() => listeners.forEach((fn) => fn({ peers: snapshot })));
    };
    const say = (type) => { const m = { type, peer, presence: mine }; setTimeout(() => { try { bus.postMessage(m); } catch { /* 退出後 */ } }, delay); };
    bus.onmessage = ({ data }) => {
      if (data.type === 'left') others.delete(data.peer);
      else others.set(data.peer, { ...self(data.presence), peer: data.peer, isMe: false, sameTab: false });
      if (data.type === 'hello') say('state');
      changed();
    };
    changed();
    say('hello');
    return {
      name,
      peers: () => snapshot,
      onPeers(fn) { listeners.add(fn); changed(); return () => listeners.delete(fn); },
      async presence(patch) {
        const next = { ...mine, ...patch };
        for (const key in next) if (next[key] === null) delete next[key];
        if (new TextEncoder().encode(JSON.stringify(next)).length > 4096) throw Object.assign(new Error('4KB'), { code: 'invalid_argument' });
        mine = next;
        say('state');
        changed();
      },
      async leave() { listeners.clear(); bus.postMessage({ type: 'left', peer }); bus.close(); },
    };
  };
  return { use: async (name) => (name === 'room' ? { join } : null) };
}
