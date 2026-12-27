CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS makes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(120) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    country VARCHAR(100) NULL,
    founded_year INTEGER NULL,
    logo_url TEXT NULL,
    summary TEXT NULL,
    wikidata_qid VARCHAR(32) NULL UNIQUE,
    wikipedia_url TEXT NULL,
    source_license VARCHAR(100) NOT NULL DEFAULT 'CC0 / CC BY-SA 4.0',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_makes_name ON makes(name);

CREATE TABLE IF NOT EXISTS models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    make_id UUID NOT NULL REFERENCES makes(id) ON DELETE CASCADE,
    slug VARCHAR(160) NOT NULL,
    name VARCHAR(160) NOT NULL,
    body_style VARCHAR(80) NULL,
    segment VARCHAR(80) NULL,
    summary TEXT NULL,
    wikidata_qid VARCHAR(32) NULL UNIQUE,
    wikipedia_url TEXT NULL,
    source_license VARCHAR(100) NOT NULL DEFAULT 'CC0 / CC BY-SA 4.0',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_models_make_slug ON models(make_id, slug);
CREATE INDEX IF NOT EXISTS idx_models_make_id ON models(make_id);

CREATE TABLE IF NOT EXISTS generations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_id UUID NOT NULL REFERENCES models(id) ON DELETE CASCADE,
    slug VARCHAR(200) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    year_start INTEGER NULL,
    year_end INTEGER NULL,
    body_style VARCHAR(80) NULL,
    fuel_type VARCHAR(80) NULL,
    power_kw INTEGER NULL,
    co2_g_km INTEGER NULL,
    summary TEXT NULL,
    specs JSONB NOT NULL DEFAULT '{}'::jsonb,
    wikidata_qid VARCHAR(32) NULL UNIQUE,
    wikipedia_url TEXT NULL,
    source VARCHAR(64) NOT NULL DEFAULT 'wikidata',
    source_license VARCHAR(100) NOT NULL DEFAULT 'CC BY-SA 4.0',
    attribution_text TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_generations_model_id ON generations(model_id);
CREATE INDEX IF NOT EXISTS idx_generations_year_start ON generations(year_start);
CREATE INDEX IF NOT EXISTS idx_generations_fuel_type ON generations(fuel_type);

CREATE TABLE IF NOT EXISTS vehicle_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    generation_id UUID NOT NULL REFERENCES generations(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    thumb_url TEXT NULL,
    caption TEXT NULL,
    author VARCHAR(255) NULL,
    license VARCHAR(100) NOT NULL DEFAULT 'CC BY-SA 4.0',
    source_url TEXT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicle_media_generation_id ON vehicle_media(generation_id);

CREATE TABLE IF NOT EXISTS comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(32) NOT NULL DEFAULT 'global',
    entity_id UUID NULL,
    parent_id UUID NULL REFERENCES comments(id) ON DELETE CASCADE,
    user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    author VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    home_page TEXT NULL,
    title TEXT NOT NULL,
    votes INTEGER NOT NULL DEFAULT 0,
    attachment_name VARCHAR(255) NULL,
    attachment_type VARCHAR(64) NULL,
    attachment_size INTEGER NULL,
    attachment_data TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_entity ON comments(entity_type, entity_id, created_at DESC);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS comment_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    delta INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_comment_votes_comment_user ON comment_votes(comment_id, user_id);
