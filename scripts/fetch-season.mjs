#!/usr/bin/env node
/**
 * Driver Battle — Jolpica F1 Snapshot Generator
 *
 * Fetches Formula 1 season data from the community-maintained, unofficial
 * Jolpica F1 API (Ergast-compatible) and writes normalized JSON snapshots to
 * src/data/snapshots/<season>.json.
 *
 * Usage:
 *   node scripts/fetch-season.mjs 2024
 *   node scripts/fetch-season.mjs 2024 2025
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_URL = 'https://api.jolpi.ca/ergast/f1';
const USER_AGENT = 'DriverBattle/0.1.0 (non-commercial F1 comparison app; Jolpica snapshot builder)';
const PAGE_LIMIT = 100;
const REQUEST_DELAY_MS = 450;
const MAX_RETRIES = 4;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.resolve(__dirname, '../src/data/snapshots');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let lastRequestAt = 0;

async function fetchJson(url) {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    const elapsed = Date.now() - lastRequestAt;
    if (elapsed < REQUEST_DELAY_MS) {
      await sleep(REQUEST_DELAY_MS - elapsed);
    }

    lastRequestAt = Date.now();
    let response;
    try {
      response = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
      });
    } catch (err) {
      if (attempt === MAX_RETRIES) throw err;
      const waitMs = REQUEST_DELAY_MS * Math.pow(2, attempt);
      console.warn(`  [retry ${attempt}/${MAX_RETRIES}] Network error on ${url}: ${err.message}. Waiting ${waitMs}ms...`);
      await sleep(waitMs);
      continue;
    }

    if (response.status === 429 || (response.status >= 500 && response.status < 600)) {
      if (attempt === MAX_RETRIES) {
        throw new Error(`HTTP ${response.status} after ${MAX_RETRIES} attempts for ${url}`);
      }
      const retryAfterHeader = response.headers.get('retry-after');
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
      const waitMs = Number.isFinite(retryAfterSec)
        ? Math.max(retryAfterSec * 1000, REQUEST_DELAY_MS)
        : 1200 * Math.pow(2, attempt - 1);
      console.warn(`  [retry ${attempt}/${MAX_RETRIES}] HTTP ${response.status} on ${url}. Waiting ${waitMs}ms...`);
      await sleep(waitMs);
      continue;
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText} for ${url}`);
    }

    return response.json();
  }

  throw new Error(`Exhausted retries for ${url}`);
}

/**
 * Fetches all pages of a RaceTable endpoint and merges races by `round`.
 */
async function fetchPaginatedRaces(season, resource, arrayKey) {
  const byRound = new Map();
  let offset = 0;
  let total = Infinity;

  while (offset < total) {
    const url = `${BASE_URL}/${season}/${resource}.json?limit=${PAGE_LIMIT}&offset=${offset}`;
    const data = await fetchJson(url);
    const mrData = data?.MRData;
    if (!mrData) {
      throw new Error(`Unexpected response shape from ${url}`);
    }

    total = Number(mrData.total ?? 0);
    const races = mrData.RaceTable?.Races ?? [];
    if (races.length === 0) break;

    for (const race of races) {
      const round = Number(race.round);
      const existing = byRound.get(round);
      const items = Array.isArray(race[arrayKey]) ? race[arrayKey] : [];
      if (existing) {
        existing[arrayKey] = [...existing[arrayKey], ...items];
      } else {
        byRound.set(round, { ...race, [arrayKey]: [...items] });
      }
    }

    offset += PAGE_LIMIT;
  }

  return Array.from(byRound.values()).sort((a, b) => Number(a.round) - Number(b.round));
}

