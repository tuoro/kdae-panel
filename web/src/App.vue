<script setup lang="ts">
import {
  NConfigProvider,
  NDialogProvider,
  NGlobalStyle,
  NMessageProvider,
  darkTheme,
  zhCN,
  dateZhCN,
  type GlobalThemeOverrides,
} from 'naive-ui'
import { RouterView } from 'vue-router'
import ConfirmDialog from './components/ConfirmDialog.vue'

// 主题色从 styles/tokens.css 与 style.css 的别名读取，两边永远是同一份定义。
// 不写死字面值：否则品牌色与组件库主色会各说各话，页面上同时出现两种强调色。
const rootTokens = getComputedStyle(document.documentElement)
const token = (name: string) => rootTokens.getPropertyValue(name).trim()

const themeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: token('--accent'),
    primaryColorHover: token('--accent-hover'),
    primaryColorPressed: token('--accent-pressed'),
    primaryColorSuppl: token('--accent'),
    bodyColor: token('--bg-page'),
    cardColor: token('--bg-raised'),
    // Select 等浮动菜单会传送到页面根节点，不能依赖所在卡片的背景。
    // 明确指定弹层表面，避免菜单只剩文字、看起来像透明背景。
    popoverColor: token('--bg-raised'),
    fontFamily: token('--font-sans'),
    fontFamilyMono: token('--font-mono'),
    // 圆角来自新令牌（--r-2 = 8px），避免组件库默认小圆角与自绘元素并存。
    borderRadius: token('--r-2'),
  },
}
</script>

<template>
  <NConfigProvider :theme="darkTheme" :theme-overrides="themeOverrides" :locale="zhCN" :date-locale="dateZhCN">
    <NGlobalStyle />
    <NMessageProvider>
      <NDialogProvider>
        <RouterView />
        <ConfirmDialog />
      </NDialogProvider>
    </NMessageProvider>
  </NConfigProvider>
</template>
