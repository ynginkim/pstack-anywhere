#!/bin/sh
[ -n "${ORCA_CLI_BIN_DIR:-}${ORCA_CLI_COMMAND:-}${ORCA_STRUCTURED_SESSION:-}" ] || exit 1
[ "${1:-}" = --surface ] || exit 0

set -- "${ORCA_CLI_COMMAND:-orca}" bot asks --environment local --json
if command -v timeout >/dev/null 2>&1; then
  set -- timeout -k 1 3 "$@"
elif command -v perl >/dev/null 2>&1; then
  set -- perl -e 'alarm 3; exec @ARGV or exit 1' -- "$@"
else
  echo unknown
  exit 0
fi

status=0
{ result=$("$@" 2>&1); } 2>/dev/null || status=$?
case "$status:$result" in
  0:*) echo bot; exit 0 ;;
  1:*"a bot lists only its own asks"*) ;;
  *) echo unknown; exit 0 ;;
esac

if [ -n "${ORCA_STRUCTURED_SESSION:-}${ORCA_AGENT_SESSION_ID:-}" ]; then
  echo chat
elif [ -n "${ORCA_TERMINAL_HANDLE:-}" ]; then
  echo terminal
else
  echo unknown
fi
