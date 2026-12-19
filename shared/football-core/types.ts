// Strict TypeScript Interfaces & Runtime Validators for football-data.org API V4 (Competition: PL)

export interface FootballApiEnvConfig {
  FOOTBALL_DATA_API_KEY?: string;
  ALLOWED_ORIGIN?: string;
  ENVIRONMENT?: string;
}

export interface PremierLeagueTeamRef {
  id: number;
  name: string;
  shortName: string;
  tla: string;
  crest: string;
}

export interface PremierLeagueStandingRow {
  position: number;
  team: PremierLeagueTeamRef;
  playedGames: number;
  form: string | null;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
}

export interface PremierLeagueSeasonWinner {
  id: number;
  name: string;
  shortName: string;
  tla: string;
  crest: string;
  founded?: number | null;
  venue?: string | null;
}

export interface PremierLeagueStandingsPayload {
  ok: true;
  competition: {
    id: number;
    name: string;
    code: string;
    emblem: string;
  };
  season: {
    id: number;
    startDate: string;
    endDate: string;
    currentMatchday: number | null;
    year: number;
    winner: PremierLeagueSeasonWinner | null;
  };
  totalMatchesPlayed: number;
  table: PremierLeagueStandingRow[];
  fetchedAt: string;
  cached: boolean;
  stale: boolean;
}

export interface PremierLeagueTeamCoach {
  name: string;
  nationality: string | null;
}

export interface PremierLeagueTeamCompetition {
  id: number;
  name: string;
  code: string;
  emblem: string | null;
}

export interface PremierLeagueSquadMember {
  id: number;
  name: string;
  position: string | null;
  nationality: string | null;
}

export interface PremierLeagueTeamDetailPayload {
  ok: true;
  team: {
    id: number;
    name: string;
    shortName: string;
    tla: string;
    crest: string;
    address: string | null;
    website: string | null;
    founded: number | null;
    clubColors: string | null;
    venue: string | null;
    coach: PremierLeagueTeamCoach | null;
    runningCompetitions: PremierLeagueTeamCompetition[];
    squadCount: number;
    squad: PremierLeagueSquadMember[];
  };
  fetchedAt: string;
  cached: boolean;
}

