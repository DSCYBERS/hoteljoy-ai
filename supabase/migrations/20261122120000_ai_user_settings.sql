-- Per-user AI provider settings. The API key is encrypted before storage.
CREATE TABLE IF NOT EXISTS public.ai_user_settings (
  user_id TEXT PRIMARY KEY,
  openrouter_key_ciphertext TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_user_settings_updated_idx ON public.ai_user_settings (updated_at DESC);
COMMENT ON TABLE public.ai_user_settings IS 'Encrypted per-user AI provider settings. Plaintext API keys are never stored or returned.';
