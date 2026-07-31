# Zero-Cost RAG Template

Built by [Ibán López](https://github.com/iban-ai) • [View Portfolio](https://github.com/iban-ai/minimalist-ai-portfolio)

This is a Next.js template demonstrating a **Hybrid Retrieval-Augmented Generation (RAG)** architecture. It drastically reduces API costs by vectorizing documents and queries locally for free, while relying on powerful cloud LLMs only for the final text generation.

## 🚀 Features
- **100% Free Local Embeddings:** Uses `Transformers.js` (`Xenova/all-MiniLM-L6-v2`) to generate 384-dimensional vectors on your own hardware (no OpenAI API keys needed for embeddings).
- **Supabase pgvector Integration:** Includes SQL migrations to store and similarity-search your vectors.
- **DeepSeek Integration:** Generates high-quality responses using DeepSeek's affordable APIs.
- **Upstash Rate Limiting:** Built-in IP rate limiting to prevent abuse and conserve tokens.
- **Query Caching:** Caches previous questions to answer identical queries without hitting the LLM.
- **Multi-Format Ingestion:** Scripts to ingest and parse both `.mdx` files and `.pdf` documents directly into your vector store.

## 🛠 Setup

### 1. Database Configuration
Run the SQL migration located in `supabase/migrations/20260731000000_init_knowledge_base.sql` in your Supabase SQL Editor to set up `pgvector` and the required tables.

### 2. Environment Variables
Create a `.env.local` file:
```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
DEEPSEEK_API_KEY=your-deepseek-key
UPSTASH_REDIS_REST_URL=your-upstash-url
UPSTASH_REDIS_REST_TOKEN=your-upstash-token
```

### 3. Ingestion
Drop your Markdown or PDF files into the `content/` directory. Run the ingestion script to vectorize them locally:
```bash
node scripts/ingest.js
```

### 4. Run the API
Start the Next.js development server:
```bash
npm run dev
```
Test your chatbot by POSTing a JSON body `{ "query": "What is zero-cost RAG?" }` to `/api/chat`.

## License
MIT License. Feel free to use this in your own projects!
