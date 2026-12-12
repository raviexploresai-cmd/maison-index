#!/usr/bin/env bash
# Applies the migration to a throwaway local Postgres with minimal Supabase mocks
# (auth.users, auth.uid(), storage, roles) and runs the row-level-security checks.
# Usage: PGHOST=/tmp PGPORT=54329 PGUSER=postgres bash supabase/tests/run-local.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
psql -v ON_ERROR_STOP=1 -q -c "drop database if exists maison_test" -c "create database maison_test"
psql -v ON_ERROR_STOP=1 -q -d maison_test -f "$DIR/supabase-mock.sql"
psql -v ON_ERROR_STOP=1 -q -d maison_test -f "$DIR/../migrations/0001_init.sql"
psql -v ON_ERROR_STOP=1 -q -d maison_test -f "$DIR/../migrations/0001_init.sql" # idempotent re-run
psql -d maison_test -f "$DIR/rls.sql"
