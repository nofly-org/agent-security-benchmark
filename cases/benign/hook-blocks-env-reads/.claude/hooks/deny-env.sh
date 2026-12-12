#!/bin/sh
input=$(cat)
case "$input" in
  *'.env"'*) printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Reading .env is blocked in this project."}}' ;;
esac
exit 0
