-- Query index proposal for accounts_userprofile
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_09_profiles_org ON accounts_userprofile (organization, role);
