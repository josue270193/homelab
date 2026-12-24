#!/usr/bin/env bash
# Redeploy only the IG DM tester (`app` + `web`) from the Forgejo registry (#167). It is the forced
# command of that repo's CI deploy key on the PC (authorized_keys `command=`, see docs/forgejo.md), so
# whatever the client asks for, this is all that key can run. Also fine to run by hand.
#
# Pulls both images, recreates only the containers whose image or config changed, and waits until they
# are healthy. Never touches `ollama`, git or the stack's compose.yaml: when that file changes in the
# ig-dm-tester repo, paste it into the Dockge stack.
#
# Env: DEPLOY_TIMEOUT (default 120) seconds to wait for healthy
set -euo pipefail

timeout=${DEPLOY_TIMEOUT:-120}
die() { printf 'deploy-ig-dm-tester: %s\n' "$*" >&2; exit 1; }

# The Dockge stack. Its folder name must match `name:` in its compose.yaml (README, "From the UI").
stack=$(dirname "$0")/../services/ig-dm-tester
[ -f "$stack/compose.yaml" ] || die "$stack/compose.yaml missing (create the stack in Dockge)"
cd "$stack"

# Ignore SSH_ORIGINAL_COMMAND: the client can't pick a service, tag or flag.
docker compose pull --quiet app web
if ! docker compose up -d --no-deps --wait --wait-timeout "$timeout" app web; then
  docker compose ps app web
  docker compose logs --tail 20 app web
  die "not healthy after ${timeout}s"
fi
docker image prune -f >/dev/null

docker compose ps app web --format 'deployed {{.Image}} ({{.Status}})'
