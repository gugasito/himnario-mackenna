#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
revision=1cfe254e8d25b15f37048c3730134686abe60335
command -v uv >/dev/null || { echo 'Instala uv antes de preparar Harness²: https://docs.astral.sh/uv/'; exit 1; }
mkdir -p .harness2
if [ ! -d .harness2/upstream/.git ]; then
  git clone https://github.com/google-research/harness2.git .harness2/upstream
fi
git -C .harness2/upstream fetch origin "$revision"
git -C .harness2/upstream checkout --detach "$revision"
uv venv --python 3.12 --allow-existing .harness2/venv
uv pip install --python .harness2/venv/bin/python -e .harness2/upstream
printf 'Harness² preparado en la revisión %s. Sin modelos ni credenciales.\n' "$revision"
