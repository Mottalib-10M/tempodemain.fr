#!/bin/bash
# Relevé des jours EJP depuis le Mac mini : EDF (Akamai) répond 403 aux serveurs GitHub Actions.
# Lancé par launchd via ~/.releves/releve-ejp.sh (~/Library/LaunchAgents/fr.tempodemain.releve-ejp.plist) à 14 h 20, 16 h 20 et 5 h 15,
# heure de Paris ; ne fait rien hors saison (1er novembre - 31 mars). Travaille dans un clone dédié
# pour ne jamais toucher au dossier de travail. Le push relance le build et le déploiement sur GitHub.
set -euo pipefail
export PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin
mois=$(TZ=Europe/Paris date +%-m)
if [ "$mois" -gt 3 ] && [ "$mois" -lt 11 ]; then echo "hors saison EJP"; exit 0; fi
CLONE="${CLONE:-$HOME/.releves/tempodemain.fr}"
[ -d "$CLONE/.git" ] || git clone -q https://github.com/Mottalib-10M/tempodemain.fr.git "$CLONE"
cd "$CLONE"
git fetch -q origin main && git reset -q --hard origin/main
node scripts/data/fetch-ejp.mjs
if node -e 'process.exit(require("./src/data/ejp.json").fetched_ok ? 0 : 1)'; then
  git add src/data/ejp.json
  if ! git diff --cached --quiet; then
    git -c user.name="releve-ejp-mac" -c user.email="releve-ejp@users.noreply.github.com" commit -q -m "Jours EJP : relevé EDF du $(TZ=Europe/Paris date +%F) (Mac mini)"
    git push -q origin HEAD:main || { git pull -q --rebase origin main && git push -q origin HEAD:main; }
  fi
else
  echo "EDF injoignable : rien n'est commité" >&2; exit 1
fi
