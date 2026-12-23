<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { Info, Plus, TriangleAlert } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import UiMenu, { type UiMenuItem } from '../components/ui/UiMenu.vue'
import ConfigDiff from '../components/config/ConfigDiff.vue'
import { deleteJSON, getDownload, getJSON, postForm, postJSON, putJSON } from '../api/client'
import type { ConfigBackup, ConfigBackupPreview, ConfigSaveResult } from '../types/api'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useConfirm } from '../composables/useConfirm'
import { useMobileViewport } from '../composables/useMobileViewport'
import { formatBytes, formatRecentTime } from '../utils/format'

const draft = injectConfigDraft()
const { userDirty, changes } = draft
const confirm = useConfirm()
const phone = useMobileViewport(640)
const loading = ref(true)
const backups = ref<ConfigBackup[]>([])
const listError = ref('')
const listNotice = ref('')
const preview = ref<ConfigBackupPreview | null>(null)
const restoreError = ref('')
const editor = ref<{ id: string; name: string; note: string } | null>(null)
const editorError = ref('')
const importInput = ref<HTMLInputElement | null>(null)
const selected = ref<Set<string> | null>(null)
const allCheck = ref<HTMLInputElement | null>(null)
const busy = ref('')

const isSelecting = computed(() => selected.value !== null)
const selectedCount = computed(() => selected.value?.size ?? 0)
const allSelected = computed(() => backups.value.length > 0 && selectedCount.value === backups.value.length)
const someSelected = computed(() => selectedCount.value > 0 && !allSelected.value)

watch([selected, backups], () => {
  if (allCheck.value) allCheck.value.indeterminate = someSelected.value
}, { flush: 'post' })

