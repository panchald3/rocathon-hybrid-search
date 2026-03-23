// scripts/demo.ts

import { searchCreators } from '../src/searchCreators';
import type { BrandProfile } from '../src/types';
import * as fs from 'fs';
import * as path from 'path';

async function runDemo() {
  console.log('Running Hybrid Search Engine...');

  const query = "Affordable home decor for small apartments";
  
  // Mock brand profile as requested in the README
  const brandProfile: BrandProfile = {
    id: "brand_smart_home",
    industries: ["Home"],
    target_audience: { gender: "FEMALE", age_ranges: ["25-34"] },
    gmv: 500000
  };

  try {
    // Call your core engine
    const results = await searchCreators(query, brandProfile);
    
    // Grab just the top 10
    const top10 = results.slice(0, 10);
    
    // Save to output.json in the root folder
    const outputPath = path.join(__dirname, '../output.json');
    fs.writeFileSync(outputPath, JSON.stringify(top10, null, 2));

    console.log(`✅ Success! Top 10 creators saved to output.json`);
    
    // Print the top 3 to the terminal just to see the magic working
    console.log('\n--- TOP 3 RESULTS ---');
    top10.slice(0, 3).forEach((creator, i) => {
      console.log(`#${i + 1} ${creator.username}`);
      console.log(`Final Score: ${creator.scores.final_score.toFixed(2)}`);
      console.log(`(Semantic: ${(creator.scores.semantic_score * 100).toFixed(1)} | Projected: ${creator.scores.projected_score})`);
      console.log(`Bio: ${creator.bio}\n`);
    });

  } catch (error) {
    console.error("Error running demo:", error);
  } finally {
    process.exit(0);
  }
}

runDemo();