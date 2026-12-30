#!/bin/sh
set -eu

# The bundled launcher installs beside itself. Leave the bot's skills untouched.
tools=$(dirname "$0")/../../../poteto-mode/scripts
stage=$(mktemp -d)
trap 'rm -r "$stage"' EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
cp -R "$tools/bootstrap.ts" "$tools/bun.lock" "$tools/package.json" "$tools/watch-pr" "$stage/"
bun "$stage/watch-pr/watch-pr" --status-only --max-query-errors 1 "$@"
