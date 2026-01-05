import * as fs from 'fs';
import * as path from 'path';

function normalizePostalCode(postalCode: string): string {
  return postalCode.toUpperCase().replace(/\s+/g, '');
}

function convertJsonToCsv() {
  const jsonPath = path.join(process.cwd(), 'docs', 'ca.csv');
  const outputPath = path.join(process.cwd(), 'docs', 'ca-postal-codes.csv');
  
  const jsonContent = fs.readFileSync(jsonPath, 'utf-8');
  const data = JSON.parse(jsonContent);
  
  const csvLines = ['postal_code,city,province,country,latitude,longitude'];
  
  for (const record of data) {
    const postalCode = normalizePostalCode(String(record['postal-code'] || ''));
    const city = record.city;
    const province = record['province-code'];
    const country = record['country-code'];
    const latitude = record.latitude;
    const longitude = record.longitude;
    
    csvLines.push(`${postalCode},${city},${province},${country},${latitude},${longitude}`);
  }
  
  fs.writeFileSync(outputPath, csvLines.join('\n'), 'utf-8');
  
  console.log(`Converted ${data.length} records to CSV`);
  console.log(`Output: ${outputPath}`);
}

convertJsonToCsv();
