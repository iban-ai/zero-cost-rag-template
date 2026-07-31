import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import OpenAI from 'openai';

// We must use 'nodejs' runtime because @xenova/transformers uses standard Node.js APIs
export const runtime = 'nodejs'; 

// Initialize DeepSeek for chat completions (Provide fallback to prevent build crash)
const deepseek = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY || 'dummy_build_key',
  baseURL: 'https://api.deepseek.com',
});

// Initialize Supabase (with fallbacks for Next.js build time)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'dummy_key';
const supabase = createClient(supabaseUrl, supabaseKey);

// Initialize Upstash Redis for IP rate limiting
let ratelimit: Ratelimit | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
  
  ratelimit = new Ratelimit({
    redis: redis,
    limiter: Ratelimit.slidingWindow(10, '30 d'),
    analytics: true,
  });
}

// Global cached model for transformers so we don't reload it every request
let extractorPipeline: any = null;

export async function POST(req: NextRequest) {
  try {
    // 1. IP Rate Limiting
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    
    if (ratelimit) {
      const { success } = await ratelimit.limit(ip);
      if (!success) {
        return NextResponse.json(
          { answer: "Monthly limit of 10 questions reached. To dive deeper into these operational models, please reach out directly via LinkedIn or email." },
          { status: 429 }
        );
      }
    }

    const body = await req.json();
    const query = body.query;

    if (!query) {
      return NextResponse.json({ answer: 'Missing query parameter.' }, { status: 400 });
    }

    // 2. Cache Check (Reduce DeepSeek API consumption)
    const { data: cachedResult } = await supabase
      .from('query_cache')
      .select('response_text')
      .eq('query_text', query.trim())
      .single();

    if (cachedResult) {
      return NextResponse.json({ answer: cachedResult.response_text });
    }

    // 3. Vectorize the User Query (using free local embeddings)
    if (!extractorPipeline) {
      const { pipeline: getPipeline } = await import('@xenova/transformers');
      extractorPipeline = await getPipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    }
    
    const output = await extractorPipeline(query, { pooling: 'mean', normalize: true });
    const queryEmbedding = Array.from(output.data);

    // 4. Match against Knowledge Base (384 dimensions)
    const { data: documents, error: matchError } = await supabase.rpc('match_documents', {
      query_embedding: queryEmbedding,
      match_threshold: 0.50, // Adjust for strictness based on MiniLM
      match_count: 5 // Top 5 relevant chunks
    });

    if (matchError) {
      console.error('Supabase match error:', matchError);
      return NextResponse.json({ answer: 'Failed to access the knowledge base.' }, { status: 500 });
    }

    let contextText = '';
    if (documents && documents.length > 0) {
      contextText = documents.map((doc: any) => doc.content).join('\n\n---\n\n');
    }

    // 5. Query DeepSeek API
    const systemPrompt = `You are the autonomous AI persona of Ibán López, a StrategyOps Lead and Lean AI Architect. 
You answer questions strictly based on the provided context from his execution logs and writings. 
If the answer is not in the context, clearly state that you do not have that information in your current logs.
Do not hallucinate. Be concise, pragmatic, and heavily biased toward operational efficiency (The Discipline of Not Building).

Context:
${contextText}`;

    const completion = await deepseek.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: query }
      ],
      temperature: 0.2, // Keep it highly deterministic
    });

    const answer = completion.choices[0].message.content || 'No response generated.';

    // 6. Cache the new response
    await supabase.from('query_cache').insert({
      query_text: query.trim(),
      response_text: answer
    });

    return NextResponse.json({ answer });

  } catch (error: any) {
    console.error('API Chat Route Error:', error);
    return NextResponse.json({ answer: 'An internal error occurred in the autonomous pipeline.' }, { status: 500 });
  }
}
