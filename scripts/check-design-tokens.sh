#!/usr/bin/env bash
# 设计 token 棘轮：字面量只许减少；表每行「名称~基线~排除(可空)~正则」，严格目录为零，其余比基线；排除仅字体栈用（ERE 无反向先行，跳过 var(/inherit）。
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
rules=(
  '字面量色值~0~~#[0-9a-fA-F]{3,8}\b'
  '字面量字号~0~~font-size:[[:space:]]*[0-9.]+(px|rem|em)'
  '字面量圆角~0~~border-radius:[[:space:]]*[0-9.]+(px|rem|%)'
  '字面量字重~10~~font-weight:[[:space:]]*[0-9]+'
  '字面量阴影~0~~box-shadow:[^;}]*(#[0-9a-fA-F]{3,8}|rgba?\()'
  '字面量高度~20~~(^|[^a-z-])((min|max)-)?height:[[:space:]]*[0-9.]+px'
  '字面量动画时长~1~~(transition|animation)[a-z-]*:[^;}]*[0-9]*\.?[0-9]+m?s\b'
  '旧变量名引用~153~~var\(--(bg-page|bg-raised|bg-deep|text-bright|text-muted|text-faint|accent-hover|accent-pressed|accent-contrast|accent-wash|ok|warn|danger|border|border-soft|border-strong|text-display|text-title|text-heading|text-body|text-meta|space-[1-6]|radius|font-sans|font-mono)\)'
  '字面量字体栈~0~var\(|inherit~(^|[^a-z-])font(-family)?:[^;}]*'
)
scope_files() {
  if [[ $1 == strict ]]; then
    find web/src/styles web/src/components/ui -type f \( -name '*.css' -o -name '*.vue' \) \
      ! -path 'web/src/styles/tokens.css' ! -path 'web/src/styles/fonts.css' -print0
  else
    find web/src -type f \( -name '*.css' -o -name '*.vue' \) \
      ! -path 'web/src/styles/tokens.css' ! -path 'web/src/styles/fonts.css' \
      ! -path 'web/src/styles/*' ! -path 'web/src/components/ui/*' -print0
  fi
}
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
count() { # 正则 范围 排除
  local re=$1 scope=$2 exclude=${3:-}
  { scope_files "$scope" | xargs -0 grep -HnoE "$re" 2>/dev/null || true; } \
    | { if [[ -n $exclude ]]; then grep -vE "$exclude" || true; else cat; fi; } > "$tmp"
  wc -l < "$tmp" | tr -d ' '
}
status=0
for row in "${rules[@]}"; do
  IFS='~' read -r name base exclude re <<< "$row"
  strict=$(count "$re" strict "$exclude")
  if (( strict > 0 )); then
    printf '✗ %s：styles/ 与 components/ui/（tokens.css、fonts.css 除外）有 %d 处：\n' "$name" "$strict" >&2
    cat "$tmp" >&2
    status=1
  fi
  now=$(count "$re" rest "$exclude")
  if (( now > base )); then
    printf '✗ %s：%d 处，超过基线 %d。新代码请使用 tokens.css 里的变量：\n' "$name" "$now" "$base" >&2
    cat "$tmp" >&2
    status=1
  elif (( now < base )); then
    printf '✓ %s：%d 处，低于基线 %d —— 请把脚本里的基线下调到 %d。\n' "$name" "$now" "$base" "$now"
  else
    printf '✓ %s：%d 处，与基线持平。\n' "$name" "$now"
  fi
done
if (( status > 0 )); then exit 1; fi
printf '✓ styles/ 与 components/ui/（tokens.css、fonts.css 除外）字面量：全部为零。\n'
