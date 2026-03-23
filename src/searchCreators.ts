// src/searchCreators.ts

import * as dotenv from 'dotenv';
dotenv.config();

import { Pool } from 'pg';
import OpenAI from 'openai';
import type { BrandProfile, RankedCreator } from './types';

// Connect to our services
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function searchCreators(
  query: string,
  brandProfile: BrandProfile
): Promise<RankedCreator[]> {
  
  // 1. Convert the user's text query into an AI vector
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: query,
  });
  const queryEmbedding = response.data[0].embedding;

  // 2. Search the database for the Top 50 closest semantic matches
  // The <=> operator calculates cosine distance. Cosine similarity is (1 - distance).
  const { rows } = await pool.query(`
    SELECT 
      username, 
      bio, 
      content_style_tags, 
      projected_score, 
      metrics,
      1 - (embedding <=> $1) as semantic_score
    FROM creators
    ORDER BY embedding <=> $1
    LIMIT 50;
  `, [`[${queryEmbedding.join(',')}]`]);

  // 3. Re-rank the results using the Hybrid Formula
  const rankedCreators: RankedCreator[] = rows.map((row) => {
    // Postgres sometimes returns numbers as strings, so we parse them safely
    const semanticScore = parseFloat(row.semantic_score);
    const projectedScore = parseFloat(row.projected_score);

    // Scale the semantic score (0 to 1) up to a (0 to 100) scale 
    // so it plays fairly with the projected_score (which is 60-100)
    const scaledSemanticScore = semanticScore * 100;

    // The Secret Sauce: 45% Vibe + 55% ROI Performance
    const finalScore = (scaledSemanticScore * 0.45) + (projectedScore * 0.55);

    return {
      username: row.username,
      bio: row.bio,
      content_style_tags: row.content_style_tags,
      projected_score: projectedScore,
      metrics: row.metrics,
      scores: {
        semantic_score: semanticScore,
        projected_score: projectedScore,
        final_score: finalScore
      }
    };
  });

  // 4. Sort the array so the highest final_score is at the top!
  rankedCreators.sort((a, b) => b.scores.final_score - a.scores.final_score);

  return rankedCreators;
}