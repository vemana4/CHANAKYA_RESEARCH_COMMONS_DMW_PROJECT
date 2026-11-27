-- ==============================================================================
-- Chanakya Research Commons - Official University Schema & Provenance Architecture
-- Sourced directly from official institutional portals: https://chanakyauniversity.edu.in/
-- ==============================================================================

-- 1. Universities Table
CREATE TABLE IF NOT EXISTS universities (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    short_name VARCHAR(32) NOT NULL DEFAULT 'CU',
    legal_act TEXT NOT NULL,
    campus_address TEXT NOT NULL,
    city VARCHAR(64) NOT NULL DEFAULT 'Bengaluru',
    state VARCHAR(64) NOT NULL DEFAULT 'Karnataka',
    pincode VARCHAR(16) NOT NULL DEFAULT '562165',
    country VARCHAR(32) NOT NULL DEFAULT 'India',
    website VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(64) NOT NULL,
    chancellor VARCHAR(255),
    vice_chancellor VARCHAR(255),
    pro_vice_chancellor VARCHAR(255),
    registrar VARCHAR(255),
    logo_url TEXT,
    source_url TEXT NOT NULL,
    source_name VARCHAR(128) NOT NULL DEFAULT 'Chanakya University Official Portal',
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_OFFICIAL',
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Constituent Schools Table
CREATE TABLE IF NOT EXISTS schools (
    id VARCHAR(64) PRIMARY KEY,
    university_id VARCHAR(64) REFERENCES universities(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL UNIQUE,
    code VARCHAR(32) NOT NULL UNIQUE,
    dean_name VARCHAR(255) NOT NULL,
    dean_designation VARCHAR(255),
    description TEXT NOT NULL,
    core_thrusts TEXT[] DEFAULT '{}',
    source_url TEXT NOT NULL,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_OFFICIAL',
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Academic Departments Table
CREATE TABLE IF NOT EXISTS departments (
    id VARCHAR(64) PRIMARY KEY,
    school_id VARCHAR(64) REFERENCES schools(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(32) NOT NULL UNIQUE,
    description TEXT,
    source_url TEXT NOT NULL,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_OFFICIAL',
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Academic Programmes Table
CREATE TABLE IF NOT EXISTS programmes (
    id VARCHAR(64) PRIMARY KEY,
    school_id VARCHAR(64) REFERENCES schools(id) ON DELETE CASCADE,
    department_id VARCHAR(64) REFERENCES departments(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    degree_level VARCHAR(32) NOT NULL CHECK (degree_level IN ('UG', 'PG', 'Doctoral', 'Diploma')),
    duration_years NUMERIC(3,1) NOT NULL,
    specializations TEXT[] DEFAULT '{}',
    source_url TEXT NOT NULL,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_OFFICIAL',
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Verified Faculty Directory (Public Institutional Directory)
-- Note: Does NOT automatically generate login credentials for public faculty
CREATE TABLE IF NOT EXISTS faculty_profiles (
    id VARCHAR(64) PRIMARY KEY,
    school_id VARCHAR(64) REFERENCES schools(id) ON DELETE SET NULL,
    department_id VARCHAR(64) REFERENCES departments(id) ON DELETE SET NULL,
    full_name VARCHAR(255) NOT NULL,
    designation VARCHAR(255) NOT NULL,
    qualifications TEXT,
    academic_affiliations TEXT,
    research_areas TEXT[] DEFAULT '{}',
    profile_url TEXT,
    photo_url TEXT,
    source_url TEXT NOT NULL,
    source_name VARCHAR(128) NOT NULL DEFAULT 'Chanakya University Faculty Directory',
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_OFFICIAL',
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Research Centres of Excellence & Chairs
CREATE TABLE IF NOT EXISTS research_centres (
    id VARCHAR(64) PRIMARY KEY,
    university_id VARCHAR(64) REFERENCES universities(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(64) NOT NULL DEFAULT 'Centre for Excellence',
    director_or_chair VARCHAR(255),
    focus_areas TEXT[] DEFAULT '{}',
    description TEXT,
    source_url TEXT NOT NULL,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_OFFICIAL',
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Announcements & Institutional Happenings
CREATE TABLE IF NOT EXISTS announcements (
    id VARCHAR(64) PRIMARY KEY,
    university_id VARCHAR(64) REFERENCES universities(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(64) NOT NULL DEFAULT 'General',
    content TEXT NOT NULL,
    published_date DATE NOT NULL DEFAULT CURRENT_DATE,
    source_url TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_OFFICIAL',
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. University Events
CREATE TABLE IF NOT EXISTS university_events (
    id VARCHAR(64) PRIMARY KEY,
    university_id VARCHAR(64) REFERENCES universities(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    event_type VARCHAR(64) NOT NULL DEFAULT 'Academic Event',
    event_date DATE NOT NULL,
    venue TEXT NOT NULL DEFAULT 'Chanakya University Global Campus, Haraluru, Bengaluru',
    description TEXT,
    source_url TEXT NOT NULL,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_OFFICIAL',
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Verified Scholarly Publications Table
CREATE TABLE IF NOT EXISTS publications (
    id VARCHAR(64) PRIMARY KEY,
    title TEXT NOT NULL,
    authors TEXT[] NOT NULL DEFAULT '{}',
    year INTEGER NOT NULL,
    journal_or_venue TEXT NOT NULL,
    doi VARCHAR(128) UNIQUE,
    arxiv_id VARCHAR(64),
    abstract TEXT,
    citation_count INTEGER DEFAULT 0,
    school_name VARCHAR(255),
    primary_source VARCHAR(64) NOT NULL DEFAULT 'DOI',
    source_url TEXT NOT NULL,
    source_name VARCHAR(128) NOT NULL,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_OFFICIAL',
    last_verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Data Ingestion & Audit Logs
CREATE TABLE IF NOT EXISTS data_sources (
    id VARCHAR(64) PRIMARY KEY,
    source_name VARCHAR(128) NOT NULL,
    source_url TEXT NOT NULL,
    source_type VARCHAR(64) NOT NULL,
    license_type VARCHAR(64) DEFAULT 'Official Institutional Fair-Use',
    last_sync_at TIMESTAMPTZ DEFAULT NOW(),
    sync_status VARCHAR(32) DEFAULT 'HEALTHY',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS import_logs (
    id BIGSERIAL PRIMARY KEY,
    source_id VARCHAR(64) REFERENCES data_sources(id) ON DELETE CASCADE,
    records_processed INTEGER DEFAULT 0,
    records_added INTEGER DEFAULT 0,
    records_updated INTEGER DEFAULT 0,
    status VARCHAR(32) DEFAULT 'SUCCESS',
    notes TEXT,
    executed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Add Provenance Columns to Existing Tables (if not present)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='papers' AND column_name='verification_status') THEN
        ALTER TABLE papers ADD COLUMN verification_status VARCHAR(32) DEFAULT 'VERIFIED_OFFICIAL';
        ALTER TABLE papers ADD COLUMN source_url TEXT DEFAULT 'https://chanakyauniversity.edu.in/';
        ALTER TABLE papers ADD COLUMN last_verified_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='posts' AND column_name='verification_status') THEN
        ALTER TABLE posts ADD COLUMN verification_status VARCHAR(32) DEFAULT 'VERIFIED_USER_POST';
        ALTER TABLE posts ADD COLUMN last_verified_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='verification_status') THEN
        ALTER TABLE profiles ADD COLUMN verification_status VARCHAR(32) DEFAULT 'VERIFIED_MEMBER';
        ALTER TABLE profiles ADD COLUMN last_verified_at TIMESTAMPTZ DEFAULT NOW();
    END IF;
END $$;

-- 12. Enable RLS and create public read policies
ALTER TABLE universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE faculty_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_centres ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE university_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on universities" ON universities FOR SELECT USING (true);
CREATE POLICY "Allow public read on schools" ON schools FOR SELECT USING (true);
CREATE POLICY "Allow public read on departments" ON departments FOR SELECT USING (true);
CREATE POLICY "Allow public read on programmes" ON programmes FOR SELECT USING (true);
CREATE POLICY "Allow public read on faculty_profiles" ON faculty_profiles FOR SELECT USING (true);
CREATE POLICY "Allow public read on research_centres" ON research_centres FOR SELECT USING (true);
CREATE POLICY "Allow public read on announcements" ON announcements FOR SELECT USING (true);
CREATE POLICY "Allow public read on university_events" ON university_events FOR SELECT USING (true);
CREATE POLICY "Allow public read on publications" ON publications FOR SELECT USING (true);
CREATE POLICY "Allow public read on data_sources" ON data_sources FOR SELECT USING (true);
CREATE POLICY "Allow public read on import_logs" ON import_logs FOR SELECT USING (true);
