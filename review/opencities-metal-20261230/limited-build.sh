#!/usr/bin/env bash
set -eu -o pipefail
# Stop Node public requests to GitHub while the optional metadata quota is exhausted.
# Scoped to this shell. Only localhost and the public merged list's host are direct.
if lsof -nP -iTCP:9 -sTCP:LISTEN | grep -q LISTEN;then echo 'Expected a closed port';exit 1;fi
export NODE_USE_ENV_PROXY=1
export HTTPS_PROXY=http://127.0.0.1:9 HTTP_PROXY=http://127.0.0.1:9
export NO_PROXY=127.0.0.1,localhost,opencities.dev
export https_proxy="$HTTPS_PROXY" http_proxy="$HTTP_PROXY" no_proxy="$NO_PROXY"
cd "$(dirname "$0")"
exec bash production.sh "${1:?Provide a city slug}"
