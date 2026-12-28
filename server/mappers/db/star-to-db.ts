import type { NewCatalogObject, NewStar } from '~~/shared/types/db'
import { estimateStarMassSolar, estimateStarRadiusSolar, estimateStarTemperatureK } from '~~/shared/utils/astronomy'
import { reserveUniqueSlug, slugify } from '~~/shared/utils/string'

import { Readable } from 'node:stream'
import { parse } from 'csv-parse'

// TODO relire

export type MappedStar = {
  object: NewCatalogObject
  star: Omit<NewStar, 'objectId'>
}

const STAR_CSV_COLUMNS = {
  hygId: 'id',
  proper: 'proper',
  hip: 'hip',
  hd: 'hd',
  hr: 'hr',
  gliese: 'gl',
  spectralType: 'spect',
  colorIndexBv: 'ci',
  luminositySolar: 'lum',
  distancePc: 'dist',
  bayer: 'bayer',
  flamsteed: 'flam',
  constellation: 'con',
  raDeg: 'ra',
  decDeg: 'dec',
  pmRaMasYr: 'pmra',
  pmDecMasYr: 'pmdec',
  radialVelocityKmS: 'rv',
  apparentMag: 'mag',
  absoluteMag: 'absmag',
  variableDesignation: 'var',
  varMinMag: 'var_min',
  varMaxMag: 'var_max'
} as const

export function countStarsCsvRows(csv: string): number {
  return Math.max(csv.split(/\r?\n/).filter(line => line.trim() !== '').length - 1, 0)
}

function parseOptionalNumber(value: string): number | null {
  if (value.trim() === '') {
    return null
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function parseRequiredNumber(value: string): number {
  const parsed = parseOptionalNumber(value)

  if (parsed == null) {
    throw new Error(`Invalid numeric value "${value}" in stars.csv`)
  }

  return parsed
}

function parseOptionalInt(value: string): number | null {
  const parsed = parseOptionalNumber(value)
  return parsed == null ? null : Math.trunc(parsed)
}

function parseOptionalText(value: string): string | null {
  return value.trim() === '' ? null : value.trim()
}

function resolveStarIdentity(
  hygId: number,
  proper: string | null,
  hip: number | null,
  hd: number | null,
  hr: number | null,
  gliese: string | null
): { name: string, baseSlug: string } {
  if (proper != null) {
    return { name: proper, baseSlug: slugify(proper) }
  }
  if (hip != null) {
    return { name: `HIP ${hip}`, baseSlug: `hip-${hip}` }
  }
  if (hd != null) {
    return { name: `HD ${hd}`, baseSlug: `hd-${hd}` }
  }
  if (hr != null) {
    return { name: `HR ${hr}`, baseSlug: `hr-${hr}` }
  }
  if (gliese != null) {
    return { name: `Gliese ${gliese}`, baseSlug: slugify(`gliese-${gliese}`) }
  }
  return { name: `HYG ${hygId}`, baseSlug: `hyg-${hygId}` }
}

/**
 * Streams `stars.csv` rows as database rows. Slugs are generated on the fly
 * and reserved against `usedSlugs` to avoid collisions with existing bodies.
 */
function* splitCsvIntoChunks(csv: string, chunkSize = 64 * 1024): Generator<string> {
  for (let index = 0; index < csv.length; index += chunkSize) {
    yield csv.slice(index, index + chunkSize)
  }
}

export async function* mapStarsCsvToDb(csv: string, usedSlugs: Set<string>): AsyncGenerator<MappedStar> {
  const parser = Readable.from(splitCsvIntoChunks(csv)).pipe(parse({
    columns: true,
    skip_empty_lines: true,
    bom: true
  }))

  /**
   * HYG lists the Sun (id 0) first, so its estimated temperature is known
   * before any other star and serves as the Stefan-Boltzmann reference
   * instead of a hardcoded constant.
   */
  let sunTemperatureK: number | null = null

  for await (const rawRecord of parser) {
    const record = rawRecord as Record<string, string>
    const column = (name: string): string => record[name] ?? ''

    const hygId = parseOptionalInt(column(STAR_CSV_COLUMNS.hygId))
    if (hygId == null) {
      continue
    }

    const isSun = hygId === 0
    const proper = parseOptionalText(column(STAR_CSV_COLUMNS.proper))
    const hip = parseOptionalInt(column(STAR_CSV_COLUMNS.hip))
    const hd = parseOptionalInt(column(STAR_CSV_COLUMNS.hd))
    const hr = parseOptionalInt(column(STAR_CSV_COLUMNS.hr))
    const gliese = parseOptionalText(column(STAR_CSV_COLUMNS.gliese))

    const { name, baseSlug } = isSun
      ? { name: 'Sun', baseSlug: 'sun' }
      : resolveStarIdentity(hygId, proper, hip, hd, hr, gliese)

    // Force the 'sun' slug because it's inserted in both solar_system_bodies and stars tables
    const slug = isSun
      ? 'sun'
      : reserveUniqueSlug(baseSlug, usedSlugs, {
          suffix: 'star',
          fallback: 'star'
        })
    const spectralType = parseOptionalText(column(STAR_CSV_COLUMNS.spectralType))
    const colorIndexBv = parseOptionalNumber(column(STAR_CSV_COLUMNS.colorIndexBv))
    const luminositySolar = parseRequiredNumber(column(STAR_CSV_COLUMNS.luminositySolar))
    const temperatureK = estimateStarTemperatureK(colorIndexBv, spectralType)
    const rawDistance = parseOptionalNumber(column(STAR_CSV_COLUMNS.distancePc))

    if (isSun) {
      sunTemperatureK = temperatureK
    }

    yield {
      object: {
        slug,
        name,
        type: 'Star'
      },
      star: {
        hygId,
        hip,
        hd,
        hr,
        gliese,
        bayer: parseOptionalText(column(STAR_CSV_COLUMNS.bayer)),
        flamsteed: parseOptionalInt(column(STAR_CSV_COLUMNS.flamsteed)),
        constellation: parseOptionalText(column(STAR_CSV_COLUMNS.constellation)),
        raDeg: parseRequiredNumber(column(STAR_CSV_COLUMNS.raDeg)),
        decDeg: parseRequiredNumber(column(STAR_CSV_COLUMNS.decDeg)),
        distancePc: rawDistance != null && rawDistance < 100000 ? rawDistance : null,
        pmRaMasYr: parseOptionalNumber(column(STAR_CSV_COLUMNS.pmRaMasYr)),
        pmDecMasYr: parseOptionalNumber(column(STAR_CSV_COLUMNS.pmDecMasYr)),
        radialVelocityKmS: parseOptionalNumber(column(STAR_CSV_COLUMNS.radialVelocityKmS)),
        apparentMag: parseRequiredNumber(column(STAR_CSV_COLUMNS.apparentMag)),
        absoluteMag: parseRequiredNumber(column(STAR_CSV_COLUMNS.absoluteMag)),
        luminositySolar,
        spectralType,
        colorIndexBv,
        temperatureK,
        radiusSolar: estimateStarRadiusSolar(luminositySolar, temperatureK, sunTemperatureK),
        massSolar: estimateStarMassSolar(luminositySolar, spectralType),
        variableDesignation: parseOptionalText(column(STAR_CSV_COLUMNS.variableDesignation)),
        varMinMag: parseOptionalNumber(column(STAR_CSV_COLUMNS.varMinMag)),
        varMaxMag: parseOptionalNumber(column(STAR_CSV_COLUMNS.varMaxMag))
      }
    }
  }
}
