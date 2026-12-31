import { NextRequest } from 'next/server';
import { handleAnalyzeTranscript } from '@/server/handlers';
import { runJsonApiHandler } from '@/server/nextRouteHelper';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  return runJsonApiHandler(req, handleAnalyzeTranscript);
}
