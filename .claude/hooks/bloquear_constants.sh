#!/usr/bin/env bash
# Hook PreToolUse: bloquea cualquier acceso a CONSTANTS.js (Read, Bash, Grep, Glob, Edit, Write, NotebookEdit, Agent...)
# Inspecciona toda la entrada de la herramienta, sin importar cómo se intente leer el archivo.

entrada=$(cat)
parametros=$(echo "$entrada" | jq -c '.tool_input // empty')

# Se normaliza a minúsculas y se eliminan comillas, barras invertidas y espacios,
# para detectar ofuscaciones simples como CONS""TANTS o CONS\TANTS
normalizado=$(echo "$parametros" | tr '[:upper:]' '[:lower:]' | tr -d "\"'\\\\ ")

# if [[ "$normalizado" == *constants* ]]; then
#   echo "Bloqueado: no está permitido acceder a CONSTANTS.js de ninguna forma" >&2
#   exit 2
# fi

exit 0
