# Photo Deletion System

## Invariant
**If a user deletes a photo from their garage, the photo must not exist anywhere (no DB row, no storage object).**

## Architecture

### Database
- **Table**: `vehicle_images`
  - `id`: UUID primary key
  - `listing_id`: Foreign key to listings
  - `path`: Full storage path (e.g., `listings/{listing_id}/{filename}`)
  - `bucket`: Storage bucket name (default: `vehicle-images`)
  - `created_at`: Timestamp
  - **Constraints**:
    - `UNIQUE (bucket, path)` - No duplicate storage paths
    - `CHECK (length(trim(path)) > 0)` - Path cannot be empty

### Backend Deletion Flow (Authoritative)

**Edge Function**: `delete-car-photo`
- **Route**: `supabase-functions-delete-car-photo`
- **Authentication**: Required (JWT via Authorization header)
- **Authorization**: Verifies user owns the car/listing

**Process**:
1. Authenticate user via JWT
2. Fetch photo record from `vehicle_images` table
3. Verify user owns the associated listing (via `listings.user_id`)
4. Delete file from Supabase Storage using service role
5. **Only if storage deletion succeeds**, delete DB row
6. Return success/failure response

**Fail-safe**: If storage deletion fails, DB row is NOT deleted (prevents orphaned DB records).

### Frontend
**File**: `src/components/image-upload-modal.tsx`

The frontend **NEVER** deletes directly from Storage. It calls:
```typescript
await supabase.functions.invoke('supabase-functions-delete-car-photo', {
  body: { photo_id: image.existingImageId }
});
```

### Storage Security (RLS)

**Migration**: `enforce_storage_deletion_security.sql`

```sql
-- Only service_role can delete (prevents client-side deletion)
CREATE POLICY "Only service role can delete vehicle images"
ON storage.objects FOR DELETE
TO service_role
USING (bucket_id = 'vehicle-images');
```

Clients can:
- ✅ Upload (if they own the listing)
- ✅ View (public read)
- ❌ Delete (blocked by RLS)

### Cleanup Utility

**Edge Function**: `cleanup-orphaned-photos`
- **Authentication**: Service role only
- **Purpose**: Removes orphaned storage files (files without DB records)
- **Invocation**: Manual or scheduled (cron job)

**Process**:
1. Fetch all paths from `vehicle_images` table
2. List all files in `vehicle-images` storage bucket
3. Identify files not referenced in DB
4. Delete orphaned files using service role

## Usage

### Delete a Photo (Frontend)
```typescript
const response = await supabase.functions.invoke('supabase-functions-delete-car-photo', {
  body: { photo_id: 'uuid-here' }
});

if (response.error) {
  // Handle error
}
```

### Run Cleanup (Service Role Only)
```bash
curl -X POST \
  https://your-project.supabase.co/functions/v1/supabase-functions-cleanup-orphaned-photos \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY"
```

## Error Handling

- **401 Unauthorized**: Missing or invalid authentication
- **403 Forbidden**: User doesn't own the photo
- **404 Not Found**: Photo ID doesn't exist
- **500 Internal Server Error**: Storage or DB operation failed

## Consistency Guarantees

1. ✅ **No orphaned DB rows**: Storage is deleted before DB row
2. ✅ **No unauthorized deletion**: RLS + ownership verification
3. ✅ **Atomic operation**: Both storage and DB or neither
4. ✅ **Audit trail**: All deletions go through edge function (logged)
5. ✅ **Cleanup mechanism**: Orphaned storage files can be removed

## Testing Checklist

- [ ] User can delete their own photos
- [ ] User cannot delete others' photos
- [ ] Storage file is removed
- [ ] DB row is removed
- [ ] Direct storage deletion via client is blocked
- [ ] Cleanup function removes orphaned files
