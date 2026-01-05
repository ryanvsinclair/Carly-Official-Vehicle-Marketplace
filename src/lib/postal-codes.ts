import { supabase } from './supabase';

export function normalizePostalCode(postalCode: string): string {
  return postalCode.toUpperCase().replace(/\s+/g, '');
}

export async function autocompletePostalCodes(prefix: string, limit: number = 10) {
  const normalized = normalizePostalCode(prefix);
  
  const { data, error } = await supabase
    .from('postal_codes')
    .select('postal_code, city, province, country')
    .ilike('postal_code', `${normalized}%`)
    .limit(limit);
  
  if (error) {
    console.error('Error fetching postal codes:', error);
    return [];
  }
  
  return data || [];
}

export async function lookupPostalCode(postalCode: string) {
  const normalized = normalizePostalCode(postalCode);
  
  const { data, error } = await supabase
    .from('postal_codes')
    .select('*')
    .eq('postal_code', normalized);
  
  if (error) {
    console.error('Error looking up postal code:', error);
    return [];
  }
  
  return data || [];
}

export async function lookupPostalCodeWithCity(postalCode: string, city: string) {
  const normalized = normalizePostalCode(postalCode);
  
  const { data, error } = await supabase
    .from('postal_codes')
    .select('*')
    .eq('postal_code', normalized)
    .eq('city', city)
    .single();
  
  if (error) {
    console.error('Error looking up postal code with city:', error);
    return null;
  }
  
  return data;
}

export async function autocompleteCities(prefix: string, limit: number = 10) {
  if (!prefix || prefix.trim() === '') {
    return [];
  }

  const { data, error } = await supabase
    .from('postal_codes')
    .select('city, province')
    .ilike('city', `${prefix.trim()}%`)
    .limit(limit * 3);
  
  if (error) {
    console.error('Error fetching cities:', error);
    return [];
  }
  
  // Remove duplicates and format
  const uniqueCities = Array.from(
    new Map(
      data.map(item => [`${item.city}, ${item.province}`, { city: item.city, province: item.province }])
    ).values()
  ).slice(0, limit);
  
  return uniqueCities;
}
