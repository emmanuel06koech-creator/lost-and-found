-- =====================================================
-- TraceBack Lost & Found Platform - Complete Supabase Schema
-- =====================================================
-- Run this entire script in your Supabase SQL Editor
-- This will create all tables, policies, triggers, and indexes
-- =====================================================

-- =====================================================
-- 1. PROFILES TABLE
-- =====================================================
-- Stores user profile information linked to auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 2. ITEMS TABLE
-- =====================================================
-- Stores lost and found items
CREATE TABLE IF NOT EXISTS public.items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('lost', 'found')),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    photo_url TEXT,
    location TEXT NOT NULL,
    date_event DATE NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'returned', 'closed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 3. CLAIMS TABLE
-- =====================================================
-- Stores claims made on items
CREATE TABLE IF NOT EXISTS public.claims (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    item_id UUID REFERENCES public.items(id) ON DELETE CASCADE NOT NULL,
    claimant_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Prevent duplicate claims
    UNIQUE(item_id, claimant_id)
);

-- =====================================================
-- 4. ENABLE ROW LEVEL SECURITY (RLS)
-- =====================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 5. DROP EXISTING POLICIES (for re-running script)
-- =====================================================
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

DROP POLICY IF EXISTS "Anyone can view active items" ON public.items;
DROP POLICY IF EXISTS "Users can view own items" ON public.items;
DROP POLICY IF EXISTS "Users can insert own items" ON public.items;
DROP POLICY IF EXISTS "Users can update own items" ON public.items;
DROP POLICY IF EXISTS "Users can delete own items" ON public.items;

DROP POLICY IF EXISTS "Users can view claims on their items" ON public.claims;
DROP POLICY IF EXISTS "Users can view own claims" ON public.claims;
DROP POLICY IF EXISTS "Users can insert claims" ON public.claims;
DROP POLICY IF EXISTS "Item owners can update claims" ON public.claims;

-- =====================================================
-- 6. RLS POLICIES - PROFILES
-- =====================================================
-- Anyone can view profiles (for contact information)
CREATE POLICY "Users can view all profiles"
    ON public.profiles FOR SELECT
    USING (true);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Users can insert their own profile
CREATE POLICY "Users can insert own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- =====================================================
-- 7. RLS POLICIES - ITEMS
-- =====================================================
-- Anyone can view active items
CREATE POLICY "Anyone can view active items"
    ON public.items FOR SELECT
    USING (status = 'active' OR auth.uid() = user_id);

-- Users can view their own items (all statuses)
CREATE POLICY "Users can view own items"
    ON public.items FOR SELECT
    USING (auth.uid() = user_id);

-- Users can insert their own items
CREATE POLICY "Users can insert own items"
    ON public.items FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Users can update their own items
CREATE POLICY "Users can update own items"
    ON public.items FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own items
CREATE POLICY "Users can delete own items"
    ON public.items FOR DELETE
    USING (auth.uid() = user_id);

-- =====================================================
-- 8. RLS POLICIES - CLAIMS
-- =====================================================
-- Users can view claims on items they own
CREATE POLICY "Users can view claims on their items"
    ON public.claims FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.items
            WHERE items.id = claims.item_id
            AND items.user_id = auth.uid()
        )
    );

-- Users can view their own claims
CREATE POLICY "Users can view own claims"
    ON public.claims FOR SELECT
    USING (auth.uid() = claimant_id);

-- Users can insert claims (as claimants)
CREATE POLICY "Users can insert claims"
    ON public.claims FOR INSERT
    WITH CHECK (auth.uid() = claimant_id);

-- Item owners can update claims on their items
CREATE POLICY "Item owners can update claims"
    ON public.claims FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.items
            WHERE items.id = claims.item_id
            AND items.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.items
            WHERE items.id = claims.item_id
            AND items.user_id = auth.uid()
        )
    );

