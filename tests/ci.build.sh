#!/bin/bash
# Copies the module into artifacts/, and builds the image that runs the tests.
set -euo pipefail
cd "$(dirname "$0")"
source ./set-env.sh

# env.run.sh installs every jar of artifacts/, so an old one must not stay there.
mkdir -p artifacts
find artifacts -maxdepth 1 -name '*-SNAPSHOT.jar' -delete
cp ../target/*-SNAPSHOT.jar artifacts/

# The host network: with rootless Docker, name resolution in the default network can take longer
# than the 10 seconds that Corepack waits for Yarn.
docker build --network host -t "${TESTS_IMAGE}" .
