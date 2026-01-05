import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

function normalizePostalCode(postalCode: string): string {
  return postalCode.toUpperCase().replace(/\s+/g, '');
}

async function importPostalCodes() {
  const csvPath = path.join(process.cwd(), 'docs', 'ca.csv');
  const csvContent = fs.readFileSync(csvPath, 'utf-8');
  
  const lines = csvContent.split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  
  const postalCodeIndex = headers.indexOf('postal_code');
  const cityIndex = headers.indexOf('city');
  const provinceIndex = headers.indexOf('province');
  const countryIndex = headers.indexOf('country');
  const latitudeIndex = headers.indexOf('latitude');
  const longitudeIndex = headers.indexOf('longitude');
  
  const records = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const values = line.split(',').map(v => v.trim());
    
    const record = {
      postal_code: normalizePostalCode(values[postalCodeIndex]),
      city: values[cityIndex],
      province: values[provinceIndex],
      country: values[countryIndex],
      latitude: parseFloat(values[latitudeIndex]),
      longitude: parseFloat(values[longitudeIndex])
    };
    
    records.push(record);
  }
  
  console.log(`Parsed ${records.length} postal codes (including duplicates)`);
  
  const batchSize = 1000;
  for (let i = 0; i < records.length; i += batchSize) {
    const batch = records.slice(i, i + batchSize);
    
    const { error } = await supabase
      .from('postal_codes')
      .insert(batch);
    
    if (error) {
      console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
    } else {
      console.log(`Inserted batch ${i / batchSize + 1} (${batch.length} records)`);
    }
  }
  
  console.log('Import complete!');
}

importPostalCodes().catch(console.error);
