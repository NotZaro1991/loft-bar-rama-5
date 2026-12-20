// Shared Types for AI FOOTBALL TACTICAL STUDIO — LOFT BAR RAMA 5

export type FormationCode =
  | '4-3-3'
  | '4-2-3-1'
  | '4-4-2'
  | '3-5-2'
  | '3-4-3'
  | '4-1-4-1'
  | '5-3-2';

export type TacticalMode =
  | 'positioning'
  | 'attacking'
  | 'defensive'
  | 'pressing'
  | 'buildup'
  | 'counter';

export type KitVariant = 'home' | 'away' | 'third';

export type KitPattern = 'solid' | 'stripes' | 'raglan' | 'sash' | 'collar-trim' | 'hoops';

export interface ClubKitSpec {
  variant: KitVariant;
  labelTh: string;
  labelEn: string;
  jerseyPrimary: string;
  jerseySecondary: string;
  jerseyAccent: string;
  shortsColor: string;
  socksColor: string;
  pattern: KitPattern;
  descriptionTh: string;
  descriptionEn: string;
}

export interface ClubEncyclopediaEntry {
  key: string;
  espnId: string;
  aliases: string[];
  nameEn: string;
  nameTh: string;
  nicknameTh: string;
  nicknameEn: string;
  founded: number;
  cityTh: string;
  cityEn: string;
  countryTh: string;
  countryEn: string;
  stadiumName: string;
  stadiumCapacity: number;
  stadiumSummaryTh: string;
  stadiumSummaryEn: string;
  stadiumPitchSize: string;
  stadiumOpened: number;
  defaultFormation: FormationCode;
  playingStyleTh: string;
  playingStyleEn: string;
  historyTh: string;
  historyEn: string;
  honoursTh: string[];
  honoursEn: string[];
  primaryColor: string;
  secondaryColor: string;
  kitSupplier: string;
  popular?: boolean;
  kits: Record<KitVariant, ClubKitSpec>;
}

export interface StudioTeamRecord {
  id: string; // ESPN numeric team ID or canonical ID
  footballDataTeamId: number | null;
  name: string;
  shortName: string;
  nameTh: string;
  abbreviation: string;
  logo: string;
  nicknameTh: string;
  nicknameEn: string;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form: string | null;
  primaryColor: string;
  secondaryColor: string;
  founded: number | null;
  cityTh: string;
  cityEn: string;
  countryTh: string;
  countryEn: string;
  stadiumName: string;
  stadiumCapacity: number | null;
  stadiumSummaryTh: string;
  stadiumSummaryEn: string;
  stadiumPitchSize: string;
  stadiumOpened: number | null;
  managerName: string | null;
  defaultFormation: FormationCode;
  playingStyleTh: string;
  playingStyleEn: string;
  historyTh: string;
  historyEn: string;
  honoursTh: string[];
  honoursEn: string[];
  kitSupplier: string;
  kits: Record<KitVariant, ClubKitSpec>;
  popular: boolean;
  standingsSource: 'football-data.org' | 'espn-live';
}

export type PlayerPositionGroup = 'GOALKEEPERS' | 'DEFENDERS' | 'MIDFIELDERS' | 'FORWARDS';

export interface StudioPlayer {
  id: string;
  fullName: string;
  shortName: string;
  jerseyNumber: string;
  position: string;
  positionAbbr: string;
  positionGroup: PlayerPositionGroup;
  nationality: string | null;
  age: number | null;
  height: string | null;
  photoUrl: string | null;
  appearances: number | null;
  goals: number | null;
  assists: number | null;
  yellowCards: number | null;
  redCards: number | null;
}

export interface StudioRosterPayload {
  ok: true;
  teamId: string;
  teamName: string;
  managerName: string | null;
  players: StudioPlayer[];
  source: string;
  fetchedAt: string;
  cached: boolean;
}

export interface StudioFixture {
  id: string;
  name: string;
  dateIso: string;
  statusName: string;
  statusDetail: string;
  completed: boolean;
  leagueName: string;
  stadium: string;
  homeTeam: {
    id: string;
    name: string;
    abbreviation: string;
    logo: string;
    score: string | null;
    form: string | null;
  };
  awayTeam: {
    id: string;
    name: string;
    abbreviation: string;
    logo: string;
    score: string | null;
    form: string | null;
  };
}

export interface StudioOverviewPayload {
  ok: true;
  seasonLabel: string;
  competitionName: string;
  standingsSource: 'football-data.org' | 'espn-live';
  standingsSourceLabel: string;
  fixturesSourceLabel: string;
  geminiConfigured: boolean;
  teams: StudioTeamRecord[];
  fixtures: StudioFixture[];
  fetchedAt: string;
  cached: boolean;
}

export interface AiTeamAnalysisResult {
  ok: true;
  teamName: string;
  generatedAt: string;
  cached: boolean;
  model: string;
  disclaimerTh: string;
  sections: {
    teamOverview: {
      title: string;
      summary: string;
      bullets: string[];
    };
    attackAnalysis: {
      title: string;
      summary: string;
      bullets: string[];
    };
    defenseAnalysis: {
      title: string;
      summary: string;
      bullets: string[];
    };
    midfieldAnalysis: {
      title: string;
      summary: string;
      bullets: string[];
    };
    keyPlayers: {
      title: string;
      summary: string;
      players: Array<{
        name: string;
        role: string;
        impact: string;
      }>;
    };
    tacticalAnalysis: {
      title: string;
      recommendedFormation: string;
      summary: string;
      bullets: string[];
    };
    strengthAndWeakness: {
      title: string;
      strengths: string[];
      weaknesses: string[];
      opportunities: string[];
      risks: string[];
    };
    matchInsight: {
      title: string;
      summary: string;
      bullets: string[];
    };
  };
}

export interface AiAskResult {
  ok: true;
  teamName: string;
  question: string;
  answer: string;
  verifiedFactsUsed: string[];
  disclaimerTh: string;
  generatedAt: string;
  model: string;
}

export interface AiCompareResult {
  ok: true;
  teamAName: string;
  teamBName: string;
  headline: string;
  executiveSummary: string;
  tacticalBattle: string[];
  teamAEdge: string[];
  teamBEdge: string[];
  keyDecidingFactors: string[];
  disclaimerTh: string;
  generatedAt: string;
  cached: boolean;
  model: string;
}

export interface AiMatchPreviewResult {
  ok: true;
  fixtureName: string;
  headline: string;
  expectedTactics: string;
  homeStrengthsWeaknesses: string[];
  awayStrengthsWeaknesses: string[];
  playersToWatch: string[];
  keyMatchFactors: string[];
  disclaimerTh: string;
  generatedAt: string;
  cached: boolean;
  model: string;
}
