const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const pdfParse = require('pdf-parse');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321', 
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key'
);

const CONTENT_DIRS = [
  path.join(__dirname, '../content/writing'),
  path.join(__dirname, '../content/logs'),
  path.join(__dirname, '../content/pdf')
];

function chunkText(text) {
  return text
    .split(/\n\n+/)
    .map(chunk => chunk.trim())
    .filter(chunk => chunk.length > 50); 
}

async function processFile(filePath, extractor) {
  const ext = path.extname(filePath);
  let title = '';
  let slug = path.basename(filePath, ext);
  let content = '';

  if (ext === '.mdx') {
    const fileContents = fs.readFileSync(filePath, 'utf8');
    const matterResult = matter(fileContents);
    title = matterResult.data.title;
    content = matterResult.content;
  } else if (ext === '.pdf') {
    const fileBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(fileBuffer);
    title = slug.replace(/-/g, ' '); // simple title fallback
    content = pdfData.text;
  }
  
  console.log(`\nProcessing: ${title} (${slug})`);
  const chunks = chunkText(content);
  console.log(`Split into ${chunks.length} chunks.`);

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    
    try {
      const output = await extractor(chunk, { pooling: 'mean', normalize: true });
      const embedding = Array.from(output.data);
      
      const { error } = await supabase.from('knowledge_base').insert({
        slug: slug,
        title: title,
        content: chunk,
        embedding: embedding
      });

      if (error) {
        console.error(`Error inserting chunk ${i} for ${slug}:`, error.message);
      } else {
        console.log(`✓ Inserted chunk ${i + 1}/${chunks.length}`);
      }
      
    } catch (err) {
      console.error(`Failed to process chunk ${i} for ${slug}:`, err.message);
    }
  }
}

async function main() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn("WARNING: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.");
  }

  console.log('Loading free local embedding model (Xenova/all-MiniLM-L6-v2)...');
  const { pipeline: getPipeline } = await import('@xenova/transformers');
  const extractor = await getPipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

  console.log('Starting ingestion pipeline...');
  
  for (const dir of CONTENT_DIRS) {
    if (!fs.existsSync(dir)) continue;
    
    const files = fs.readdirSync(dir).filter(file => file.endsWith('.mdx') || file.endsWith('.pdf'));
    for (const file of files) {
      await processFile(path.join(dir, file), extractor);
    }
  }
  
  console.log('\nIngestion complete! Check your Supabase dashboard.');
}

main().catch(console.error);
