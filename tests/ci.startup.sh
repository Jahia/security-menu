#!/bin/bash
# Starts Jahia in Docker, then runs the tests in Docker. The exit code is the result of the tests.
# With the argument "notests", it starts Jahia only.
set -euo pipefail
cd "$(dirname "$0")"
source ./set-env.sh

LICENSE_FILE=/tmp/license.xml
if [[ -z "${JAHIA_LICENSE:-}" ]]; then
  if [[ ! -r "${LICENSE_FILE}" ]]; then
    echo "No Jahia license: set JAHIA_LICENSE to the license in base64, or put the file in ${LICENSE_FILE}" >&2
    exit 1
  fi
  JAHIA_LICENSE="$(base64 -w0 "${LICENSE_FILE}")"
fi
export JAHIA_LICENSE

echo "Jahia ${JAHIA_IMAGE}, manifest ${MANIFEST}"
# A new container each time: an old one would still have the modules of the previous run.
docker compose up -d --force-recreate --renew-anon-volumes jahia
if [[ "${1:-}" != "notests" ]]; then
  result=0
  docker compose up --no-deps --exit-code-from cypress cypress || result=$?
  # Without the files of the previous run, a missing report cannot go unseen.
  mkdir -p results
  find results -type f -delete
  docker compose cp cypress:/home/jahians/results/. results/
  exit "${result}"
fi
