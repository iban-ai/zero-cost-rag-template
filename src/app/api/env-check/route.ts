import { NextResponse } from 'next/server';

export async function GET() {
  const hasKeys = !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.DEEPSEEK_API_KEY &&
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN
  );
  
  const isProd = process.env.NODE_ENV === 'production';

  return NextResponse.json({ hasKeys, isProd });
}