function clearMessages(): void {
  listError.value = ''
  listNotice.value = ''
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

async function run(
  key: string,
  fallback: string,
  task: () => Promise<void>,
  fail: (message: string) => void = (message) => { listError.value = message },
): Promise<void> {
  if (busy.value) return
  busy.value = key
  try {
    await task()
  } catch (error) {
    fail(messageOf(error, fallback))
  } finally {
    busy.value = ''
  }
}

async function loadBackups(): Promise<void> {
  loading.value = true
  try {
    backups.value = await getJSON<ConfigBackup[]>('/api/v1/config/backups')
    if (selected.value !== null) {
      const available = new Set(backups.value.map((backup) => backup.id))
      selected.value = backups.value.length
        ? new Set([...selected.value].filter((id) => available.has(id)))
        : null
    }
  } catch (error) {
    listError.value = messageOf(error, '读取备份失败')
  } finally {
    loading.value = false
  }
}

function exitSelection(): void {
  selected.value = null
}

function enterSelection(): void {
  selected.value = new Set()
}

function toggleSelection(id: string): void {
  if (selected.value === null) return
  const next = new Set(selected.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selected.value = next
}

function toggleAll(): void {
  selected.value = allSelected.value ? new Set() : new Set(backups.value.map((backup) => backup.id))
}

function isSelected(id: string): boolean {
  return selected.value?.has(id) ?? false
}

function onSelectRow(row: ConfigBackup): void {
  if (selected.value !== null) toggleSelection(row.id)
  else void openPreview(row)
}

const headerMenuItems = computed<UiMenuItem[]>(() => [
  ...(phone.value ? [{ value: 'import', label: '导入' }] : []),
  { value: 'select', label: '选择多份删除', disabled: backups.value.length === 0 || busy.value !== '' },
])

function onHeaderMenu(value: string): void {
  if (value === 'import') chooseImport()
  else if (value === 'select') enterSelection()
}

async function openPreview(row: ConfigBackup): Promise<void> {
  clearMessages()
  restoreError.value = ''
  await run(`preview:${row.id}`, '比较备份失败', async () => {
    preview.value = await getJSON<ConfigBackupPreview>(`/api/v1/config/backups/${encodeURIComponent(row.id)}/preview`)
  })
}

function openEditor(backup?: ConfigBackup): void {
  clearMessages()
  editorError.value = ''
  editor.value = { id: backup?.id || '', name: backup?.name || '', note: backup?.note || '' }
}

function openNewBackup(): void {
  openEditor()
}

async function saveMetadata(): Promise<void> {
  const current = editor.value
  if (!current) return
  const name = current.name.trim()
  const note = current.note.trim()
  editorError.value = ''
  if (!name) { editorError.value = '请填写名称'; return }
  if (name.length > 80) { editorError.value = '名称最多 80 个字符'; return }
  if (note.length > 500) { editorError.value = '备注最多 500 个字符'; return }
  await run('meta', '保存备份失败', async () => {
    if (current.id) {
      await putJSON<ConfigBackup>(`/api/v1/config/backups/${encodeURIComponent(current.id)}`, { name, note })
    } else {
      await postJSON<ConfigBackup>('/api/v1/config/backups', { name, note })
    }
    editor.value = null
    await loadBackups()
  }, (message) => { editorError.value = message })
}

function backupMenuItems(): UiMenuItem[] {
  const disabled = busy.value !== ''
  return [
    { value: 'restore', label: '恢复', disabled },
    { value: 'package', label: '导出配置包', disabled },
    { value: 'dae', label: '导出 dae 配置', disabled },
    { value: 'rename', label: '改名称和备注', disabled },
    { value: 'delete', label: '删除', danger: true, disabled },
  ]
}

function onBackupMenu(row: ConfigBackup, value: string): void {
  if (value === 'restore') void openPreview(row)
  else if (value === 'package') void exportBackup(row, false)
  else if (value === 'dae') void exportBackup(row, true)
  else if (value === 'rename') openEditor(row)
  else if (value === 'delete') void askDelete(row)
}

async function exportBackup(row: ConfigBackup, raw: boolean): Promise<void> {
  clearMessages()
  await run(`export:${row.id}`, '导出备份失败', async () => {
    const result = await getDownload(`/api/v1/config/backups/${encodeURIComponent(row.id)}/export${raw ? '?format=dae' : ''}`)
    const url = URL.createObjectURL(result.blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = result.filename
    anchor.click()
    URL.revokeObjectURL(url)
  })
}

function chooseImport(): void {
  if (busy.value) return
  importInput.value?.click()
}

async function importBackup(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  clearMessages()
  await run('import', '导入配置包失败', async () => {
    const payload = new FormData()
    payload.append('file', file)
    payload.append('name', file.name.replace(/\.(?:kdae|dae)$/i, ''))
    await postForm<ConfigBackup>('/api/v1/config/backups/import', payload)
    listNotice.value = '配置包已导入备份，确认差异后即可恢复'
    await loadBackups()
  })
}

async function askDelete(row: ConfigBackup): Promise<void> {
  const ok = await confirm.ask({
    title: '删除备份',
    body: `将删除“${row.name || '自动备份'}”及其配置内容，删除后无法恢复。`,
    confirmLabel: '删除',
    cancelLabel: '取消',
    destructive: true,
  })
  if (ok) await deleteBackups([row.id])
}

async function confirmBatchDelete(): Promise<void> {
  const ids = [...(selected.value ?? [])]
  if (!ids.length || busy.value) return
  const ok = await confirm.ask({
    title: '批量删除备份',
    body: `将删除已选择的 ${ids.length} 份备份及其配置内容，删除后无法恢复。`,
    confirmLabel: `删除 ${ids.length} 份`,
    cancelLabel: '取消',
    destructive: true,
  })
  if (ok) await deleteBackups(ids)
}

async function deleteBackups(ids: string[]): Promise<void> {
  if (!ids.length) return
  const batch = selected.value !== null
  clearMessages()
  await run('delete', '删除备份失败', async () => {
    const failures: string[] = []
    let deleted = 0
    let reason = ''
    for (const id of ids) {
      try {
        await deleteJSON<void>(`/api/v1/config/backups/${encodeURIComponent(id)}`, {})
        deleted += 1
      } catch (error) {
        failures.push(id)
        reason = messageOf(error, `删除 ${id} 失败`)
      }
    }
    await loadBackups()
    if (!failures.length) {
      selected.value = null
      listNotice.value = `已删除 ${deleted} 份备份`
    } else if (batch) {
      selected.value = new Set(failures)
      listError.value = `已删除 ${deleted} 份，${failures.length} 份失败；失败项已保留选中。${reason}`
    } else {
      listError.value = reason
    }
  })
}

async function restore(): Promise<void> {
  const current = preview.value
  if (!current || !current.valid || current.same || busy.value) return
  if (userDirty.value) {
    const ok = await confirm.ask({
      title: '恢复备份？',
      body: `恢复后，还没保存的 ${changes.value}修改会丢掉。`,
      confirmLabel: '恢复并重载',
      cancelLabel: '取消',
      destructive: true,
    })
    if (!ok) return
  }
  restoreError.value = ''
  await run('restore', '恢复配置失败', async () => {
    const result = await postJSON<ConfigSaveResult>(`/api/v1/config/backups/${encodeURIComponent(current.backup.id)}/restore`, {
      expectedHash: current.currentHash,
      apply: true,
    })
    preview.value = null
    listNotice.value = result.deferred
      ? '已恢复；dae 当前未运行，下次启动时生效'
      : '已恢复并重载'
    await draft.load()
    await loadBackups()
  }, (message) => { restoreError.value = message })
}

watch(() => draft.status.value.kind, (kind) => {
  if (kind === 'saved') void loadBackups()
})
onBeforeRouteLeave(() => { selected.value = null })
onMounted(() => { void loadBackups() })
</script>

<template>
  <div class="cf">
    <Teleport defer to="#config-file-actions">
      <template v-if="isSelecting">
        <button class="ui-btn ui-btn--danger" type="button" :disabled="busy !== '' || selectedCount === 0" @click="confirmBatchDelete">删除 {{ selectedCount }} 份</button>
        <button class="ui-btn ui-btn--secondary" type="button" :disabled="busy !== ''" @click="exitSelection">取消</button>
      </template>
      <template v-else>
        <template v-if="!phone">
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="busy !== ''" @click="chooseImport">导入</button>
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="busy !== ''" @click="openNewBackup">备份现在的配置</button>
        </template>
        <button v-else class="ui-icon-btn" type="button" aria-label="备份现在的配置" title="备份现在的配置" :disabled="busy !== ''" @click="openNewBackup"><Plus :size="16" aria-hidden="true" /></button>
        <UiMenu :items="headerMenuItems" label="更多备份操作" @select="onHeaderMenu" />
      </template>
    </Teleport>
    <input ref="importInput" class="visually-hidden" type="file" accept=".kdae,.dae" @change="importBackup">

    <p v-if="listError" class="ui-notice ui-notice--err cf-list-notice" role="alert">
      <TriangleAlert :size="16" aria-hidden="true" /><span>{{ listError }}</span>
      <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="loadBackups">重试</button>
    </p>
    <p v-else-if="listNotice" class="ui-notice ui-notice--off cf-list-notice">
      <Info :size="16" aria-hidden="true" /><span>{{ listNotice }}</span>
    </p>

    <UiCard flush class="cf-card">
      <div v-if="isSelecting && backups.length" class="bk-all">
        <label><input ref="allCheck" type="checkbox" :checked="allSelected" @change="toggleAll"><span>全选</span></label>
      </div>
      <UiSkeleton v-if="loading" :lines="6" label="正在读取备份" />
      <div v-else-if="backups.length" class="bk-list">
        <div v-for="row in backups" :key="row.id" class="bk-row" :class="{ 'is-selecting': isSelecting }">
          <input v-if="isSelecting" class="bk-check" type="checkbox" :checked="isSelected(row.id)" :aria-label="`选择 ${row.name || '自动备份'}`" @change="toggleSelection(row.id)">
          <button class="bk-main" type="button" @click="onSelectRow(row)">
            <b>{{ row.name || '自动备份' }}</b>
            <small>{{ formatRecentTime(row.createdAt) }}<template v-if="row.note"> · {{ row.note }}</template></small>
          </button>
          <span class="bk-size">{{ formatBytes(row.size) }}</span>
          <button v-if="!isSelecting" class="ui-btn ui-btn--secondary ui-btn--sm bk-compare" type="button" :disabled="busy !== ''" @click="openPreview(row)">{{ busy === `preview:${row.id}` ? '对比中…' : '对比' }}</button>
          <UiMenu v-if="!isSelecting" :items="backupMenuItems()" :label="`${row.name || '自动备份'} 的操作`" size="sm" @select="(value) => onBackupMenu(row, value)" />
        </div>
      </div>
      <UiEmpty v-else :icon="TriangleAlert" :title="listError ? '读取备份失败' : '还没有备份'" :desc="listError || '备份现在的配置，或导入已有的配置包。'">
        <button v-if="listError" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="loadBackups">重试</button>
      </UiEmpty>
    </UiCard>

    <UiSheet :open="preview !== null" label="对比备份" @close="preview = null">
      <div v-if="preview" class="cf-dialog">
        <header class="cf-dialog__head">
          <h2>{{ preview.backup.name || '自动备份' }}</h2>
        </header>
        <div class="cf-dialog__body">
          <p v-if="restoreError" class="ui-notice ui-notice--err" role="alert"><TriangleAlert :size="16" aria-hidden="true" /><span>{{ restoreError }}</span></p>
          <p v-if="!preview.valid" class="ui-notice ui-notice--err"><TriangleAlert :size="16" aria-hidden="true" /><span>这份备份没有通过校验：{{ preview.validationError || '未知原因' }}</span></p>
          <p v-else-if="preview.same" class="ui-notice ui-notice--off"><Info :size="16" aria-hidden="true" /><span>这份备份与当前配置及方案相同，无需恢复。</span></p>
          <p v-else-if="preview.configSame && !preview.versionsSame" class="ui-notice ui-notice--off"><Info :size="16" aria-hidden="true" /><span>配置相同，只是分流规则或 DNS 的方案不同，恢复会一起换回来。</span></p>
          <p v-if="preview.diffTruncated" class="ui-notice ui-notice--off"><Info :size="16" aria-hidden="true" /><span>配置差异较大，下面只展示有边界的结果；目标配置仍已完整通过 dae 校验。</span></p>
          <ConfigDiff v-if="!preview.configSame && !preview.same" :lines="preview.diff" from="当前配置" to="这份备份" />
        </div>
        <footer class="cf-dialog__foot">
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="busy === 'restore'" @click="preview = null">关闭</button>
          <button class="ui-btn ui-btn--primary" type="button" :disabled="!preview.valid || preview.same || busy !== ''" @click="restore">{{ busy === 'restore' ? '恢复中…' : '恢复并重载' }}</button>
        </footer>
      </div>
    </UiSheet>

    <UiSheet :open="editor !== null" :label="editor?.id ? '修改名称和备注' : '备份现在的配置'" @close="editor = null">
      <form v-if="editor" class="cf-dialog" @submit.prevent="saveMetadata">
        <header class="cf-dialog__head">
          <h2>{{ editor.id ? '修改名称和备注' : '备份现在的配置' }}</h2>
        </header>
        <div class="cf-dialog__body cf-form">
          <p v-if="!editor.id && userDirty" class="ui-notice ui-notice--off"><Info :size="16" aria-hidden="true" /><span>备份磁盘上的当前配置，不含还没保存的 {{ changes }}修改。</span></p>
          <label class="cf-form__field"><span>名称</span><span class="ui-input"><input v-model="editor.name" maxlength="80" placeholder="例如：稳定线路" aria-label="名称"></span></label>
          <label class="cf-form__field"><span>备注</span><span class="ui-input cf-textarea"><textarea v-model="editor.note" rows="4" maxlength="500" placeholder="可选，例如：搬家用" aria-label="备注"></textarea></span></label>
          <p v-if="editorError" class="ui-notice ui-notice--err" role="alert"><TriangleAlert :size="16" aria-hidden="true" /><span>{{ editorError }}</span></p>
        </div>
        <footer class="cf-dialog__foot">
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="busy === 'meta'" @click="editor = null">取消</button>
          <button class="ui-btn ui-btn--primary" type="submit" :disabled="busy === 'meta'">{{ busy === 'meta' ? '保存中…' : '保存' }}</button>
        </footer>
      </form>
    </UiSheet>
  </div>
</template>
