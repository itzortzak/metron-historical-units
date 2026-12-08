/** Greek-first decimal parsing with validated thousands grouping and scientific notation.
 * A single comma is decimal; Greek dot groups are thousands except in exponent notation.
 * @param {string} raw
 * @returns {number | null}
 */
export function parseLocalizedNumber(raw) {
  let s=raw.trim().replace(/\u2212/g,"-").replace(/[\u00a0\u202f]/g," ");
  s=s.replace(/^([+-]) +/,"$1");
  if(!s)return null;
  const match=s.match(/^([+-]?)([0-9., ]+)([eE][+-]?\d+)?$/);
  if(!match)return null;
  const [,sign,mantissa,exponent=""]=match;
  let m=mantissa;
  const grouped=(x,sep)=>new RegExp("^[0-9]{1,3}(?:"+ (sep==="."?"\\.":sep) +"[0-9]{3})+$").test(x);
  if(m.includes(" ")){
    const parts=m.split(/[.,]/);
    if(parts.length>2||!grouped(parts[0]," ")||(parts.length===2&&!/^\d+$/.test(parts[1])))return null;
    m=m.replace(/ /g,"");
    if(parts.length===2)m=parts[0].replace(/ /g,"")+"."+parts[1];
  }else if(m.includes(",")&&m.includes(".")){
    const decimal=m.lastIndexOf(",")>m.lastIndexOf(".")?",":".";
    const sep=decimal===","?".":",";
    const parts=m.split(decimal);
    if(parts.length!==2||!grouped(parts[0],sep)||!/^\d+$/.test(parts[1]))return null;
    m=parts[0].split(sep).join("")+"."+parts[1];
  }else if(m.includes(",")){
    if(grouped(m,",")&&m.split(",").length>2)m=m.replace(/,/g,"");
    else if(/^(?:\d+,\d*|,\d+)$/.test(m))m=m.replace(",",".");
    else return null;
  }else if(m.includes(".")){
    if(!exponent&&/^[1-9]\d{0,2}(?:\.\d{3})+$/.test(m))m=m.replace(/\./g,"");
    else if(!/^(?:\d+\.\d*|\.\d+)$/.test(m))return null;
  }
  if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(m))return null;
  const n=Number(sign+m+exponent);
  return Number.isFinite(n)&&!(n===0&&/[1-9]/.test(m))?n:null;
}

/** Convert within one dimension, rejecting overflow and underflow.
 * @param {number | null} value
 * @param {number} fromBase
 * @param {number} toBase
 * @returns {number | null}
 */
export function convertQuantity(value, fromBase, toBase) {
  if (value === null || !Number.isFinite(value) || !Number.isFinite(fromBase) ||
      !Number.isFinite(toBase) || fromBase <= 0 || toBase <= 0) return null;
  const result = value * (fromBase / toBase);
  return Number.isFinite(result) && !(value !== 0 && result === 0) ? result : null;
}

/** Normalize Greek accents, breathings and final sigma for catalog search.
 * @param {string} value
 */
export function normalizeSearch(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("el").replace(/ς/g, "σ");
}
