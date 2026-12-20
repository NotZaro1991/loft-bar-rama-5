// Client Service for AI Football Tactical Studio
// Communicates strictly with backend /api/football-studio/* endpoints (never exposes API keys).

import type {
  AiAskResult,
  AiCompareResult,
  AiMatchPreviewResult,
  AiTeamAnalysisResult,
  StudioFixture,
  StudioOverviewPayload,
  StudioPlayer,
  StudioRosterPayload,
  StudioTeamRecord,
} from '../../../../shared/football-studio/types';

interface CacheEntry<T> {
  data: T;
  savedAtMs: number;
}

const OVERVIEW_CACHE_MS = 2 * 60_000;
const ROSTER_CACHE_MS = 15 * 60_000;

let overviewMemoryCache: CacheEntry<StudioOverviewPayload> | null = null;
let inflightOverview: Promise<StudioOverviewPayload> | null = null;

const rosterMemoryCache = new Map<string, CacheEntry<StudioRosterPayload>>();
const inflightRosters = new Map<string, Promise<StudioRosterPayload>>();

async function parseApiResponse<T>(response: Response): Promise<T> {
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง (HTTP ${response.status})`);
  }

  if (!response.ok) {
    const errMsg =
      typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : `ไม่สามารถเชื่อมต่อบริการได้ (HTTP ${response.status})`;
    throw new Error(errMsg);
  }

  return payload as T;
}

export async function fetchStudioOverview(forceRefresh = false): Promise<StudioOverviewPayload> {
  if (!forceRefresh && overviewMemoryCache && Date.now() - overviewMemoryCache.savedAtMs < OVERVIEW_CACHE_MS) {
    return overviewMemoryCache.data;
  }

  if (!forceRefresh && inflightOverview) {
    return inflightOverview;
  }

  const endpoint = forceRefresh ? '/api/football-studio/overview?refresh=1' : '/api/football-studio/overview';
  const reqPromise = fetch(endpoint, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  })
    .then((res) => parseApiResponse<StudioOverviewPayload>(res))
    .then((data) => {
      overviewMemoryCache = { data, savedAtMs: Date.now() };
      return data;
    })
    .finally(() => {
      inflightOverview = null;
    });

  inflightOverview = reqPromise;
  return reqPromise;
}

export async function fetchStudioTeamRoster(
  teamId: string,
  footballDataTeamId: number | null
): Promise<StudioRosterPayload> {
  const key = `${teamId}:${footballDataTeamId ?? ''}`;
  const cached = rosterMemoryCache.get(key);
  if (cached && Date.now() - cached.savedAtMs < ROSTER_CACHE_MS) {
    return cached.data;
  }

  const pending = inflightRosters.get(key);
  if (pending) return pending;

  const query = footballDataTeamId ? `?fdId=${encodeURIComponent(String(footballDataTeamId))}` : '';
  const reqPromise = fetch(`/api/football-studio/teams/${encodeURIComponent(teamId)}/roster${query}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  })
    .then((res) => parseApiResponse<StudioRosterPayload>(res))
    .then((data) => {
      rosterMemoryCache.set(key, { data, savedAtMs: Date.now() });
      return data;
    })
    .finally(() => {
      inflightRosters.delete(key);
    });

  inflightRosters.set(key, reqPromise);
  return reqPromise;
}

export async function requestAiTeamAnalysis(params: {
  team: StudioTeamRecord;
  formation: string;
  players: StudioPlayer[];
  nextFixture?: string;
}): Promise<AiTeamAnalysisResult> {
  const response = await fetch('/api/football-studio/ai/analyze-team', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiResponse<AiTeamAnalysisResult>(response);
}

export async function requestAiTeamQuestion(params: {
  team: StudioTeamRecord;
  formation: string;
  players: StudioPlayer[];
  question: string;
}): Promise<AiAskResult> {
  const response = await fetch('/api/football-studio/ai/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiResponse<AiAskResult>(response);
}

export async function requestAiTeamCompare(params: {
  teamA: StudioTeamRecord;
  teamB: StudioTeamRecord;
}): Promise<AiCompareResult> {
  const response = await fetch('/api/football-studio/ai/compare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiResponse<AiCompareResult>(response);
}

export async function requestAiMatchPreview(params: {
  fixture: StudioFixture;
  homeContext?: Partial<StudioTeamRecord>;
  awayContext?: Partial<StudioTeamRecord>;
}): Promise<AiMatchPreviewResult> {
  const response = await fetch('/api/football-studio/ai/match-preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiResponse<AiMatchPreviewResult>(response);
}
