-- Private storage bucket for guest ID documents used by the guest form.
-- Policies for this bucket already exist in
-- 20260809134026_dbd979d9-fa90-458d-942e-b5f22d56b438.sql.
INSERT INTO storage.buckets (id, name, public)
VALUES ('guest-documents', 'guest-documents', false)
ON CONFLICT (id) DO NOTHING;
