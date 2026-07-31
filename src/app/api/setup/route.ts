import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Setup only allowed in development' }, { status: 403 });
  }

  try {
    const { supabaseUrl, supabaseKey, deepseekKey, redisUrl, redisToken } = await req.json();

    const envContent = `NEXT_PUBLIC_SUPABASE_URL=${supabaseUrl}
SUPABASE_SERVICE_ROLE_KEY=${supabaseKey}
DEEPSEEK_API_KEY=${deepseekKey}
UPSTASH_REDIS_REST_URL=${redisUrl}
UPSTASH_REDIS_REST_TOKEN=${redisToken}
`;

    const envPath = path.join(process.cwd(), '.env.local');
    fs.writeFileSync(envPath, envContent);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
