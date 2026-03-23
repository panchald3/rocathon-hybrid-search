// scripts/ingest.ts

import { Pool } from 'pg';
import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import type { Creator } from '../src/types';

// Load variables from .env
dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function ingest() {
  console.log('Starting ingestion of creators into Supabase...');
  
  // Read the local JSON file
  const dataPath = path.join(__dirname, '../creators.json');
  const rawData = fs.readFileSync(dataPath, 'utf-8');
  const creators: Creator[] = JSON.parse(rawData);

  for (const creator of creators) {
    // Combine bio and tags for the AI to read
    const textToEmbed = `${creator.bio} ${creator.content_style_tags.join(' ')}`;

    try {
      // 1. Get the vector embedding from OpenAI
      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: textToEmbed,
      });
      const embedding = response.data[0].embedding;

      // 2. Insert into Supabase
      await pool.query(
        `INSERT INTO creators (username, bio, content_style_tags, projected_score, metrics, embedding)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (username) DO NOTHING`,
        [
          creator.username,
          creator.bio,
          creator.content_style_tags,
          creator.projected_score,
          creator.metrics,
          `[${embedding.join(',')}]`,
        ]
      );
      
      console.log(`✅ Ingested: ${creator.username}`);
    } catch (error) {
      console.error(`❌ Error ingesting ${creator.username}:`, error);
    }
  }

  console.log('Ingestion completely finished!');
  await pool.end();
}

ingest();