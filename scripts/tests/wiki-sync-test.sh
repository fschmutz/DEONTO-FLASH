#!/usr/bin/env bash
#
# wiki-sync-test.sh: what scripts/wiki-sync.sh publishes, against a local
# bare repository standing in for <repo>.wiki.git (no network, no token).
#
# Plain bash, on the shared harness scripts/tests/lib.sh. Each case builds a
# source repository with committed wiki pages, runs the sync into a fresh
# bare "wiki" remote, and reads back what landed there. The cases that matter:
# a gitignored file under wiki/ is never published, and a run with an
# untracked or uncommitted change under wiki/ is refused (it once copied the
# working tree, so a stray export or a draft reached the GitHub wiki).
#
# Git runs without the global and system config, so no push guard, alias or
# hook of the machine running the suite is involved.
#
#   scripts/tests/wiki-sync-test.sh
#
# Exit 0 when every case holds, 1 otherwise.
#
set -uo pipefail

cd "$(dirname "$0")/../.." || exit 1

readonly SCRIPT="scripts/wiki-sync.sh"

# shellcheck source=lib.sh
. scripts/tests/lib.sh

export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
unset GITHUB_SHA
readonly ID=(-c user.name=Tester -c user.email=tester@example.com -c init.defaultBranch=master)

# setup DIR: DIR/src, a repository with two committed wiki pages and a
# gitignored export beside them, and DIR/wiki.git, its wiki remote holding one
# page saved through the UI.
setup() {
  local seed="$1/seed"
  mkdir -p "$1/src/scripts" "$1/src/wiki"
  cp "${SCRIPT}" "$1/src/scripts/"
  printf '%s\n' '# Home' >"$1/src/wiki/Home.md"
  printf '%s\n' '# Guide' >"$1/src/wiki/Guide.md"
  printf '%s\n' '*.csv' >"$1/src/.gitignore"
  git "${ID[@]}" -C "$1/src" init -q
  git "${ID[@]}" -C "$1/src" add -A
  git "${ID[@]}" -C "$1/src" commit -q -m "docs: the wiki"
  printf '%s\n' 'name,amount' >"$1/src/wiki/export.csv"
  git "${ID[@]}" init -q --bare "$1/wiki.git"
  git "${ID[@]}" init -q "${seed}"
  printf '%s\n' 'made in the UI' >"${seed}/Home.md"
  git "${ID[@]}" -C "${seed}" add -A
  git "${ID[@]}" -C "${seed}" commit -q -m "Initial Home page"
  git "${ID[@]}" -C "${seed}" push -q "$1/wiki.git" HEAD:master
}

# sync DIR: run the sync in DIR/src; sets status and last_output.
sync() {
  last_output="$(cd "$1/src" && WIKI_URL="$1/wiki.git" ./scripts/wiki-sync.sh 2>&1)"
  status=$?
}

# published DIR: the files on the wiki remote's branch, one per line.
published() {
  git -C "$1/wiki.git" ls-tree --name-only -r master
}

dir="${scratch}/clean"
setup "${dir}"
sync "${dir}"
if [ "${status}" -eq 0 ] && [ "$(published "${dir}" | tr '\n' ' ')" = "Guide.md Home.md " ]; then
  ok "a clean wiki/ is published as committed, the gitignored export left out"
else
  fail "a clean wiki/ is published as committed, the gitignored export left out (exit ${status}: $(published "${dir}" | tr '\n' ' '))" "${last_output}"
fi

dir="${scratch}/untracked"
setup "${dir}"
printf '%s\n' '# Draft' >"${dir}/src/wiki/Draft.md"
sync "${dir}"
if [ "${status}" -eq 1 ] && grep -qF "not committed" <<<"${last_output}" && ! published "${dir}" | grep -qx Draft.md; then
  ok "an untracked page under wiki/ is refused, not published"
else
  fail "an untracked page under wiki/ is refused, not published (exit ${status})" "${last_output}"
fi

dir="${scratch}/modified"
setup "${dir}"
printf '%s\n' '# Home, edited and not committed' >"${dir}/src/wiki/Home.md"
sync "${dir}"
if [ "${status}" -eq 1 ] && grep -qF "not committed" <<<"${last_output}" && [ "$(git -C "${dir}/wiki.git" show master:Home.md)" = "made in the UI" ]; then
  ok "an uncommitted edit under wiki/ is refused, the wiki left as it was"
else
  fail "an uncommitted edit under wiki/ is refused, the wiki left as it was (exit ${status})" "${last_output}"
fi

dir="${scratch}/deleted"
setup "${dir}"
git "${ID[@]}" -C "${dir}/src" rm -q wiki/Guide.md
git "${ID[@]}" -C "${dir}/src" commit -q -m "docs: drop the guide"
sync "${dir}"
if [ "${status}" -eq 0 ] && [ "$(published "${dir}" | tr '\n' ' ')" = "Home.md " ]; then
  ok "a page deleted in a commit is deleted from the wiki"
else
  fail "a page deleted in a commit is deleted from the wiki (exit ${status}: $(published "${dir}" | tr '\n' ' '))" "${last_output}"
fi

summary wiki-sync-test
