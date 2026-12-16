#!/usr/bin/env bash
# Dev only: wipe a DEV_TEST_PHONES user so E2E starts as a brand-new person. Usage: reset-test-user.sh +12025550143
set -euo pipefail
P="$1"
grep -q "DEV_TEST_PHONES=.*${P//+/\\+}" .env || { echo "not a test phone"; exit 1; }
grep -q '^APP_ENV=prod' .env && { echo "refusing in prod"; exit 1; }
mariadb gogetit <<SQL
SET @u := (SELECT id FROM users WHERE phone='$P');
DELETE FROM sessions WHERE user_id=@u; DELETE FROM magic_links WHERE user_id=@u; DELETE FROM passkeys WHERE user_id=@u;
DELETE FROM tasks WHERE user_id=@u; DELETE FROM goals WHERE user_id=@u; DELETE FROM milestones WHERE goal_id NOT IN (SELECT id FROM goals);
DELETE FROM plans WHERE user_id=@u; DELETE FROM pages WHERE user_id=@u; DELETE FROM entitlements WHERE user_id=@u;
DELETE FROM offers WHERE phone='$P'; DELETE FROM invite_codes WHERE owner_user_id=@u; DELETE FROM invite_requests WHERE phone='$P';
UPDATE invites SET invitee_user_id=NULL WHERE invitee_user_id=@u;
DELETE FROM commissions WHERE order_id IN (SELECT id FROM orders WHERE user_id=@u); DELETE FROM orders WHERE user_id=@u; UPDATE intake_sessions SET user_id=NULL WHERE user_id=@u;
DELETE FROM users WHERE id=@u;
SQL
echo "reset $P"
