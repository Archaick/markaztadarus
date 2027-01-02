/**
 * Places per Indonesian province, `{ [province]: { programs, locations: [{ city, institution }] } }`.
 * Keys match the PROVINSI names in indonesia-provinces.topo.json. There is no built-in list any
 * more (owner, 2 Jan 2027): what shows comes from the schools of the three apps (see
 * Global/schoolMap.js), and the admins' own list stays empty once they empty it.
 */

export const programCount = (province) =>
  Number(province?.programs) || province?.locations?.length || 0;

// Active provinces as [{ name, ...data, programs }], most programs first.
export const provinceList = (provinces = {}) =>
  Object.entries(provinces)
    .map(([name, data]) => ({ name, ...data, programs: programCount(data) }))
    .sort((a, b) => b.programs - a.programs || a.name.localeCompare(b.name));

export const provinceTotals = (provinces = {}) => {
  const list = provinceList(provinces);
  return {
    provinces: list.length,
    locations: list.reduce((sum, p) => sum + p.programs, 0),
    islands: new Set(list.map((p) => p.island).filter(Boolean)).size,
    maxPrograms: Math.max(1, ...list.map((p) => p.programs)),
  };
};

/**
 * Get display name for a province (some provinces have alternate display names or formatting).
 */
export const getDisplayName = (name, provinces = {}) => provinces[name]?.displayName || name;
