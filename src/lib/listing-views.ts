export function getViewerFingerprint(): string {
  const FINGERPRINT_KEY = 'viewer_fingerprint';
  
  if (typeof window === 'undefined') {
    return '';
  }

  let fingerprint = localStorage.getItem(FINGERPRINT_KEY);
  
  if (!fingerprint) {
    fingerprint = crypto.randomUUID();
    localStorage.setItem(FINGERPRINT_KEY, fingerprint);
  }
  
  return fingerprint;
}

export async function recordListingView(
  listingId: string,
  userId?: string | null
): Promise<void> {
  const fingerprint = getViewerFingerprint();
  
  if (!fingerprint && !userId) {
    return;
  }

  try {
    const { supabase } = await import('./supabase');
    
    await supabase.rpc('record_listing_view', {
      p_listing_id: listingId,
      p_viewer_fingerprint: fingerprint,
      p_user_id: userId || null,
      p_hours_window: 24
    });
  } catch (error) {
    console.error('Failed to record view:', error);
  }
}
