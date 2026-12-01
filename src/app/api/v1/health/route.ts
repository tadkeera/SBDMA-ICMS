import { NextResponse } from 'next/server';
import { getEnv } from '@/config/env';

export async function GET(): Promise<NextResponse> {
  const env = getEnv();
  return NextResponse.json({
    status: 'ok',
    service: 'sbdma-icms',
    deploymentMode: env.DEPLOYMENT_MODE,
    timezone: env.APP_TIMEZONE,
    timestamp: new Date().toISOString(),
  });
}
