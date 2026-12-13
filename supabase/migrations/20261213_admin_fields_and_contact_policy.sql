ALTER TABLE public.education
    ADD COLUMN IF NOT EXISTS education_level TEXT NOT NULL DEFAULT 'other',
    ADD COLUMN IF NOT EXISTS icon_name TEXT NOT NULL DEFAULT 'GraduationCap',
    ADD COLUMN IF NOT EXISTS is_current BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.certificates
    ADD COLUMN IF NOT EXISTS icon_name TEXT NOT NULL DEFAULT 'award';

ALTER TABLE public.skill_categories
    ADD COLUMN IF NOT EXISTS icon_name TEXT NOT NULL DEFAULT 'Layers3';

ALTER TABLE public.skills
    ADD COLUMN IF NOT EXISTS icon_name TEXT NOT NULL DEFAULT 'Code2';

DROP POLICY IF EXISTS "Anyone can insert contact message"
    ON public.contact_messages;

REVOKE INSERT ON TABLE public.contact_messages FROM anon, authenticated;
