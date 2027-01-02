//tekst u iznos (broj) ili vraca null ako nije ispravan, 2,50 i 2.50->2.5, 1.200->1200, 1.200,50->1200.5, 12,345->null
export function procitajIznos(tekst) {
  if (tekst === null || tekst === undefined) return null
  let t = String(tekst).trim().replace(/\s/g, '').replace(/€|eur(a)?$/i, '')
  if (!t) return null

  const imaZarez = t.includes(',')
  const imaTocku = t.includes('.')

  if (imaZarez && imaTocku) {
    // Zadnji znak je decimalni, drugi je za tisuće
    const decimalni = t.lastIndexOf(',') > t.lastIndexOf('.') ? ',' : '.'
    const tisuce = decimalni === ',' ? '.' : ','
    t = t.split(tisuce).join('').replace(decimalni, '.')
  } else if (imaZarez || imaTocku) {
    const dijelovi = t.split(imaZarez ? ',' : '.')
    if (dijelovi.length === 2 && dijelovi[1].length <= 2) {
      t = dijelovi.join('.') // decimale: 2,5 ili 2,50
    } else if (dijelovi.slice(1).every((d) => d.length === 3)) {
      t = dijelovi.join('') // tisuće: 1.200 ili 1.200.000
    } else {
      return null
    }
  }
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
  return Number(t)
}