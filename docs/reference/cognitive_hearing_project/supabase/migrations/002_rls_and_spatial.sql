-- ==============================================================================
-- OBLIGE AI Screening Platform - Row-Level Security & Spatial RPC
-- Author: Shrey (Lead / Technical Architect) - Oct 19, 2026
-- ==============================================================================

-- 1. Enable Row-Level Security on Core Tables
ALTER TABLE institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE participant_demographics ENABLE ROW LEVEL SECURITY;
ALTER TABLE hearing_device_surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE care_institutions ENABLE ROW LEVEL SECURITY;

-- 2. Care Institutions are publicly readable by active screening sessions
CREATE POLICY care_inst_public_read ON care_institutions
    FOR SELECT USING (is_active = TRUE);

-- 3. Participants can be read/written if the session matches or staff has institutional role
CREATE POLICY participants_institution_isolation ON participants
    FOR ALL USING (
        -- Allow anonymous/public session insertion for direct web users
        auth.role() = 'anon' OR
        institution_id IS NULL OR
        institution_id = NULLIF(current_setting('app.current_institution_id', true), '')::UUID
    );

-- 4. PostGIS Spatial Discovery Function (Used by Step 6 Map Recommendation)
CREATE OR REPLACE FUNCTION get_nearby_clinics(
    user_lat DOUBLE PRECISION,
    user_lng DOUBLE PRECISION,
    radius_km DOUBLE PRECISION DEFAULT 15.0,
    filter_category TEXT DEFAULT '전체'
)
RETURNS TABLE (
    care_inst_id UUID,
    name VARCHAR(255),
    category VARCHAR(50),
    address TEXT,
    phone VARCHAR(50),
    rating DECIMAL(2,1),
    reviews_count INT,
    tags TEXT[],
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    distance_km DOUBLE PRECISION,
    opening_hours VARCHAR(255),
    doctor_info TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.care_inst_id,
        c.name,
        c.category,
        c.address,
        c.phone,
        c.rating,
        c.reviews_count,
        c.tags,
        c.latitude,
        c.longitude,
        ROUND((ST_Distance(c.location, ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography) / 1000.0)::numeric, 1)::DOUBLE PRECISION AS distance_km,
        c.opening_hours,
        c.doctor_info
    FROM care_institutions c
    WHERE c.is_active = TRUE
      AND (filter_category = '전체' OR c.category = filter_category)
      AND ST_DWithin(c.location, ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography, radius_km * 1000.0)
    ORDER BY distance_km ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
