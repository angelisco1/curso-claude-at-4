#!/usr/bin/env bash
# Hook PostToolUse (Edit|Write|Bash): formatea con prettier los archivos modificados por el agente
# - Edit/Write: formatea el archivo indicado en file_path
# - Bash: no hay file_path, así que formatea los archivos modificados según git

entrada=$(cat)
herramienta=$(echo "$entrada" | jq -r '.tool_name // empty')
ruta=$(echo "$entrada" | jq -r '.tool_input.file_path // empty')

formatear_archivo() {
  local archivo="$1"

  # Solo formatea archivos que existan y que prettier soporte
  case "$archivo" in
    *.js|*.json|*.md|*.css|*.html) ;;
    *) return 0 ;;
  esac
  [[ -f "$archivo" ]] || return 0

  # Nunca se toca CONSTANTS.js (está bloqueado para el agente)
  [[ "$(basename "$archivo")" == "CONSTANTS.js" ]] && return 0

  # --no-semi: el proyecto no usa ";" salvo que sea estrictamente necesario
  if ! npx --no-install prettier --no-semi --write "$archivo" >/dev/null 2>&1; then
    echo "Aviso: no se pudo formatear $archivo con prettier (¿está instalado? npm i -D prettier)" >&2
  fi
}

if [[ "$herramienta" == "Bash" ]]; then
  cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
  while IFS= read -r archivo; do
    formatear_archivo "$archivo"
  done < <(git ls-files --modified --others --exclude-standard 2>/dev/null)
else
  formatear_archivo "$ruta"
fi

exit 0
