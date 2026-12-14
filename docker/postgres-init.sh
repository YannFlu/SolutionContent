#!/bin/sh
# Legt die Rollen der App an (einmalig beim ersten Start des Containers).
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<SQL
CREATE ROLE solutioncontent_app LOGIN NOBYPASSRLS PASSWORD '${SC_APP_DB_PASSWORD:-app-lokal}';
CREATE DATABASE solutioncontent_test OWNER ${POSTGRES_USER};
SQL