async function fetchPaginatedStandings(season) {
  const standings = [];
  let offset = 0;
  let total = Infinity;

  while (offset < total) {
    const url = `${BASE_URL}/${season}/driverstandings.json?limit=${PAGE_LIMIT}&offset=${offset}`;
    const data = await fetchJson(url);
    const mrData = data?.MRData;
    if (!mrData) {
      throw new Error(`Unexpected standings response shape from ${url}`);
    }

    total = Number(mrData.total ?? 0);
    const lists = mrData.StandingsTable?.StandingsLists ?? [];
    const entries = lists[0]?.DriverStandings ?? [];
    if (entries.length === 0) break;

    standings.push(...entries);
    offset += PAGE_LIMIT;
  }

  return standings;
}

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function cleanString(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseLapTimeToMs(lapTime) {
  const str = cleanString(lapTime);
  if (!str) return null;

  const colonMatch = /^(\d+):(\d{1,2})\.(\d{1,3})$/.exec(str);
  if (colonMatch) {
    const minutes = Number(colonMatch[1]);
    const seconds = Number(colonMatch[2]);
    const ms = Number(colonMatch[3].padEnd(3, '0'));
    if (seconds >= 60) return null;
    return minutes * 60_000 + seconds * 1_000 + ms;
  }

  const secondsMatch = /^(\d{1,2})\.(\d{1,3})$/.exec(str);
  if (secondsMatch) {
    const seconds = Number(secondsMatch[1]);
    const ms = Number(secondsMatch[2].padEnd(3, '0'));
    return seconds * 1_000 + ms;
  }

  return null;
}

function classifyRaceStatus(positionText, statusText) {
  const pos = (positionText ?? '').trim().toUpperCase();
  const status = (statusText ?? '').trim().toLowerCase();

  if (pos === 'D') return 'dsq';
  if (pos === 'W') return 'wd';
  if (pos === 'F') return 'dnq';
  if (pos === 'N') return 'dnf';

  if (status.includes('disqualif')) return 'dsq';
  if (status.includes('withdrew') || status.includes('withdrawn')) return 'wd';
  if (status.includes('did not start')) return 'dns';
  if (status.includes('did not qualify') || status.includes('did not prequalify')) {
    return 'dnq';
  }

  if (/^\d+$/.test(pos)) {
    if (status === 'finished') return 'finished';
    if (status.startsWith('+') || status.includes('lap')) return 'lapped';
    return 'classified';
  }

  if (pos === 'R') {
    if (status.includes('did not start')) return 'dns';
    return 'dnf';
  }

  return 'dnf';
}

function pickBestQualifyingTimeMs(q1, q2, q3) {
  const times = [parseLapTimeToMs(q1), parseLapTimeToMs(q2), parseLapTimeToMs(q3)].filter(
    (t) => typeof t === 'number'
  );
  if (times.length === 0) return null;
  return Math.min(...times);
}

function registerDriver(driverMap, driverObj, constructorObj, seasonNumber) {
  if (!driverObj?.driverId) return;
  const driverId = driverObj.driverId;

  let record = driverMap.get(driverId);
  if (!record) {
    record = {
      driver: {
        id: driverId,
        code: cleanString(driverObj.code),
        firstName: driverObj.givenName ?? '',
        lastName: driverObj.familyName ?? '',
        permanentNumber: toFiniteNumber(driverObj.permanentNumber),
        nationality: cleanString(driverObj.nationality),
        photoUrl: null, // Jolpica does not host official driver portraits
      },
      seasonNumbersSet: new Set(),
      teamsMap: new Map(),
      roundsSet: new Set(),
    };
    driverMap.set(driverId, record);
  }

  const carNumber = toFiniteNumber(seasonNumber);
  if (carNumber !== null) {
    record.seasonNumbersSet.add(carNumber);
  }

  if (constructorObj?.constructorId) {
    record.teamsMap.set(constructorObj.constructorId, {
      id: constructorObj.constructorId,
      name: constructorObj.name ?? constructorObj.constructorId,
    });
  }
}

async function buildSeasonSnapshot(season) {
  console.log(`\nFetching ${season} season from Jolpica F1 API...`);

  const scheduleData = await fetchJson(`${BASE_URL}/${season}.json?limit=${PAGE_LIMIT}`);
  const scheduleRaces = scheduleData?.MRData?.RaceTable?.Races ?? [];
  if (scheduleRaces.length === 0) {
    throw new Error(`No scheduled races found for season ${season}`);
  }
  console.log(`  Schedule: ${scheduleRaces.length} rounds`);

  const resultRaces = await fetchPaginatedRaces(season, 'results', 'Results');
  console.log(`  Race results: ${resultRaces.length} completed rounds`);

  const qualifyingRaces = await fetchPaginatedRaces(season, 'qualifying', 'QualifyingResults');
  console.log(`  Qualifying: ${qualifyingRaces.length} completed rounds`);

  let sprintRaces = [];
  try {
    sprintRaces = await fetchPaginatedRaces(season, 'sprint', 'SprintResults');
    console.log(`  Sprint results: ${sprintRaces.length} sprint rounds`);
  } catch (err) {
    console.warn(`  Sprint results unavailable for ${season}: ${err.message}`);
  }

  let rawStandings = [];
  try {
    rawStandings = await fetchPaginatedStandings(season);
    console.log(`  Standings: ${rawStandings.length} driver entries`);
  } catch (err) {
    console.warn(`  Standings unavailable for ${season}: ${err.message}`);
  }

  const resultsByRound = new Map(resultRaces.map((r) => [Number(r.round), r]));
  const qualifyingByRound = new Map(qualifyingRaces.map((r) => [Number(r.round), r]));
  const sprintByRound = new Map(sprintRaces.map((r) => [Number(r.round), r]));

  const driverMap = new Map();
  let roundsWithFastestLapData = 0;

  const weekends = scheduleRaces
    .map((sched) => {
      const round = Number(sched.round);
      const resRace = resultsByRound.get(round);
      const qualRace = qualifyingByRound.get(round);
      const sprintRace = sprintByRound.get(round);

      const sprintPointsByDriver = new Map();
      if (sprintRace?.SprintResults) {
        for (const s of sprintRace.SprintResults) {
          const id = s.Driver?.driverId;
          if (!id) continue;
          const pts = toFiniteNumber(s.points);
          if (pts !== null) {
            sprintPointsByDriver.set(id, pts);
          }
          registerDriver(driverMap, s.Driver, s.Constructor, s.number);
        }
      }

      const rawQualifyingResults = qualRace?.QualifyingResults ?? [];
      const roundHasAnyQualifyingTime = rawQualifyingResults.some(
        (q) => pickBestQualifyingTimeMs(cleanString(q.Q1), cleanString(q.Q2), cleanString(q.Q3)) !== null
      );

      const qualifying = rawQualifyingResults.map((q) => {
        const driverId = q.Driver?.driverId ?? '';
        const constructorId = q.Constructor?.constructorId ?? '';
        registerDriver(driverMap, q.Driver, q.Constructor, q.number);
        driverMap.get(driverId)?.roundsSet.add(round);

        const q1 = cleanString(q.Q1);
        const q2 = cleanString(q.Q2);
        const q3 = cleanString(q.Q3);
        const bestTimeMs = pickBestQualifyingTimeMs(q1, q2, q3);
        const classificationPosition = toFiniteNumber(q.position);
        const hasAnyTime = bestTimeMs !== null;

        return {
          driverId,
          constructorId,
          round,
          participated: true,
          classificationPosition,
          q1,
          q2,
          q3,
          bestTimeMs,
          statusNote: hasAnyTime
            ? null
            : roundHasAnyQualifyingTime
              ? 'No qualifying time recorded'
              : 'Qualifying lap time unavailable (incomplete source coverage)',
        };
      });

      const rawRaceResults = resRace?.Results ?? [];
      const roundHasAnyFastestLap = rawRaceResults.some((r) => r.FastestLap?.rank != null);
      if (roundHasAnyFastestLap) {
        roundsWithFastestLapData += 1;
      }

      const race = rawRaceResults.map((r) => {
        const driverId = r.Driver?.driverId ?? '';
        const constructorId = r.Constructor?.constructorId ?? '';
        registerDriver(driverMap, r.Driver, r.Constructor, r.number);
        driverMap.get(driverId)?.roundsSet.add(round);

        const positionText = String(r.positionText ?? '').trim();
        const statusText = String(r.status ?? '').trim();
        const status = classifyRaceStatus(positionText, statusText);
        const isNumericPos = /^\d+$/.test(positionText);
        const finishPosition = isNumericPos ? Number(positionText) : null;
        const positionOrder = toFiniteNumber(r.position);

        const fastestLapRank = toFiniteNumber(r.FastestLap?.rank);
        const fastestLapTime = cleanString(r.FastestLap?.Time?.time);
        const hasFastestLap =
          fastestLapRank !== null
            ? fastestLapRank === 1
            : roundHasAnyFastestLap
              ? false
              : null;

        const sprintPoints = sprintRace
          ? (sprintPointsByDriver.has(driverId) ? sprintPointsByDriver.get(driverId) : null)
          : null;

        return {
          driverId,
          constructorId,
          round,
          status,
          statusText,
          positionText,
          finishPosition,
          positionOrder,
          gridPosition: toFiniteNumber(r.grid),
          lapsCompleted: toFiniteNumber(r.laps),
          points: toFiniteNumber(r.points),
          sprintPoints,
          hasFastestLap,
          fastestLapTime,
          fastestLapRank,
        };
      });

      return {
        round,
        raceName: sched.raceName ?? `Round ${round}`,
        circuitName: sched.Circuit?.circuitName ?? 'Unknown circuit',
        locality: sched.Circuit?.Location?.locality ?? '',
        country: sched.Circuit?.Location?.country ?? '',
        date: sched.date ?? '',
        hasSprint: Boolean(sched.Sprint) || Boolean(sprintRace),
        qualifyingCompleted: qualifying.length > 0,
        raceCompleted: race.length > 0,
        qualifying,
        race,
      };
    })
    .sort((a, b) => a.round - b.round);

  const standings = rawStandings.map((entry) => ({
    driverId: entry.Driver?.driverId ?? '',
    position: toFiniteNumber(entry.position),
    positionText: String(entry.positionText ?? '').trim(),
    officialPoints: toFiniteNumber(entry.points),
    officialWins: toFiniteNumber(entry.wins),
    constructorIds: Array.isArray(entry.Constructors)
      ? entry.Constructors.map((c) => c.constructorId).filter(Boolean)
      : [],
  }));

  // Compute total points (GP + Sprint) per driver to reconcile against official standings
  const computedPointsByDriver = new Map();
  for (const weekend of weekends) {
    for (const r of weekend.race) {
      const prev = computedPointsByDriver.get(r.driverId) ?? 0;
      const gp = r.points ?? 0;
      computedPointsByDriver.set(r.driverId, prev + gp);
    }
    const sprintRace = sprintByRound.get(weekend.round);
    if (sprintRace?.SprintResults) {
      for (const s of sprintRace.SprintResults) {
        const id = s.Driver?.driverId;
        if (!id) continue;
        const pts = toFiniteNumber(s.points) ?? 0;
        const prev = computedPointsByDriver.get(id) ?? 0;
        computedPointsByDriver.set(id, prev + pts);
      }
    }
  }

  let reconciliation = null;
  if (standings.length > 0) {
    const mismatches = [];
    let checkedDrivers = 0;
    let matchedDrivers = 0;

    for (const s of standings) {
      if (!s.driverId || s.officialPoints === null) continue;
      checkedDrivers += 1;
      const computed = Number((computedPointsByDriver.get(s.driverId) ?? 0).toFixed(2));
      const official = Number(s.officialPoints.toFixed(2));
      const delta = Number((computed - official).toFixed(2));
      if (Math.abs(delta) < 0.001) {
        matchedDrivers += 1;
      } else {
        mismatches.push({
          driverId: s.driverId,
          computedTotalPoints: computed,
          officialPoints: official,
          delta,
        });
      }
    }

    reconciliation = { checkedDrivers, matchedDrivers, mismatches };
    console.log(
      `  Reconciliation: ${matchedDrivers}/${checkedDrivers} drivers match official standings` +
        (mismatches.length > 0 ? ` (${mismatches.length} mismatch(es))` : '')
    );
  }

  const drivers = Array.from(driverMap.values())
    .map((rec) => ({
      driver: rec.driver,
      seasonNumbers: Array.from(rec.seasonNumbersSet).sort((a, b) => a - b),
      teams: Array.from(rec.teamsMap.values()),
      roundsEntered: rec.roundsSet.size,
    }))
    .sort((a, b) => a.driver.lastName.localeCompare(b.driver.lastName));

  const completedRounds = weekends.filter((w) => w.raceCompleted).length;
  const completedQualifying = weekends.filter((w) => w.qualifyingCompleted).length;
  const hasFullFastestLaps =
    completedRounds > 0 && roundsWithFastestLapData === completedRounds;

  const isCompleteSeason =
    completedRounds === weekends.length &&
    completedQualifying === weekends.length &&
    standings.length > 0 &&
    (reconciliation?.mismatches.length ?? 0) === 0;

  const notes = [
    'Community-maintained, unofficial data source (Jolpica F1 / Ergast-compatible). Not affiliated with FIA or Formula 1.',
    `Rounds completed: ${completedRounds}/${weekends.length}. Qualifying sessions: ${completedQualifying}/${weekends.length}.`,
    `Fastest-lap telemetry coverage: ${roundsWithFastestLapData}/${completedRounds} completed races.`,
    sprintRaces.length > 0
      ? `Sprint points captured separately across ${sprintRaces.length} sprint weekends and included in total points reconciliation.`
      : 'No sprint results returned for this season.',
    'Pole positions use qualifying classification P1 (not starting grid position).',
    'Driver portraits are not provided by Jolpica (photoUrl is null).',
  ];

  if (reconciliation && reconciliation.mismatches.length > 0) {
    notes.push(
      `Points reconciliation discrepancy detected for ${reconciliation.mismatches.length} driver(s). See reconciliation.mismatches.`
    );
  }

  const snapshot = {
    season,
    meta: {
      providerId: 'jolpica-f1',
      providerName: 'Jolpica F1 API (Ergast-compatible)',
      season,
      verificationStatus: isCompleteSeason ? 'source-backed' : 'partial',
      sourceUrl: `${BASE_URL}/${season}/`,
      fetchedAt: new Date().toISOString(),
      license: 'CC BY-NC-SA 4.0',
      isUnofficialSource: true,
      notes: notes.join(' '),
    },
    capabilities: {
      hasQualifying: completedQualifying > 0,
      hasFastestLaps: hasFullFastestLaps,
      hasSprintPoints: sprintRaces.length > 0,
      hasStandings: standings.length > 0,
    },
    drivers,
    weekends,
    standings,
    reconciliation,
  };

  return snapshot;
}

async function main() {
  const args = process.argv.slice(2);
  const seasons = args.length > 0 ? args.map((arg) => Number(arg)) : [2024, 2025];

  for (const season of seasons) {
    if (!Number.isInteger(season) || season < 1950 || season > 2030) {
      console.error(`Invalid season argument: ${season}`);
      process.exitCode = 1;
      return;
    }
  }

  await mkdir(OUTPUT_DIR, { recursive: true });

  for (const season of seasons) {
    const snapshot = await buildSeasonSnapshot(season);
    const outPath = path.join(OUTPUT_DIR, `${season}.json`);
    await writeFile(outPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
    console.log(
      `  Saved ${outPath} (status: ${snapshot.meta.verificationStatus}, drivers: ${snapshot.drivers.length}, rounds: ${snapshot.weekends.length})`
    );
  }
}

main().catch((err) => {
  console.error('Snapshot fetch failed:', err);
  process.exitCode = 1;
});
