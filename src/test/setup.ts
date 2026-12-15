import { beforeEach } from 'vitest';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  key(index: number) {
    return Array.from(this.data.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, String(value));
  }
}

const tieneDom = typeof (globalThis as any).document?.createElement === 'function';

if (!tieneDom) {
  const storage = new MemoryStorage();
  (globalThis as any).localStorage = storage;
  (globalThis as any).window = globalThis;
  (globalThis as any).location = {
    search: '',
    hash: '',
    pathname: '/',
    href: 'http://localhost/',
    origin: 'http://localhost',
    assign() {},
    replace() {},
  };
  (globalThis as any).document = {
    addEventListener() {},
    removeEventListener() {},
    visibilityState: 'visible',
    querySelectorAll: () => [],
    documentElement: {
      classList: { add() {}, remove() {}, contains: () => false },
      getAttribute: () => null,
      setAttribute() {},
      removeAttribute() {},
    },
    head: { appendChild() {} },
  };
}

// Ionic consulta matchMedia al inicializarse; jsdom no lo implementa.
if (typeof (globalThis as any).window?.matchMedia !== 'function') {
  (globalThis as any).window.matchMedia = () => ({
    matches: false,
    media: '',
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  });
}

beforeEach(() => {
  localStorage.clear();
});
