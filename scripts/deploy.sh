#!/usr/bin/env bash
# Build Smartmouth ON the home server from the committed source (git archive | docker build -) and make its container
# again from the Unraid template (deploy/unraid/smartmouth.xml). The container is an ordinary Unraid one: Docker tab,
# Edit, Logs, Autostart. Needs only git + key-based SSH here; no local Docker.
#   scripts/deploy.sh            # deploy HEAD (commit first: uncommitted changes are not shipped)
#   SMARTMOUTH_TEMPLATE=replace scripts/deploy.sh    # also install the template from this repo again
set -euo pipefail
HOST=${SMARTMOUTH_HOST:-root@192.168.1.4}
PORT=8470
NAME=smartmouth
TEMPLATE=/boot/config/plugins/dockerMan/templates-user/my-$NAME.xml
AUTOSTART=/var/lib/docker/unraid-autostart
DOCKERMAN=/usr/local/emhttp/plugins/dynamix.docker.manager

cd "$(dirname "$0")/.."
TAG=$(git rev-parse --short HEAD)
[ -n "$(git status --porcelain)" ] && echo "note: uncommitted changes are NOT deployed (building $TAG)"

echo "==> building $NAME:$TAG on $HOST"
git archive --format=tar HEAD | ssh "$HOST" "docker build -q -t $NAME:$TAG -t $NAME:latest - >/dev/null && echo built"

# Files for the server are read from git (always LF); this Windows checkout may hold CRLF copies.
echo "==> settings file"
git show HEAD:deploy/init-env.sh | ssh "$HOST" "bash -s"

echo "==> Unraid template"
HAVE=$(ssh "$HOST" "test -f $TEMPLATE && echo yes || echo no")
if [ "$HAVE" = no ] || [ "${SMARTMOUTH_TEMPLATE:-keep}" = replace ]; then
  git show HEAD:deploy/unraid/smartmouth.xml | ssh "$HOST" "umask 077; cat > $TEMPLATE"
  echo "installed $TEMPLATE"
  if [ "$HAVE" = no ]; then
    # The Docker tab's Autostart switch is this list of names. Unraid starts the listed containers after a restart;
    # a container that is not on it stays stopped.
    ssh "$HOST" "grep -qE '^$NAME( |\$)' $AUTOSTART 2>/dev/null || echo $NAME >> $AUTOSTART"
    echo "autostart on"
  fi
else
  echo "kept the server's template (SMARTMOUTH_TEMPLATE=replace installs the repo's)"
fi

echo "==> making the container again"
# Unraid's own script, the one behind the Docker tab's update button: removes the container and makes it from the
# template, with the labels that make the Docker tab treat it as its own. It only starts a container that was running
# before, hence the start after it.
ssh "$HOST" "$DOCKERMAN/scripts/update_container $NAME >/dev/null 2>&1; docker start $NAME >/dev/null"

echo "==> waiting for /api/health"
for _ in $(seq 1 30); do
  if ssh "$HOST" "curl -fsS -m 3 http://127.0.0.1:$PORT/api/health" 2>/dev/null; then
    echo; echo "==> $NAME:$TAG is up at http://${HOST#*@}:$PORT (public: https://play.303.social)"
    exit 0
  fi
  sleep 2
done
echo "$NAME did not come up; logs:"; ssh "$HOST" "docker logs --tail 40 $NAME"; exit 1
