CREATE INDEX IF NOT EXISTS idx_messages_conversation_created_desc ON messages(conversation_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_conversations_updated_desc ON conversations(updated_at DESC);

DROP VIEW IF EXISTS conversation_summaries;

CREATE VIEW conversation_summaries AS
SELECT 
  c.id,
  c.buyer_profile_id,
  c.seller_profile_id,
  c.listing_id,
  c.dealer_id,
  c.created_at,
  c.updated_at,
  buyer.name as buyer_name,
  seller.name as seller_name,
  l.year as listing_year,
  l.make as listing_make,
  l.model as listing_model,
  l.trim as listing_trim,
  l.mileage as listing_mileage,
  l.price as listing_price,
  primary_img.path as listing_cover_image,
  latest_msg.body as latest_message_body,
  latest_msg.created_at as latest_message_created_at,
  latest_msg.sender_profile_id as latest_message_sender_id
FROM conversations c
LEFT JOIN profiles buyer ON c.buyer_profile_id = buyer.id
LEFT JOIN profiles seller ON c.seller_profile_id = seller.id
LEFT JOIN listings l ON c.listing_id = l.id
LEFT JOIN LATERAL (
  SELECT path
  FROM vehicle_images
  WHERE listing_id = c.listing_id AND is_primary = true
  LIMIT 1
) primary_img ON true
LEFT JOIN LATERAL (
  SELECT body, created_at, sender_profile_id
  FROM messages
  WHERE conversation_id = c.id
  ORDER BY created_at DESC
  LIMIT 1
) latest_msg ON true;

COMMENT ON VIEW conversation_summaries IS 'Efficient view for conversation list with latest message only. Prevents N+1 queries.';
