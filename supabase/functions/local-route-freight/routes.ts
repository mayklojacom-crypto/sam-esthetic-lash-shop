// IBGE CNEFE 2022 + © OpenStreetMap contributors, ODbL 1.0. See scripts/freight-map.py.
import raw from './cep.json' with { type: 'json' };

const routes: Record<string, (string | number)[]> = raw;
const towns: Record<string, string> = { '5201405': 'Aparecida de Goiânia', '5208707': 'Goiânia' };

export function routeForCep(cep: string) {
  if (!/^\d{8}$/.test(cep)) return null;
  const entry = routes[cep];
  if (!entry) return null;
  const [ibge, distanceMeters] = entry;
  if (typeof ibge !== 'string' || !towns[ibge] || typeof distanceMeters !== 'number' ||
      !Number.isInteger(distanceMeters) || distanceMeters < 0 || distanceMeters > 100000) return null;
  return { city: towns[ibge], ibge, distanceMeters };
}
