/** Numerical compatibility only, not attribution of historic standards.
 * @param {number} lengthM
 * @param {number} footM
 * @param {number} subdivisions
 * @param {number} toleranceM
 */
export function analyseDimension(lengthM, footM, subdivisions, toleranceM) {
  if (!Number.isFinite(lengthM) || lengthM <= 0 ||
      !Number.isFinite(footM) || footM <= 0 ||
      ![1,2,4,8,16].includes(subdivisions) ||
      !Number.isFinite(toleranceM) || toleranceM < 0) return null;
  const units = lengthM / footM;
  const steps = units * subdivisions;
  if (!Number.isFinite(steps) || steps > Number.MAX_SAFE_INTEGER / 2) return null;
  const ticks = Math.max(1, Math.round(steps));
  const nearest = ticks / subdivisions;
  const reconstructedM = nearest * footM;
  const signedM = lengthM - reconstructedM;
  const absoluteM = Math.abs(signedM);
  const relativePercent = absoluteM / lengthM * 100;
  if (![reconstructedM,signedM,absoluteM,relativePercent].every(Number.isFinite)) return null;
  const epsilon = 8 * Number.EPSILON * Math.max(lengthM,reconstructedM);
  return { units, nearest, reconstructedM, signedM, absoluteM, relativePercent,
    compatible: absoluteM <= toleranceM + epsilon };
}

/** @param {number[]} lengthsM @param {number} footM @param {number} subdivisions @param {number} toleranceM */
export function analyseSeries(lengthsM, footM, subdivisions, toleranceM) {
  if (!lengthsM.length || lengthsM.length > 100) return null;
  const dimensions = [];
  for (const length of lengthsM) {
    const result = analyseDimension(length,footM,subdivisions,toleranceM);
    if (!result) return null;
    dimensions.push(result);
  }
  const maxAbsoluteM = Math.max(...dimensions.map(d=>d.absoluteM));
  const rmsM = maxAbsoluteM === 0 ? 0 : maxAbsoluteM * Math.sqrt(dimensions.reduce((sum,d)=>sum+(d.absoluteM/maxAbsoluteM)**2,0)/dimensions.length);
  return { dimensions, rmsM, maxAbsoluteM, compatibleCount:dimensions.filter(d=>d.compatible).length };
}
