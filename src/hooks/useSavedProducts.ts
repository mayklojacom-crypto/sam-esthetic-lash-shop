import { useSyncExternalStore } from 'react';

const key = 'sam-favoritos-v1';
const event = 'sam-favorites-updated';
function subscribe(update: () => void) {
  window.addEventListener(event, update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener(event, update);
    window.removeEventListener('storage', update);
  };
}
function read() {
  try { return localStorage.getItem(key) || '[]'; } catch { return '[]'; }
}
function ids(raw: string): string[] {
  try {
    const result = JSON.parse(raw);
    return Array.isArray(result) ? result.filter(v => typeof v === 'string') : [];
  } catch { return []; }
}
export function useSavedProducts() {
  const raw = useSyncExternalStore(subscribe, read, () => '[]');
  return ids(raw);
}
export function toggleProduct(id: string) {
  const current = ids(read());
  const next = current.includes(id) ? current.filter(item => item !== id) : [...current, id];
  try {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(event));
    return true;
  } catch { return false; }
}
