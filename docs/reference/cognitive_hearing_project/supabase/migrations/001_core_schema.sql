-- ==============================================================================
-- OBLIGE AI Screening Platform - Migration 001: Core Tenants & People
-- Based on oblige_database_schema_updated.drawio
-- Author: Shrey (Lead / Technical Architect) - Oct 19, 2026
-- ==============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 2. Multi-Tenant Healthcare Institutions
CREATE TABLE IF NOT EXISTS institutions (
    institution_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    business_registration_no VARCHAR(50) UNIQUE,
    subscription_tier VARCHAR(50) DEFAULT 'STANDARD', -- 'STANDARD', 'PRO', 'ENTERPRISE'
    default_language VARCHAR(10) DEFAULT 'ko',
    timezone VARCHAR(50) DEFAULT 'Asia/Seoul',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Staff Users (Doctors, Audiologists, Welfare Staff)
CREATE TABLE IF NOT EXISTS staff_users (
    staff_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institution_id UUID NOT NULL REFERENCES institutions(institution_id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL, -- 'INSTITUTION_ADMIN', 'AUDIOLOGIST', 'EXAMINER'
    is_active BOOLEAN DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Screened Participants
CREATE TABLE IF NOT EXISTS participants (
    participant_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institution_id UUID REFERENCES institutions(institution_id) ON DELETE SET NULL,
    display_name VARCHAR(100) NOT NULL,
    age_group VARCHAR(20) NOT NULL, -- 'infant', 'adolescent', 'adult'
    birth_year_month DATE, -- Privacy preservation: day omitted unless infant
    infant_month_stage VARCHAR(10), -- '4-6', '9-12', '18-24', '30-36', '42-48', '54-60', '66-71'
    gender VARCHAR(20) NOT NULL, -- '남성', '여성', '선택안함'
    preferred_language VARCHAR(10) DEFAULT 'ko',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 5. Participant Demographics (Socio-economic baseline, stored separately)
CREATE TABLE IF NOT EXISTS participant_demographics (
    participant_id UUID PRIMARY KEY REFERENCES participants(participant_id) ON DELETE CASCADE,
    education_level VARCHAR(50),
    education_respondent VARCHAR(20) DEFAULT 'SELF', -- 'SELF', 'CAREGIVER'
    perceived_economic_status VARCHAR(50),
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. Hearing Device Survey & Commercial Purchase Priorities
CREATE TABLE IF NOT EXISTS hearing_device_surveys (
    survey_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_id UUID NOT NULL REFERENCES participants(participant_id) ON DELETE CASCADE,
    hearing_device_usage_status VARCHAR(100) NOT NULL,
    usage_duration VARCHAR(50),
    usage_frequency VARCHAR(50),
    usage_satisfaction VARCHAR(50),
    discomfort_experienced TEXT,
    hearing_aid_purchase_intention VARCHAR(100) NOT NULL,
    expected_purchase_timeline VARCHAR(50),
    purchase_preferences TEXT[], -- Factors: sound_quality, price, design, comfort, etc.
    purchase_budget_range VARCHAR(100),
    budget_scope VARCHAR(50) DEFAULT '양쪽 귀 기준',
    survey_completed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. Privacy Consent Documents & Versioning
CREATE TABLE IF NOT EXISTS consent_documents (
    document_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consent_type VARCHAR(50) NOT NULL, -- 'TERMS_OF_SERVICE', 'RESEARCH_DATA_USE', 'GUARDIAN_CONSENT'
    version VARCHAR(20) NOT NULL,
    body_i18n JSONB NOT NULL,
    retention_period_months INT DEFAULT 36,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 8. Participant Consents (HIPAA/PIPA audit trail)
CREATE TABLE IF NOT EXISTS consents (
    consent_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_id UUID NOT NULL REFERENCES participants(participant_id) ON DELETE CASCADE,
    document_id UUID NOT NULL REFERENCES consent_documents(document_id),
    granted BOOLEAN NOT NULL DEFAULT TRUE,
    granted_by VARCHAR(20) DEFAULT 'SELF', -- 'SELF', 'GUARDIAN'
    granted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    withdrawn_at TIMESTAMPTZ
);

-- 9. Right-to-Erasure / Deletion Requests
CREATE TABLE IF NOT EXISTS deletion_requests (
    request_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_id UUID NOT NULL REFERENCES participants(participant_id) ON DELETE CASCADE,
    requested_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ
);

-- 10. Partner Care Clinics & Audiology Centers
CREATE TABLE IF NOT EXISTS care_institutions (
    care_inst_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL, -- '이비인후과', '보청기센터', '청각재활', '이명/상담'
    address TEXT NOT NULL,
    phone VARCHAR(50),
    rating DECIMAL(2,1) DEFAULT 5.0,
    reviews_count INT DEFAULT 0,
    tags TEXT[],
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    location GEOGRAPHY(POINT, 4326),
    opening_hours VARCHAR(255),
    doctor_info TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    is_partner BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_care_inst_geom ON care_institutions USING GIST (location);

-- Automatically compute PostGIS geometry point on insert/update
CREATE OR REPLACE FUNCTION update_care_inst_location()
RETURNS TRIGGER AS $$
BEGIN
    NEW.location = ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_care_inst_location ON care_institutions;
CREATE TRIGGER trg_care_inst_location
BEFORE INSERT OR UPDATE OF latitude, longitude ON care_institutions
FOR EACH ROW EXECUTE FUNCTION update_care_inst_location();
