-- Storage Policies for item-images bucket
-- Run this AFTER creating the 'item-images' bucket in Supabase Storage

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can view images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own images" ON storage.objects;

-- Storage policy for viewing images
CREATE POLICY "Anyone can view images"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'item-images');

-- Storage policy for uploading images
CREATE POLICY "Authenticated users can upload images"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'item-images'
        AND auth.role() = 'authenticated'
    );

-- Storage policy for updating images (users can only update their own)
CREATE POLICY "Users can update own images"
    ON storage.objects FOR UPDATE
    USING (
        bucket_id = 'item-images'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- Storage policy for deleting images (users can only delete their own)
CREATE POLICY "Users can delete own images"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'item-images'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

