// Cloudflare Pages Function for club details endpoint: GET /standings/teams/:id

import { handleFootballStandingsRequest } from '../../../shared/football-core/standingsHandler';
import type { FootballApiEnvConfig } from '../../../shared/football-core/types';

interface PagesRequestContext {
  request: Request;
  env: FootballApiEnvConfig;
}

export async function onRequest(context: PagesRequestContext): Promise<Response> {
  return handleFootballStandingsRequest(context.request, context.env);
}
