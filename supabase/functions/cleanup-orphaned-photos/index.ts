import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { 
      headers: corsHeaders,
      status: 200 
    });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (authHeader !== `Bearer ${serviceRoleKey}`) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized - service role required' }),
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      serviceRoleKey ?? ''
    );

    const { data: dbImages, error: dbError } = await supabaseAdmin
      .from('vehicle_images')
      .select('path, bucket');

    if (dbError) {
      throw dbError;
    }

    const dbPaths = new Set(dbImages.map(img => img.path));

    const { data: storageFiles, error: listError } = await supabaseAdmin.storage
      .from('vehicle-images')
      .list('listings', {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' }
      });

    if (listError) {
      throw listError;
    }

    const orphanedFiles: string[] = [];
    
    for (const folder of storageFiles || []) {
      if (!folder.name) continue;
      
      const { data: files, error: filesError } = await supabaseAdmin.storage
        .from('vehicle-images')
        .list(`listings/${folder.name}`, {
          limit: 100
        });

      if (filesError) continue;

      for (const file of files || []) {
        const fullPath = `listings/${folder.name}/${file.name}`;
        if (!dbPaths.has(fullPath)) {
          orphanedFiles.push(fullPath);
        }
      }
    }

    let deletedCount = 0;
    const errors: any[] = [];

    for (const path of orphanedFiles) {
      const { error: deleteError } = await supabaseAdmin.storage
        .from('vehicle-images')
        .remove([path]);

      if (deleteError) {
        errors.push({ path, error: deleteError.message });
      } else {
        deletedCount++;
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        orphaned_found: orphanedFiles.length,
        deleted: deletedCount,
        errors: errors.length > 0 ? errors : undefined
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Cleanup error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Cleanup failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