-- =====================================================
-- 9. FUNCTIONS - AUTO UPDATE TIMESTAMPS
-- =====================================================
-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 10. TRIGGERS - AUTO UPDATE TIMESTAMPS
-- =====================================================
-- Trigger for profiles updated_at
DROP TRIGGER IF EXISTS set_updated_at_profiles ON public.profiles;
CREATE TRIGGER set_updated_at_profiles
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Trigger for items updated_at
DROP TRIGGER IF EXISTS set_updated_at_items ON public.items;
CREATE TRIGGER set_updated_at_items
    BEFORE UPDATE ON public.items
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Trigger for claims updated_at
DROP TRIGGER IF EXISTS set_updated_at_claims ON public.claims;
CREATE TRIGGER set_updated_at_claims
    BEFORE UPDATE ON public.claims
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- =====================================================
-- 11. FUNCTION - AUTO CREATE PROFILE ON USER SIGNUP
-- =====================================================
-- Function to automatically create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, phone)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
        COALESCE(NEW.raw_user_meta_data->>'phone', NULL)
    )
    ON CONFLICT (id) DO UPDATE
    SET 
        name = COALESCE(EXCLUDED.name, profiles.name),
        phone = COALESCE(EXCLUDED.phone, profiles.phone);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 12. TRIGGER - AUTO CREATE PROFILE
-- =====================================================
-- Trigger to automatically create profile when user signs up
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 13. INDEXES FOR PERFORMANCE
-- =====================================================
-- Profiles indexes
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at);

-- Items indexes
CREATE INDEX IF NOT EXISTS idx_items_user_id ON public.items(user_id);
CREATE INDEX IF NOT EXISTS idx_items_status ON public.items(status);
CREATE INDEX IF NOT EXISTS idx_items_type ON public.items(type);
CREATE INDEX IF NOT EXISTS idx_items_category ON public.items(category);
CREATE INDEX IF NOT EXISTS idx_items_location ON public.items(location);
CREATE INDEX IF NOT EXISTS idx_items_date_event ON public.items(date_event);
CREATE INDEX IF NOT EXISTS idx_items_created_at ON public.items(created_at);
-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_items_status_type ON public.items(status, type);
CREATE INDEX IF NOT EXISTS idx_items_user_status ON public.items(user_id, status);

-- Claims indexes
CREATE INDEX IF NOT EXISTS idx_claims_item_id ON public.claims(item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant_id ON public.claims(claimant_id);
CREATE INDEX IF NOT EXISTS idx_claims_status ON public.claims(status);
CREATE INDEX IF NOT EXISTS idx_claims_created_at ON public.claims(created_at);
-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_claims_item_status ON public.claims(item_id, status);

-- =====================================================
-- 14. STORAGE BUCKET SETUP (Run separately in Storage)
-- =====================================================
-- Note: Storage buckets must be created manually in Supabase Dashboard
-- 1. Go to Storage in Supabase Dashboard
-- 2. Create a new bucket named: item-images
-- 3. Make it PUBLIC
-- 4. Then run the storage-policies.sql file

-- =====================================================
-- 15. HELPER FUNCTIONS (Optional)
-- =====================================================
-- Function to get user's item count
CREATE OR REPLACE FUNCTION public.get_user_item_count(user_uuid UUID)
RETURNS INTEGER AS $$
BEGIN
    RETURN (
        SELECT COUNT(*)::INTEGER
        FROM public.items
        WHERE user_id = user_uuid
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get active items count
CREATE OR REPLACE FUNCTION public.get_active_items_count()
RETURNS INTEGER AS $$
BEGIN
    RETURN (
        SELECT COUNT(*)::INTEGER
        FROM public.items
        WHERE status = 'active'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- SCHEMA COMPLETE
-- =====================================================
-- Your database is now set up with:
-- ✓ Tables: profiles, items, claims
-- ✓ Row Level Security enabled
-- ✓ RLS Policies configured
-- ✓ Auto-update timestamps
-- ✓ Auto-create profile on signup
-- ✓ Performance indexes
-- ✓ Helper functions
-- 
-- Next steps:
-- 1. Create storage bucket 'item-images' in Supabase Dashboard
-- 2. Run storage-policies.sql for storage permissions
-- 3. Test registration and login
-- =====================================================

