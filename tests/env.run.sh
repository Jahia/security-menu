#!/bin/bash
# Installs the modules in a Jahia that runs, then runs the tests. The test image starts this script.
# With the argument "notests", it installs the modules only.
set -euo pipefail
cd "$(dirname "$0")"
source ./set-env.sh

node provision.mjs
if [[ "${1:-}" == "notests" ]]; then
  exit 0
fi

result=0
NO_COLOR=1 yarn e2e:ci || result=$?
yarn report:merge && yarn report:html
exit "${result}"