export interface FootballApiErrorPayload {
  ok: false;
  code:
    | 'API_KEY_NOT_CONFIGURED'
    | 'INVALID_API_KEY'
    | 'INVALID_PARAMETER'
    | 'RATE_LIMITED'
    | 'UPSTREAM_RATE_LIMITED'
    | 'SEASON_NOT_AVAILABLE'
    | 'UPSTREAM_ERROR'
    | 'UPSTREAM_TIMEOUT'
    | 'INVALID_UPSTREAM_RESPONSE'
    | 'METHOD_NOT_ALLOWED';
  error: string;
  retryAfterSeconds?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Validates and normalizes the raw football-data.org V4 /competitions/PL/standings JSON.
 * Strictly preserves the exact row ordering returned by the API without re-sorting or recalculating ranks.
 */
export function validateAndNormalizeStandingsResponse(
  raw: unknown,
  meta: { fetchedAt: string; cached: boolean; stale: boolean }
): PremierLeagueStandingsPayload | null {
  if (!isRecord(raw)) return null;

  const competitionRaw = raw.competition;
  const seasonRaw = raw.season;
  const standingsRaw = raw.standings;

  if (!isRecord(competitionRaw) || !isRecord(seasonRaw) || !Array.isArray(standingsRaw)) {
    return null;
  }

  // Locate the primary TOTAL league table (fallback to first entry with a valid table array)
  const totalBlock =
    standingsRaw.find(
      (entry) => isRecord(entry) && entry.type === 'TOTAL' && Array.isArray(entry.table)
    ) ?? standingsRaw.find((entry) => isRecord(entry) && Array.isArray(entry.table));

  if (!isRecord(totalBlock) || !Array.isArray(totalBlock.table)) {
    return null;
  }

  const table: PremierLeagueStandingRow[] = [];
  for (const row of totalBlock.table) {
    if (!isRecord(row) || !isRecord(row.team)) continue;
    const teamId = asNumber(row.team.id, -1);
    const position = asNumber(row.position, -1);
    if (teamId <= 0 || position <= 0) continue;

    table.push({
      position,
      team: {
        id: teamId,
        name: asString(row.team.name, 'Unknown Club'),
        shortName: asString(row.team.shortName, asString(row.team.name, 'Unknown')),
        tla: asString(row.team.tla, ''),
        crest: asString(row.team.crest, ''),
      },
      playedGames: asNumber(row.playedGames, 0),
      form: asNullableString(row.form),
      won: asNumber(row.won, 0),
      draw: asNumber(row.draw, 0),
      lost: asNumber(row.lost, 0),
      points: asNumber(row.points, 0),
      goalsFor: asNumber(row.goalsFor, 0),
      goalsAgainst: asNumber(row.goalsAgainst, 0),
      goalDifference: asNumber(row.goalDifference, 0),
    });
  }

  const startDate = asString(seasonRaw.startDate, '');
  const parsedYear = Number.parseInt(startDate.slice(0, 4), 10);
  const seasonYear = Number.isFinite(parsedYear) ? parsedYear : new Date().getFullYear();

  let winner: PremierLeagueSeasonWinner | null = null;
  if (isRecord(seasonRaw.winner) && asNumber(seasonRaw.winner.id, 0) > 0) {
    winner = {
      id: asNumber(seasonRaw.winner.id, 0),
      name: asString(seasonRaw.winner.name, ''),
      shortName: asString(seasonRaw.winner.shortName, asString(seasonRaw.winner.name, '')),
      tla: asString(seasonRaw.winner.tla, ''),
      crest: asString(seasonRaw.winner.crest, ''),
      founded: asNullableNumber(seasonRaw.winner.founded),
      venue: asNullableString(seasonRaw.winner.venue),
    };
  }

  const totalTeamAppearances = table.reduce((sum, item) => sum + item.playedGames, 0);
  const totalMatchesPlayed = Math.floor(totalTeamAppearances / 2);

  return {
    ok: true,
    competition: {
      id: asNumber(competitionRaw.id, 2021),
      name: asString(competitionRaw.name, 'Premier League'),
      code: asString(competitionRaw.code, 'PL'),
      emblem: asString(competitionRaw.emblem, ''),
    },
    season: {
      id: asNumber(seasonRaw.id, 0),
      startDate,
      endDate: asString(seasonRaw.endDate, ''),
      currentMatchday: asNullableNumber(seasonRaw.currentMatchday),
      year: seasonYear,
      winner,
    },
    totalMatchesPlayed,
    table,
    fetchedAt: meta.fetchedAt,
    cached: meta.cached,
    stale: meta.stale,
  };
}

/**
 * Validates and normalizes the raw football-data.org V4 /teams/:id JSON.
 */
export function validateAndNormalizeTeamDetailResponse(
  raw: unknown,
  meta: { fetchedAt: string; cached: boolean }
): PremierLeagueTeamDetailPayload | null {
  if (!isRecord(raw)) return null;
  const id = asNumber(raw.id, -1);
  if (id <= 0) return null;

  const coachRaw = isRecord(raw.coach) ? raw.coach : null;
  const coach: PremierLeagueTeamCoach | null =
    coachRaw && asNullableString(coachRaw.name)
      ? {
          name: asString(coachRaw.name, ''),
          nationality: asNullableString(coachRaw.nationality),
        }
      : null;

  const runningCompetitions: PremierLeagueTeamCompetition[] = [];
  if (Array.isArray(raw.runningCompetitions)) {
    for (const comp of raw.runningCompetitions) {
      if (!isRecord(comp)) continue;
      const compId = asNumber(comp.id, 0);
      const compName = asNullableString(comp.name);
      if (compId > 0 && compName) {
        runningCompetitions.push({
          id: compId,
          name: compName,
          code: asString(comp.code, ''),
          emblem: asNullableString(comp.emblem),
        });
      }
    }
  }

  const squad: PremierLeagueSquadMember[] = [];
  if (Array.isArray(raw.squad)) {
    for (const member of raw.squad) {
      if (!isRecord(member)) continue;
      const memberId = asNumber(member.id, 0);
      const memberName = asNullableString(member.name);
      if (memberId > 0 && memberName) {
        squad.push({
          id: memberId,
          name: memberName,
          position: asNullableString(member.position),
          nationality: asNullableString(member.nationality),
        });
      }
    }
  }

  return {
    ok: true,
    team: {
      id,
      name: asString(raw.name, 'Unknown Club'),
      shortName: asString(raw.shortName, asString(raw.name, 'Unknown')),
      tla: asString(raw.tla, ''),
      crest: asString(raw.crest, ''),
      address: asNullableString(raw.address),
      website: asNullableString(raw.website),
      founded: asNullableNumber(raw.founded),
      clubColors: asNullableString(raw.clubColors),
      venue: asNullableString(raw.venue),
      coach,
      runningCompetitions,
      squadCount: squad.length,
      squad: squad.slice(0, 32),
    },
    fetchedAt: meta.fetchedAt,
    cached: meta.cached,
  };
}
