#!/usr/bin/env bash
# Validates migrations + seed + policy tests on a throwaway local Postgres (no Docker needed).
# Usage: supabase/tests/run.sh   (needs postgresql-16 binaries; runs as a non-root user via su if root)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; SB="$HERE/.."
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin | tail -1)}"
if [ "$(id -u)" = 0 ]; then exec su postgres -c "PGBIN=$PGBIN $0"; fi
DIR="$(mktemp -d)"; PORT=54999
trap '"$PGBIN/pg_ctl" -D "$DIR" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT
"$PGBIN/initdb" -D "$DIR" -A trust >/dev/null
"$PGBIN/pg_ctl" -D "$DIR" -o "-p $PORT -k $DIR" -l "$DIR/log" -w start >/dev/null
P="$PGBIN/psql -h $DIR -p $PORT -v ON_ERROR_STOP=1 -q -d postgres"
$P -f "$HERE/_stub.sql"
# seed.sql must run after the schema but before 0011 (which adds a user to the seeded workspace)
# and 0012 (whose trigger rejects the non-@volopay.co demo addresses), matching the live order.
SEEDED=0
for f in "$SB"/migrations/*.sql; do
  case "$(basename "$f")" in 20260101000011_*|20260101000012_*) [ $SEEDED = 1 ] || { echo "seed"; $P -f "$SB/seed.sql"; $P -f "$SB/seed_knowledge.sql"; SEEDED=1; };; esac
  echo "migrate $(basename "$f")"; $P -f "$f"
done
[ $SEEDED = 1 ] || { $P -f "$SB/seed.sql"; $P -f "$SB/seed_knowledge.sql"; }
if OUT=$($P -f "$HERE/policies.sql" 2>&1); then echo "$OUT" | grep -E 'ok -'; echo "ALL POLICY TESTS PASSED"
else echo "$OUT" | grep -E 'ok -|FAIL|ERROR'; echo "POLICY TESTS FAILED"; exit 1; fi
