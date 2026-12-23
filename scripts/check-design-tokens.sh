#!/usr/bin/env bash
# 样式里不许写死数值，一律用 tokens.css 里的变量。表每行「名称~排除(可空)~正则」；排除仅字体栈用（ERE 无反向先行，跳过 var(/inherit）。
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
rules=(
  '色值~~#[0-9a-fA-F]{3,8}\b'
  '字号~~font-size:[[:space:]]*[0-9.]+(px|rem|em)'
  '圆角~~border-radius:[[:space:]]*[0-9.]+(px|rem|%)'
  '字重~~font-weight:[[:space:]]*[0-9]+'
  '阴影~~box-shadow:[^;}]*(#[0-9a-fA-F]{3,8}|rgba?\()'
  '高度~~(^|[^a-z-])((min|max)-)?height:[[:space:]]*[0-9.]+px'
  '动画时长~~(transition|animation)[a-z-]*:[^;}]*[0-9]*\.?[0-9]+m?s\b'
  '字体栈~var\(|inherit~(^|[^a-z-])font(-family)?:[^;}]*'
)
status=0
for row in "${rules[@]}"; do
  IFS='~' read -r name exclude re <<< "$row"
  found=$(grep -rHnoE --include='*.css' --include='*.vue' --exclude=tokens.css --exclude=fonts.css "$re" web/src || true)
  if [[ -n $exclude ]]; then found=$(grep -vE "$exclude" <<< "$found" || true); fi
  if [[ -n $found ]]; then printf '✗ 写死的%s，请改用 tokens.css 里的变量：\n%s\n' "$name" "$found" >&2; status=1; fi
done
if (( status == 0 )); then echo '✓ 样式里没有写死的数值。'; fi
exit "$status"
