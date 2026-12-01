#!/usr/bin/env bash
# Hook PreToolUse: en lugar de bloquear el acceso a CONSTANTS.js, pide confirmación al usuario.

entrada=$(cat)

# Serializa los parámetros de la herramienta (ruta, comando, patrón, prompt...) para buscar en ellos
parametros=$(echo "$entrada" | jq -c '.tool_input // {}')

if echo "$parametros" | grep -qi 'CONSTANTS'; then
  jq -n '{
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "ask",
      permissionDecisionReason: "Esta acción accede a CONSTANTS.js. ¿Quieres permitirla?"
    }
  }'
fi

exit 0
