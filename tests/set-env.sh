#!/bin/bash
# The settings of the tests. Each one comes from the first of these places that gives it: a variable
# set before the call, the file .env, the file .env.example, the defaults below. Git ignores .env.
# A line of these files is KEY=value, without quotes. The password serves for these tests only.
load_settings() {
  local line key value
  while IFS= read -r line || [[ -n "${line}" ]]; do
    key="${line%%=*}"
    value="${line#*=}"
    if [[ "${key}" =~ ^[A-Z][A-Z0-9_]*$ && -z "${!key+set}" ]]; then
      export "${key}=${value}"
    fi
  done < "$1"
}

for settings in .env .env.example; do
  if [[ -f "${settings}" ]]; then
    load_settings "${settings}"
  fi
done

export JAHIA_IMAGE="${JAHIA_IMAGE:-jahia/jahia-ee:8.2.3.12}"
export TESTS_IMAGE="${TESTS_IMAGE:-jahia/security-menu:latest}"
export MANIFEST="${MANIFEST:-provisioning-manifest-build.yml}"
export JAHIA_HOST_PORT="${JAHIA_HOST_PORT:-8080}"
export JAHIA_DEBUG_HOST_PORT="${JAHIA_DEBUG_HOST_PORT:-8001}"
export JAHIA_URL="${JAHIA_URL:-http://localhost:${JAHIA_HOST_PORT}}"
# The name under which @jahia/cypress reads the address.
export JAHIA_PROCESSING_URL="${JAHIA_URL}"
export SUPER_USER_PASSWORD="${SUPER_USER_PASSWORD:-root1234}"
