-- Hemingway's Desk Database Schema
-- Run these SQL commands in your Supabase SQL Editor

-- Enable Row Level Security
ALTER DATABASE postgres SET "app.jwt_secret" TO 'your-jwt-secret';

-- Create the essays table
CREATE TABLE public.essays (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT,
    volume TEXT,
    number TEXT,
    content TEXT NOT NULL,
    target_word_count INTEGER DEFAULT 500,
    word_count INTEGER DEFAULT 0,
    folder TEXT NOT NULL CHECK (folder IN ('ideas', 'drafts', 'completed')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create an index on user_id for faster queries
CREATE INDEX essays_user_id_idx ON public.essays(user_id);

-- Create an index on updated_at for sorting
CREATE INDEX essays_updated_at_idx ON public.essays(updated_at DESC);

-- Enable Row Level Security on the essays table
ALTER TABLE public.essays ENABLE ROW LEVEL SECURITY;

-- Create policies for Row Level Security
-- Users can only see their own essays
CREATE POLICY "Users can view their own essays" ON public.essays
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own essays
CREATE POLICY "Users can insert their own essays" ON public.essays
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own essays
CREATE POLICY "Users can update their own essays" ON public.essays
    FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own essays
CREATE POLICY "Users can delete their own essays" ON public.essays
    FOR DELETE USING (auth.uid() = user_id);

-- Create a function to automatically set updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to automatically update the updated_at column
CREATE TRIGGER set_updated_at
    BEFORE UPDATE ON public.essays
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Optional: Create a view for essay statistics (optional)
CREATE VIEW public.user_essay_stats AS
SELECT
    user_id,
    COUNT(*) as total_essays,
    COUNT(*) FILTER (WHERE folder = 'ideas') as ideas_count,
    COUNT(*) FILTER (WHERE folder = 'drafts') as draft_count,
    COUNT(*) FILTER (WHERE folder = 'completed') as completed_count,
    AVG(word_count) as avg_word_count,
    SUM(word_count) as total_words
FROM public.essays
GROUP BY user_id;

-- Enable RLS on the stats view
ALTER VIEW public.user_essay_stats ENABLE ROW LEVEL SECURITY;

-- Policy for the stats view
CREATE POLICY "Users can view their own stats" ON public.user_essay_stats
    FOR SELECT USING (auth.uid() = user_id);

-- Optional: Create essay versions table for version history (future feature)
CREATE TABLE public.essay_versions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    essay_id UUID REFERENCES public.essays(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    word_count INTEGER DEFAULT 0,
    version_number INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(essay_id, version_number)
);

-- Index for version queries
CREATE INDEX essay_versions_essay_id_idx ON public.essay_versions(essay_id, version_number DESC);

-- Enable RLS on versions table
ALTER TABLE public.essay_versions ENABLE ROW LEVEL SECURITY;

-- Policies for versions table
CREATE POLICY "Users can view their own essay versions" ON public.essay_versions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own essay versions" ON public.essay_versions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Function to automatically create version on essay update (optional)
CREATE OR REPLACE FUNCTION public.create_essay_version()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create version if content actually changed
    IF OLD.content IS DISTINCT FROM NEW.content THEN
        INSERT INTO public.essay_versions (essay_id, user_id, content, word_count, version_number)
        SELECT 
            NEW.id,
            NEW.user_id,
            OLD.content,
            OLD.word_count,
            COALESCE(MAX(version_number), 0) + 1
        FROM public.essay_versions 
        WHERE essay_id = NEW.id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to create versions (optional - uncomment if you want automatic versioning)
-- CREATE TRIGGER create_essay_version_trigger
--     AFTER UPDATE ON public.essays
--     FOR EACH ROW
--     EXECUTE FUNCTION public.create_essay_version();
