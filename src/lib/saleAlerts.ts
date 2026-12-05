export interface SaleAlert { id: string; total: number; source_order_id?: string | null }

/** Only server-returned sales are accepted, and each sale alerts once per open panel. */
export function unseenSales(sales: SaleAlert[], seen: Set<string>): SaleAlert[] {
  return sales.filter(sale => {
    if (seen.has(sale.id)) return false;
    seen.add(sale.id);
    return true;
  });
}

export function playSaleSound(context: AudioContext) {
  if (context.state !== 'running') return false;
  [880, 1174.66].forEach((frequency, index) => {
    const start = context.currentTime + index * 0.18;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.2, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
    oscillator.connect(gain); gain.connect(context.destination);
    oscillator.start(start); oscillator.stop(start + 0.6);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  });
  return true;
}