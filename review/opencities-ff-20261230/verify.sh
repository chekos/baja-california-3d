set -euo pipefail
upstream=https://github.com/william-wei-zhu/opencities.git
fork=https://github.com/chekos/opencities.git
main=ca30158235ec20e981168a5128f00c63cb0c87e7
export GIT_TERMINAL_PROMPT=0
work=$(mktemp -d)
echo "Isolated checkout in $work"
git init -q --bare "$work"
cd "$work"
git remote add origin "$upstream"
git remote add fork "$fork"
cat > proposed.txt <<'DATA'
tijuana bc5e0f74803d9f505d3d45e1eb5326ace4d3b627 6d76e4732d159df442de710e84727b5d35ba7450 07a85818495523cbf588930a95e19b2724143251 1504 2e8c2c9aa599e3a1d2958c616d86f115af7de1f5 17 29 atlas/revision-tijuana-20261230
mexicali 60b61947887251ceec74986555dfc3a069960411 2dd7e06f3acd37fc1794ae2a8b338eee4801cf99 11b62b76faefb9e61955af49895c39c658a68549 1484 6a6348770b5fb361a86bcc128bc538891ebf5f9e 13 25 atlas/revision-mexicali-20261230
playas-de-rosarito 22fa734ed363814ebea0d90d04ca8fa48fa9575a 687a678a7662e40b919b3cda1415b76035f3e3b8 7d6887dd5940df61a6495e97604a8fd512e9342d 1494 da9021439ff1e51452ea404875942df13c5e748f 20 26 atlas/revision-playas-de-rosarito-20261230-clean
DATA
git fetch -q --no-tags --filter=blob:none --depth=315 origin "$main:refs/review/base"
git fetch -q --no-tags --filter=blob:none --depth=9 fork $(awk '{print $3":refs/review/"$1}' proposed.txt)
live="40214a8e844a0252a501460818a9012f1daa679d"
git fetch -q --no-tags --filter=blob:none --depth=25 origin "$live:refs/review/advanced"
git merge-base --is-ancestor "$main" "$live"
git rev-list --count "$main..$live"
while read -r city old head expected pr common adds edits branch; do
 test "$(git rev-parse refs/review/$city)" = "$head"
 test "$(git merge-base --all "$main" "$head")" = "$common"
 git merge-base --is-ancestor "$old" "$head"
 echo "$city merge base $common"
 got="$(git merge-tree --write-tree "$main" "$head")"
 echo "$city integrated $got"
 test "$got" = "$expected"
 git diff-tree --no-commit-id --no-renames -r --raw "$common" "$head" > "$city.pr"
 git diff-tree --no-commit-id --no-renames -r --raw "$main" "$got" > "$city.expected"
 cmp "$city.pr" "$city.expected"
 git diff-tree --no-commit-id --no-renames -r --raw "$old" "$head" > "$city.advance"
 awk -F'\t' -v n="$adds" -v p="places/mx/$city/" 'index($2,p)!=1||$1!~/ A$/{bad=1}END{exit (bad||NR!=n)}' "$city.pr"
 awk -F'\t' -v n="$edits" -v p="places/mx/$city/" 'index($2,p)!=1{bad=1}END{exit (bad||NR!=n)}' "$city.advance"
 for commit in $(git rev-list "$old..$head");do
   git diff-tree -m --no-commit-id --name-only -r --no-renames "$commit" |awk -v p="places/mx/$city/" 'index($0,p)!=1{bad=1}END{exit bad}'
 done
 test "$(git rev-parse "$old:.github/workflows")" = "$(git rev-parse "$head:.github/workflows")"
 test "$(git rev-parse "$main:.github/workflows")" = "$(git rev-parse "$got:.github/workflows")"
 actual="$(git merge-tree --write-tree "$live" "$head")"
 echo "Tree on $live $actual"
 case "$city" in
   tijuana) test "$actual" = a953efb7814ffb08756ea2fbcf578db504d4e22b ;;
   mexicali) test "$actual" = 02450fe8dcca61ccc483c582c1282d0a1ecc0fff ;;
   playas-de-rosarito) test "$actual" = ecd17817991e6297d28dbb498b31bb25638633ac ;;
   *) exit 1 ;;
 esac
 git diff-tree --no-commit-id --no-renames -r --raw "$live" "$actual" > "$city.live"
 cmp "$city.pr" "$city.live"
 printf 'PR #%s %s place-only, %s original-to-candidate files, %s additions to main, exact workflow trees unchanged on both sides\n' "$pr" "$city" "$edits" "$adds"
done < proposed.txt
du -sh .
