#!/bin/sh
# Joue add-whatsapp-clicks.sql sur un Postgres local JETABLE (jamais la vraie base) et lance les contrôles.
# Prérequis : Postgres 16 installé, grappe « 16 main » démarrée (pg_ctlcluster 16 main start), lancé en root ou avec sudo.
# Lancer depuis la racine du projet : sh tests/sql/run-whatsapp-clicks.sh
set -e
DB=albasse_whatsappclicks_test
run() { su postgres -c "psql -q -X -v ON_ERROR_STOP=1 -d $1" < "$2"; }
su postgres -c "dropdb --if-exists $DB"
su postgres -c "createdb $DB"
run $DB tests/sql/whatsapp-clicks-stubs.sql
run $DB add-whatsapp-clicks.sql
run $DB add-whatsapp-clicks.sql   # relancé : sans erreur ni doublon
run $DB tests/sql/whatsapp-clicks-checks.sql
su postgres -c "dropdb $DB"
