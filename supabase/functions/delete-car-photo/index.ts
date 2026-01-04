import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DeletePhotoRequest {
  photo_id: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { 
      headers: corsHeaders,
      status: 200 
    });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const { photo_id }: DeletePhotoRequest = await req.json();

    if (!photo_id) {
      return new Response(
        JSON.stringify({ error: 'photo_id is required' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const { data: photoData, error: fetchError } = await supabaseClient
      .from('vehicle_images')
      .select(`
        id,
        listing_id,
        path,
        bucket,
        listings!inner(user_id)
      `)
      .eq('id', photo_id)
      .single();

    if (fetchError || !photoData) {
      return new Response(
        JSON.stringify({ error: 'Photo not found' }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (photoData.listings.user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'You do not own this photo' }),
        { 
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const storagePath = photoData.path;
    const bucketName = photoData.bucket || 'vehicle-images';

    const { error: storageError } = await supabaseAdmin.storage
      .from(bucketName)
      .remove([storagePath]);

    if (storageError) {
      console.error('Storage deletion failed:', storageError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to delete file from storage',
          details: storageError.message 
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const { error: dbError } = await supabaseClient
      .from('vehicle_images')
      .delete()
      .eq('id', photo_id);

    if (dbError) {
      console.error('Database deletion failed:', dbError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to delete photo record from database',
          details: dbError.message 
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Photo deleted successfully' 
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
