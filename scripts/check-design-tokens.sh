#!/usr/bin/env bash
# 设计 token 棘轮：样式里的字面量色值、字号、圆角、字重、阴影、高度、动画时长和旧别名引用只允许减少，不允许增加。
# styles/（tokens.css、fonts.css 除外）和 components/ui/ 整个目录必须为零；其余文件与基线比较。
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
cd "$root"

# 基线只描述其余文件，取改完后的实际值；随迁移进度只能下调，不能上调。
BASELINE_COLOR=0
BASELINE_SIZE=2
BASELINE_RADIUS=4
BASELINE_WEIGHT=39
BASELINE_SHADOW=0
BASELINE_HEIGHT=51
BASELINE_DURATION=2
BASELINE_OLD_NAME=473
BASELINE_FAMILY=0

sources() {
  # 用法：sources strict|rest 路径...；tokens.css 与 fonts.css 永远跳过。
  local mode=$1; shift
  if [[ "$mode" == rest ]]; then
    find "$@" -type f \( -name '*.css' -o -name '*.vue' \) \
      ! -path 'web/src/styles/tokens.css' ! -path 'web/src/styles/fonts.css' \
      ! -path 'web/src/styles/*' ! -path 'web/src/components/ui/*' -print0
  else
    find "$@" -type f \( -name '*.css' -o -name '*.vue' \) \
      ! -path 'web/src/styles/tokens.css' ! -path 'web/src/styles/fonts.css' -print0
  fi
}

scan() {
  local pattern=$1 mode=$2; shift 2
  local n
  n=$( { sources "$mode" "$@" | xargs -0 grep -ohE "$pattern" 2>/dev/null || true; } | wc -l || true )
  printf '%s' "${n// /}"
}

scan_durations() {
  local mode=$1; shift
  local n
  n=$( { sources "$mode" "$@" | xargs -0 grep -ohE '(transition|animation)[a-z-]*:[^;}]*' 2>/dev/null \
    | grep -oE '[0-9]*\.?[0-9]+m?s\b' || true; } | wc -l || true )
  printf '%s' "${n// /}"
}

scan_family() {
  local mode=$1; shift
  local n
  n=$( { sources "$mode" "$@" | xargs -0 grep -ohE '(^|[^a-z-])font(-family)?:[^;}]*' 2>/dev/null \
    | awk '!/:[[:space:]]*inherit/ && !/var\(/ { n++ } END { print n + 0 }' || true; } || true )
  printf '%s' "${n// /}"
}

color_pattern='#[0-9a-fA-F]{3,8}\b'
size_pattern='font-size:[[:space:]]*[0-9.]+(px|rem|em)'
radius_pattern='border-radius:[[:space:]]*[0-9.]+(px|rem|%)'
weight_pattern='font-weight:[[:space:]]*[0-9]+'
shadow_pattern='box-shadow:[^;}]*(#[0-9a-fA-F]{3,8}|rgba?\()'
height_pattern='(^|[^a-z-])((min|max)-)?height:[[:space:]]*[0-9.]+px'
old_pattern='var\(--(bg-page|bg-raised|bg-deep|text-bright|text-muted|text-faint|accent-hover|accent-pressed|accent-contrast|accent-wash|ok|warn|danger|border|border-soft|border-strong|text-display|text-title|text-heading|text-body|text-meta|space-[1-6]|radius|font-sans|font-mono)\)'

strict_paths=(web/src/styles web/src/components/ui)
rest_paths=(web/src)

strict_counts=(
  "$(scan "$color_pattern" strict "${strict_paths[@]}")"
  "$(scan "$size_pattern" strict "${strict_paths[@]}")"
  "$(scan "$radius_pattern" strict "${strict_paths[@]}")"
  "$(scan "$weight_pattern" strict "${strict_paths[@]}")"
  "$(scan "$shadow_pattern" strict "${strict_paths[@]}")"
  "$(scan "$height_pattern" strict "${strict_paths[@]}")"
  "$(scan_durations strict "${strict_paths[@]}")"
  "$(scan "$old_pattern" strict "${strict_paths[@]}")"
  "$(scan_family strict "${strict_paths[@]}")"
)
strict_labels=(色值 字号 圆角 字重 阴影 高度 动画时长 旧变量名 字体栈)
strict_bad=0
strict_detail=()
for i in "${!strict_counts[@]}"; do
  if (( strict_counts[i] > 0 )); then
    strict_detail+=("${strict_labels[i]} ${strict_counts[i]}")
    strict_bad=1
  fi
done
if (( strict_bad )); then
  printf '✗ styles/ 与 components/ui/（tokens.css、fonts.css 除外）仍有字面量：%s。\n' "${strict_detail[*]}" >&2
  exit 1
fi
printf '✓ styles/ 与 components/ui/（tokens.css、fonts.css 除外）字面量：全部为零。\n'

color=$(scan "$color_pattern" rest "${rest_paths[@]}")
size=$(scan "$size_pattern" rest "${rest_paths[@]}")
radius=$(scan "$radius_pattern" rest "${rest_paths[@]}")
weight=$(scan "$weight_pattern" rest "${rest_paths[@]}")
shadow=$(scan "$shadow_pattern" rest "${rest_paths[@]}")
height=$(scan "$height_pattern" rest "${rest_paths[@]}")
duration=$(scan_durations rest "${rest_paths[@]}")
old_name=$(scan "$old_pattern" rest "${rest_paths[@]}")
family=$(scan_family rest "${rest_paths[@]}")

status=0
report() {
  local name=$1 now=$2 base=$3
  if (( now > base )); then
    printf '✗ %s：%d 处，超过基线 %d。新代码请使用 tokens.css 里的变量。\n' "$name" "$now" "$base" >&2
    status=1
  elif (( now < base )); then
    printf '✓ %s：%d 处，低于基线 %d —— 请把脚本里的基线下调到 %d。\n' "$name" "$now" "$base" "$now"
  else
    printf '✓ %s：%d 处，与基线持平。\n' "$name" "$now"
  fi
}

report '字面量色值' "$color" "$BASELINE_COLOR"
report '字面量字号' "$size" "$BASELINE_SIZE"
report '字面量圆角' "$radius" "$BASELINE_RADIUS"
report '字面量字重' "$weight" "$BASELINE_WEIGHT"
report '字面量阴影' "$shadow" "$BASELINE_SHADOW"
report '字面量高度' "$height" "$BASELINE_HEIGHT"
report '字面量动画时长' "$duration" "$BASELINE_DURATION"
report '旧变量名引用' "$old_name" "$BASELINE_OLD_NAME"
report '字面量字体栈' "$family" "$BASELINE_FAMILY"

exit "$status"
