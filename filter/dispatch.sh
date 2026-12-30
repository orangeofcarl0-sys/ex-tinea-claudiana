#!/bin/sh
# Git 2.53 dispatch. Do not use eval, source project files, or consume hook stdin.
set -eu
name=${0##*/}
root=@ROOT@
node=@NODE@
# During git init the first reference transaction runs before HEAD exists.
if [ "$name" = reference-transaction ]; then
    gd=${GIT_DIR:-.git}
    if [ -d "$gd/refs" ] && [ ! -f "$gd/commondir" ] && { [ ! -e "$gd/HEAD" ] || [ ! -d "$gd/objects" ]; }; then
        if [ -x "$gd/hooks/$name" ]; then exec "$gd/hooks/$name" "$@"; fi
        exit 0
    fi
fi
paths=$(git config --path --get-all core.hooksPath) || exit 1
previous=
while IFS= read -r item; do
    case "$item" in
        "$root/hooks"|"$root/hooks/") ;;
        *) previous=$item ;;
    esac
done <<EOF
$paths
EOF
if [ -z "$previous" ]; then
    common=$(git rev-parse --git-common-dir) || exit 1
    previous="$common/hooks"
fi
old="$previous/$name"
if [ -x "$old" ] && [ "$old" -ef "$0" ]; then
    echo '[CC guard] Recursive hook path refused.' >&2
    exit 1
fi
case "$name" in
    prepare-commit-msg|commit-msg|applypatch-msg)
        "$node" "$root/filter.cjs" "$1" || exit $?
        if [ -x "$old" ]; then
            "$old" "$@" || exit $?
            "$node" "$root/filter.cjs" "$1" || exit $?
        fi
        ;;
    *)
        if [ -x "$old" ]; then exec "$old" "$@"; fi
        ;;
esac
exit 0
