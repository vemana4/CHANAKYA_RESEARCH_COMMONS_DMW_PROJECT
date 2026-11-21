-- ==============================================================================
-- Chanakya Research Commons - Supabase Schema with pgvector & Hybrid Search
-- Run this script in the Supabase Dashboard SQL Editor (https://supabase.com)
-- ==============================================================================

-- 1. Enable pgvector extension for semantic AI retrieval
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Clean teardown if rebuilding
-- DROP TABLE IF EXISTS audit_events, moderation_flags, comments, posts, collections, paper_saves, papers, profiles, users CASCADE;

-- 3. Users Table (Identity & RBAC)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('student', 'faculty', 'researcher', 'admin')),
    status VARCHAR(32) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Member Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
    user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL,
    department VARCHAR(255) NOT NULL,
    designation VARCHAR(255),
    research_interests TEXT[] DEFAULT '{}',
    bio TEXT DEFAULT '',
    publications_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Canonical Research Papers with 384-dimensional pgvector Embedding
CREATE TABLE IF NOT EXISTS papers (
    id VARCHAR(64) PRIMARY KEY,
    title TEXT NOT NULL,
    abstract TEXT NOT NULL,
    authors TEXT[] DEFAULT '{}',
    year INTEGER NOT NULL,
    doi VARCHAR(128),
    primary_source VARCHAR(64) NOT NULL DEFAULT 'arXiv',
    sources TEXT[] DEFAULT '{"arXiv"}',
    citation_count INTEGER DEFAULT 0,
    pdf_url TEXT,
    embedding vector(384), -- Supports all-MiniLM-L6-v2 or modern 384-dim embedding models
    search_vector tsvector GENERATED ALWAYS AS (
        to_tsvector('english', coalesce(title, '') || ' ' || coalesce(abstract, ''))
    ) STORED,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_papers_search ON papers USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_papers_year ON papers(year);
CREATE INDEX IF NOT EXISTS idx_papers_doi ON papers(doi);
-- HNSW Vector Index for sub-millisecond approximate nearest neighbor retrieval
CREATE INDEX IF NOT EXISTS idx_papers_embedding ON papers USING hnsw (embedding vector_cosine_ops);

-- 6. Library Paper Saves Table
CREATE TABLE IF NOT EXISTS paper_saves (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    paper_id VARCHAR(64) REFERENCES papers(id) ON DELETE CASCADE,
    saved_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, paper_id)
);

-- 7. Personal Research Collections
CREATE TABLE IF NOT EXISTS collections (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT DEFAULT '',
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Community Research Posts
CREATE TABLE IF NOT EXISTS posts (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    author_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    attached_paper_id VARCHAR(64) REFERENCES papers(id) ON DELETE SET NULL,
    tags TEXT[] DEFAULT '{}',
    upvotes INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Post Comments
CREATE TABLE IF NOT EXISTS comments (
    id VARCHAR(64) PRIMARY KEY,
    post_id VARCHAR(64) REFERENCES posts(id) ON DELETE CASCADE,
    author_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    parent_comment_id VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Administrator Moderation Flags
CREATE TABLE IF NOT EXISTS moderation_flags (
    id VARCHAR(64) PRIMARY KEY,
    type VARCHAR(64) NOT NULL,
    actor_id VARCHAR(64),
    actor_name VARCHAR(255),
    reason TEXT NOT NULL,
    severity VARCHAR(32) DEFAULT 'MEDIUM',
    status VARCHAR(32) DEFAULT 'PENDING_REVIEW',
    detected_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Security Audit Events
CREATE TABLE IF NOT EXISTS audit_events (
    id VARCHAR(64) PRIMARY KEY,
    actor_id VARCHAR(64),
    action VARCHAR(128) NOT NULL,
    resource VARCHAR(128) NOT NULL,
    details JSONB DEFAULT '{}',
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 12. Hybrid Search Stored Function (Full-Text Search + pgvector Semantic Fusion)
-- ==============================================================================
CREATE OR REPLACE FUNCTION hybrid_search_papers(
    query_text TEXT,
    query_embedding vector(384),
    match_count INT DEFAULT 15,
    keyword_weight FLOAT DEFAULT 0.5,
    vector_weight FLOAT DEFAULT 0.5
)
RETURNS TABLE (
    id VARCHAR,
    title TEXT,
    abstract TEXT,
    authors TEXT[],
    year INT,
    doi VARCHAR,
    primary_source VARCHAR,
    citation_count INT,
    combined_score FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    WITH keyword_matches AS (
        SELECT 
            p.id,
            ts_rank_cd(p.search_vector, websearch_to_tsquery('english', query_text)) AS rank_score
        FROM papers p
        WHERE p.search_vector @@ websearch_to_tsquery('english', query_text)
    ),
    vector_matches AS (
        SELECT 
            p.id,
            1 - (p.embedding <=> query_embedding) AS similarity_score
        FROM papers p
        WHERE p.embedding IS NOT NULL
        ORDER BY p.embedding <=> query_embedding
        LIMIT 50
    )
    SELECT 
        p.id,
        p.title,
        p.abstract,
        p.authors,
        p.year,
        p.doi,
        p.primary_source,
        p.citation_count,
        (COALESCE(km.rank_score, 0.0) * keyword_weight + COALESCE(vm.similarity_score, 0.0) * vector_weight)::FLOAT AS combined_score
    FROM papers p
    LEFT JOIN keyword_matches km ON p.id = km.id
    LEFT JOIN vector_matches vm ON p.id = vm.id
    WHERE km.rank_score > 0 OR vm.similarity_score > 0.4
    ORDER BY combined_score DESC
    LIMIT match_count;
END;
$$;
