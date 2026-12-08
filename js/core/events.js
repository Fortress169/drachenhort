// Minimaler Event-Bus zwischen Logik und Darstellung.
export function createBus() {
  const handlers = new Map();
  return {
    on(type, fn) {
      if (!handlers.has(type)) handlers.set(type, new Set());
      handlers.get(type).add(fn);
      return () => handlers.get(type).delete(fn);
    },
    emit(type, data) {
      handlers.get(type)?.forEach((fn) => fn(data));
      handlers.get('*')?.forEach((fn) => fn(type, data));
    },
  };
}
