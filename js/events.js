// One synchronous bus per office. A subscription group has a single teardown.
export function createEvents() {
  const listeners = new Map();
  return {
    on(handlers) {
      const entries = Object.entries(handlers);
      for (const [name, fn] of entries) {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name).add(fn);
      }
      return () => {
        for (const [name, fn] of entries) {
          const group = listeners.get(name);
          group?.delete(fn);
          if (!group?.size) listeners.delete(name);
        }
      };
    },
    emit(name, value) {
      listeners.get(name)?.forEach(fn => fn(value));
    },
  };
}
