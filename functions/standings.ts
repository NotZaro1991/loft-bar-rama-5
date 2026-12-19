// Cloudflare Pages Function for root endpoint: GET /standings

import { handleFootballStandingsRequest } from '../shared/football-core/standingsHandler';
import type { FootballApiEnvConfig } from '../shared/football-core/types';

interface PagesRequestContext {
  request: Request;
  env: FootballApiEnvConfig;
}

export async function onRequest(context: PagesRequestContext): Promise<Response> {
  return handleFootballStandingsRequest(context.request, context.env);
}
