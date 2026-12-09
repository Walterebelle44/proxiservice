import { describe, expect, it } from 'vitest'
import { COUNTRIES, cityOptions } from './countries'

describe('COUNTRIES', () => {
  it('couvre le monde entier avec des noms français triés', () => {
    expect(COUNTRIES.length).toBeGreaterThan(190)
    expect(COUNTRIES).toContain('Cameroun')
    expect(COUNTRIES).toContain('France')
    expect(COUNTRIES).toContain('Japon')
    const sorted = [...COUNTRIES].sort((a, b) => a.localeCompare(b, 'fr'))
    expect(COUNTRIES).toEqual(sorted)
  })
})

describe('cityOptions', () => {
  const zones = [
    { city: 'Douala', district: 'Akwa', country: 'Cameroun' },
    { city: 'Douala', district: 'Bonanjo', country: 'Cameroun' },
    { city: 'Paris', district: '18e', country: 'France' },
    { city: 'Paris', district: 'Centre', country: 'États-Unis' },
  ]

  it('déduplique les villes et conserve la casse', () => {
    const options = cityOptions(zones)
    expect(options).toHaveLength(2)
    expect(options.map((o) => o.value)).toEqual(['Douala', 'Paris'])
  })

  it('suffixe le pays quand une ville existe dans plusieurs pays', () => {
    const paris = cityOptions(zones).find((o) => o.value === 'Paris')
    expect(paris.label).toContain('France')
    expect(paris.label).toContain('États-Unis')
    const douala = cityOptions(zones).find((o) => o.value === 'Douala')
    expect(douala.label).toBe('Douala')
  })

  it('gère une liste vide', () => {
    expect(cityOptions([])).toEqual([])
  })
})
