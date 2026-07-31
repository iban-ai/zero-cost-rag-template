-- Enable the pgvector extension to work with embedding vectors
create extension if not exists vector;

-- Create a table to store your MDX documents and their embeddings
create table if not exists knowledge_base (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  content text not null,
  embedding vector(384),
  created_at timestamp with time zone default now() not null
);

-- Optional: Create a table to cache queries
create table if not exists query_cache (
  id uuid primary key default gen_random_uuid(),
  query_text text not null unique,
  response_text text not null,
  created_at timestamp with time zone default now() not null
);

-- Create a function to similarity search the knowledge base
create or replace function match_documents (
  query_embedding vector(384),
  match_threshold float,
  match_count int
)
returns table (
  id uuid,
  slug text,
  title text,
  content text,
  similarity float
)
language sql stable
as $$
  select
    knowledge_base.id,
    knowledge_base.slug,
    knowledge_base.title,
    knowledge_base.content,
    1 - (knowledge_base.embedding <=> query_embedding) as similarity
  from knowledge_base
  where 1 - (knowledge_base.embedding <=> query_embedding) > match_threshold
  order by similarity desc
  limit match_count;
$$;
