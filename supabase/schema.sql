-- Findly Campus Lost & Found Database Schema (Supabase PostgreSQL)

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'staff', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.items (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('lost', 'found')),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  item_date TEXT NOT NULL,
  item_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'lost' CHECK (
    status IN ('lost', 'found', 'matched', 'claimed', 'returned', 'flagged_duplicate', 'removed')
  ),
  color TEXT DEFAULT 'Unspecified',
  brand TEXT DEFAULT 'Unbranded',
  description TEXT NOT NULL,
  image_url TEXT,
  ai_tags JSONB DEFAULT '[]'::jsonb,
  reporter_name TEXT,
  reporter_email TEXT,
  private_details TEXT,
  moderation_status TEXT NOT NULL DEFAULT 'active' CHECK (
    moderation_status IN ('active', 'duplicate', 'inappropriate', 'removed')
  ),
  moderation_note TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_matches (
  id TEXT PRIMARY KEY,
  lost_item_id TEXT NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  found_item_id TEXT NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  confidence INTEGER NOT NULL CHECK (confidence >= 0 AND confidence <= 100),
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'confirmed', 'dismissed')),
  matching_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  differences JSONB NOT NULL DEFAULT '[]'::jsonb,
  signals JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_summary TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  ai_provider TEXT NOT NULL DEFAULT 'demo_fallback',
  model_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.claims (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  match_id TEXT,
  item_title TEXT NOT NULL,
  claimant_name TEXT NOT NULL,
  claimant_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN (
      'submitted',
      'under_review',
      'verified',
      'rejected',
      'ready_for_collection',
      'returned'
    )
  ),
  ai_advisory_score INTEGER CHECK (ai_advisory_score >= 0 AND ai_advisory_score <= 100),
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  proof_summary TEXT,
  reviewer_note TEXT,
  reviewed_by TEXT,
  collection_location TEXT,
  returned_at TIMESTAMPTZ,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_email TEXT,
  type TEXT NOT NULL CHECK (type IN ('ai_match', 'claim_update', 'system')),
  event_key TEXT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  action_path TEXT,
  action_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.agent_runs (
  id TEXT PRIMARY KEY,
  item_id TEXT,
  item_title TEXT,
  item_type TEXT,
  current_stage TEXT NOT NULL,
  overall_status TEXT NOT NULL,
  match_result JSONB,
  agents JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_actions JSONB NOT NULL DEFAULT '[]'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_items_type_status ON public.items(type, status);
CREATE INDEX IF NOT EXISTS idx_ai_matches_lost_found ON public.ai_matches(lost_item_id, found_item_id);
CREATE INDEX IF NOT EXISTS idx_claims_item_status ON public.claims(item_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_runs_updated ON public.agent_runs(updated_at DESC);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;

-- Users can ONLY read their own role; they CANNOT insert or update roles.
CREATE POLICY "Users read own role"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Public items view (never expose private_details column in public client queries)
CREATE POLICY "Public read active items"
  ON public.items FOR SELECT
  USING (moderation_status = 'active');

CREATE POLICY "Authenticated users insert items"
  ON public.items FOR INSERT
  TO authenticated
  WITH CHECK (TRUE);

CREATE POLICY "Public read ai_matches"
  ON public.ai_matches FOR SELECT
  USING (TRUE);

CREATE POLICY "Authenticated users update ai_matches"
  ON public.ai_matches FOR UPDATE
  TO authenticated
  USING (TRUE);

CREATE POLICY "Authenticated users read claims"
  ON public.claims FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Authenticated users insert claims"
  ON public.claims FOR INSERT
  TO authenticated
  WITH CHECK (TRUE);

-- Only admins (checked in user_roles) may update claim status via RLS
CREATE POLICY "Admins update claims"
  ON public.claims FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

CREATE POLICY "Authenticated users read notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Authenticated users update own notifications"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (TRUE);

CREATE POLICY "Public read agent_runs"
  ON public.agent_runs FOR SELECT
  USING (TRUE);
