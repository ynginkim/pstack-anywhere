#!/bin/sh
[ -n "${ORCA_CLI_BIN_DIR:-}${ORCA_CLI_COMMAND:-}${ORCA_STRUCTURED_SESSION:-}" ] || exit 1
[ "${1:-}" = --surface ] || exit 0

# A dispatched worker can use either surface. Only its live preamble assigns that role.
if "${ORCA_CLI_COMMAND:-orca}" bot asks --json >/dev/null 2>&1; then
  echo bot
elif [ -n "${ORCA_STRUCTURED_SESSION:-}${ORCA_AGENT_SESSION_ID:-}" ]; then
  echo chat
elif [ -n "${ORCA_TERMINAL_HANDLE:-}" ]; then
  echo terminal
else
  echo unknown
fi
