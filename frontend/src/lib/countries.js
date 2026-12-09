// Liste mondiale des pays en français, dérivée des codes ISO 3166-1 via l'API Intl du navigateur.
const REGION_CODES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')

const display = typeof Intl !== 'undefined' && Intl.DisplayNames ? new Intl.DisplayNames(['fr'], { type: 'region' }) : null

export const COUNTRIES = REGION_CODES
  .map((code) => display?.of(code))
  .filter((name) => name && name.length > 2)
  .sort((a, b) => a.localeCompare(b, 'fr'))

// Options de filtres « ville » : suffixe le pays quand le même nom de ville existe dans plusieurs pays.
export function cityOptions(zones) {
  const byCity = new Map()
  for (const zone of zones) {
    const key = zone.city.trim().toLowerCase()
    const entry = byCity.get(key) || { label: zone.city.trim(), countries: new Set() }
    if (zone.country) entry.countries.add(zone.country)
    byCity.set(key, entry)
  }
  return [...byCity.values()]
    .map(({ label, countries }) => (countries.size > 1 ? { value: label, label: `${label} (${[...countries].join(' / ')})` } : { value: label, label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'fr'))
}
