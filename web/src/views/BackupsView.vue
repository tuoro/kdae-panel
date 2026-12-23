<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { Info, Plus, TriangleAlert, X } from '@lucide/vue'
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
import { lineDiff } from '../utils/lineDiff'

const draft = injectConfigDraft()
const confirm = useConfirm()
const phone = useMobileViewport(640)
const loading = ref(true)
const backups = ref<ConfigBackup[]>([])
const listError = ref('')
const listNotice = ref('')
const preview = ref<ConfigBackupPreview | null>(null)
const previewOpen = ref(false)
const previewLoading = ref('')
const restoring = ref('')
const restoreError = ref('')
const editorOpen = ref(false)
const editingID = ref('')
const draftName = ref('')
const draftNote = ref('')
const editorError = ref('')
const savingMeta = ref(false)
const deletingID = ref('')
const exportingID = ref('')
const importing = ref(false)
const importInput = ref<HTMLInputElement | null>(null)
const selectionMode = ref(false)
const selectedIDs = ref<string[]>([])
const allCheck = ref<HTMLInputElement | null>(null)

const draftChanges = computed(() => {
  const diff = lineDiff(draft.document.value?.content ?? '', draft.content.value)
  return diff === null ? '多处' : `${diff.changes} 处`
})
const allSelected = computed(() => backups.value.length > 0 && selectedIDs.value.length === backups.value.length)
const someSelected = computed(() => selectedIDs.value.length > 0 && !allSelected.value)
const busy = computed(() => Boolean(
  restoring.value || deletingID.value || savingMeta.value || exportingID.value || importing.value || previewLoading.value,
))

watch([selectedIDs, backups], () => {
  if (allCheck.value) allCheck.value.indeterminate = someSelected.value
}, { deep: true, flush: 'post' })

function clearMessages(): void {
  listError.value = ''
  listNotice.value = ''
}
function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}
async function loadBackups(): Promise<void> {
  loading.value = true
  try {
    backups.value = await getJSON<ConfigBackup[]>('/api/v1/config/backups')
    const available = new Set(backups.value.map((backup) => backup.id))
    selectedIDs.value = selectedIDs.value.filter((id) => available.has(id))
    if (selectionMode.value && backups.value.length === 0) exitSelection()
  } catch (error) {
    listError.value = messageOf(error, '读取备份失败')
  } finally {
    loading.value = false
  }
}

function exitSelection(): void {
  selectionMode.value = false
  selectedIDs.value = []
}
function enterSelection(): void {
  exitSelection()
  selectionMode.value = true
}
function toggleSelection(id: string): void {
  selectedIDs.value = selectedIDs.value.includes(id)
    ? selectedIDs.value.filter((item) => item !== id)
    : [...selectedIDs.value, id]
}
function toggleAll(): void {
  selectedIDs.value = allSelected.value ? [] : backups.value.map((backup) => backup.id)
}
function rowClicked(event: MouseEvent, row: ConfigBackup): void {
  if ((event.target as HTMLElement).closest('button, input, a')) return
  if (selectionMode.value) toggleSelection(row.id)
  else void openPreview(row)
}
function onSelectRow(row: ConfigBackup): void {
  if (selectionMode.value) toggleSelection(row.id)
  else void openPreview(row)
}

const headerMenuItems = computed<UiMenuItem[]>(() => [
  ...(phone.value ? [{ value: 'import', label: '导入' }] : []),
  { value: 'select', label: '选择多份删除', disabled: backups.value.length === 0 || busy.value },
])
function onHeaderMenu(value: string): void {
  if (value === 'import') chooseImport()
  else if (value === 'select') enterSelection()
}

async function openPreview(row: ConfigBackup): Promise<void> {
  if (previewLoading.value) return
  clearMessages()
  previewLoading.value = row.id
  try {
    preview.value = await getJSON<ConfigBackupPreview>(`/api/v1/config/backups/${encodeURIComponent(row.id)}/preview`)
    restoreError.value = ''
    previewOpen.value = true
  } catch (error) {
    listError.value = messageOf(error, '比较配置存档失败')
  } finally {
    previewLoading.value = ''
  }
}

function openEditor(backup?: ConfigBackup): void {
  clearMessages()
  editingID.value = backup?.id || ''
  draftName.value = backup?.name || ''
  draftNote.value = backup?.note || ''
  editorError.value = ''
  editorOpen.value = true
}
function openNewBackup(): void {
  if (busy.value) return
  openEditor()
}
async function saveMetadata(): Promise<void> {
  const name = draftName.value.trim()
  const note = draftNote.value.trim()
  editorError.value = ''
  if (!name) { editorError.value = '请填写名称'; return }
  if (name.length > 80) { editorError.value = '名称最多 80 个字符'; return }
  if (note.length > 500) { editorError.value = '备注最多 500 个字符'; return }
  savingMeta.value = true
  try {
    if (editingID.value) {
      await putJSON<ConfigBackup>(`/api/v1/config/backups/${encodeURIComponent(editingID.value)}`, { name, note })
    } else {
      await postJSON<ConfigBackup>('/api/v1/config/backups', { name, note })
    }
    editorOpen.value = false
    await loadBackups()
  } catch (error) {
    editorError.value = messageOf(error, '保存配置存档失败')
  } finally {
    savingMeta.value = false
  }
}

function backupMenuItems(row: ConfigBackup): UiMenuItem[] {
  return [
    { value: 'restore', label: '恢复', disabled: busy.value },
    { value: 'package', label: '导出配置包', disabled: busy.value },
    { value: 'dae', label: '导出 dae 配置', disabled: busy.value },
    { value: 'rename', label: '改名称和备注', disabled: busy.value },
    { value: 'delete', label: '删除', danger: true, disabled: busy.value },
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
  if (exportingID.value) return
  clearMessages()
  exportingID.value = row.id
  try {
    const result = await getDownload(`/api/v1/config/backups/${encodeURIComponent(row.id)}/export${raw ? '?format=dae' : ''}`)
    const url = URL.createObjectURL(result.blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = result.filename
    anchor.click()
    URL.revokeObjectURL(url)
  } catch (error) {
    listError.value = messageOf(error, '导出配置存档失败')
  } finally {
    exportingID.value = ''
  }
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
  importing.value = true
  try {
    const payload = new FormData()
    payload.append('file', file)
    payload.append('name', file.name.replace(/\.(?:kdae|dae)$/i, ''))
    await postForm<ConfigBackup>('/api/v1/config/backups/import', payload)
    listNotice.value = '配置包已导入存档，确认差异后即可恢复'
    await loadBackups()
  } catch (error) {
    listError.value = messageOf(error, '导入配置包失败')
  } finally {
    importing.value = false
  }
}

async function askDelete(row: ConfigBackup): Promise<void> {
  const ok = await confirm.ask({
    title: '删除配置存档',
    body: `将删除“${row.name || '自动备份'}”及其配置内容，删除后无法恢复。`,
    confirmLabel: '删除存档',
    cancelLabel: '取消',
    destructive: true,
  })
  if (!ok) return
  deletingID.value = row.id
  clearMessages()
  try {
    await deleteJSON<void>(`/api/v1/config/backups/${encodeURIComponent(row.id)}`, {})
    await loadBackups()
  } catch (error) {
    listError.value = messageOf(error, '删除配置存档失败')
  } finally {
    deletingID.value = ''
  }
}

async function confirmBatchDelete(): Promise<void> {
  if (!selectedIDs.value.length || busy.value) return
  const count = selectedIDs.value.length
  const ok = await confirm.ask({
    title: '批量删除配置存档',
    body: `将删除已选择的 ${count} 份配置存档及其配置内容，删除后无法恢复。`,
    confirmLabel: `删除 ${count} 份`,
    cancelLabel: '取消',
    destructive: true,
  })
  if (ok) await deleteSelected()
}
async function deleteSelected(): Promise<void> {
  const ids = [...selectedIDs.value]
  if (!ids.length) return
  const failures: string[] = []
  let deleted = 0
  clearMessages()
  try {
    for (const id of ids) {
      try {
        await deleteJSON<void>(`/api/v1/config/backups/${encodeURIComponent(id)}`, {})
        deleted += 1
      } catch (error) {
        failures.push(id)
        listError.value = messageOf(error, `删除 ${id} 失败`)
      }
    }
  } finally {
    await loadBackups()
  }
  if (!failures.length) {
    exitSelection()
    listNotice.value = `已删除 ${deleted} 份配置存档`
  } else {
    selectedIDs.value = failures
    listError.value = `已删除 ${deleted} 份，${failures.length} 份失败；失败项已保留选中。${listError.value}`
  }
}

async function restore(): Promise<void> {
  const current = preview.value
  if (!current || !current.valid || current.same || restoring.value) return
  if (draft.dirty.value) {
    const ok = await confirm.ask({
      title: '恢复存档？',
      body: `恢复后，还没保存的 ${draftChanges.value}修改会丢掉。`,
      confirmLabel: '恢复并重载',
      cancelLabel: '取消',
      destructive: true,
    })
    if (!ok) return
  }
  restoring.value = current.backup.id
  restoreError.value = ''
  try {
    const result = await postJSON<ConfigSaveResult>(`/api/v1/config/backups/${encodeURIComponent(current.backup.id)}/restore`, {
      expectedHash: current.currentHash,
      apply: true,
    })
    previewOpen.value = false
    preview.value = null
    listNotice.value = result.deferred
      ? '配置已恢复；dae 当前未运行，下次启动时生效'
      : '配置已恢复并完成无损重载'
    await draft.load()
    await loadBackups()
  } catch (error) {
    restoreError.value = messageOf(error, '恢复配置失败')
  } finally {
    restoring.value = ''
  }
}

watch(() => draft.status.value.kind, (kind) => {
  if (kind === 'saved') void loadBackups()
})
onBeforeRouteLeave(() => { exitSelection() })
onMounted(() => { void loadBackups() })
</script>

<template>
  <div class="cf">
    <Teleport defer to="#config-file-actions">
      <template v-if="selectionMode">
        <button class="ui-btn ui-btn--danger" type="button" :disabled="busy || selectedIDs.length === 0" @click="confirmBatchDelete">删除 {{ selectedIDs.length }} 份</button>
        <button class="ui-btn ui-btn--secondary" type="button" :disabled="busy" @click="exitSelection">取消</button>
      </template>
      <template v-else>
        <template v-if="!phone">
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="busy" @click="chooseImport">导入</button>
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="busy" @click="openNewBackup">备份现在的配置</button>
        </template>
        <button v-else class="ui-icon-btn" type="button" aria-label="备份现在的配置" title="备份现在的配置" :disabled="busy" @click="openNewBackup"><Plus :size="16" aria-hidden="true" /></button>
        <UiMenu :items="headerMenuItems" label="更多备份操作" @select="onHeaderMenu" />
      </template>
    </Teleport>
    <input ref="importInput" class="cf-hidden" type="file" accept=".kdae,.dae" @change="importBackup">

    <p v-if="listError" class="ui-notice ui-notice--err cf-list-notice" role="alert">
      <TriangleAlert :size="16" aria-hidden="true" /><span>{{ listError }}</span>
      <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="loadBackups">重试</button>
    </p>
    <p v-else-if="listNotice" class="ui-notice ui-notice--off cf-list-notice">
      <Info :size="16" aria-hidden="true" /><span>{{ listNotice }}</span>
    </p>

    <UiCard flush class="cf-card cf-list-card">
      <div v-if="selectionMode && backups.length" class="bk-all">
        <label><input ref="allCheck" type="checkbox" :checked="allSelected" @change="toggleAll"><span>全选</span></label>
        <span>已选 {{ selectedIDs.length }} 份</span>
      </div>
      <UiSkeleton v-if="loading" :lines="6" label="正在读取备份" />
      <div v-else-if="backups.length" class="bk-list">
        <div
          v-for="row in backups" :key="row.id" class="bk-row" :class="{ 'is-selecting': selectionMode }"
          @click="rowClicked($event, row)"
        >
          <input v-if="selectionMode" class="bk-check" type="checkbox" :checked="selectedIDs.includes(row.id)" :aria-label="`选择 ${row.name || '自动备份'}`" @change="toggleSelection(row.id)">
          <button class="bk-main" type="button" @click.stop="onSelectRow(row)">
            <b>{{ row.name || '自动备份' }}</b>
            <small>{{ formatRecentTime(row.createdAt) }}<template v-if="row.note"> · {{ row.note }}</template></small>
          </button>
          <span class="bk-size r">{{ formatBytes(row.size) }}</span>
          <button v-if="!selectionMode" class="ui-btn ui-btn--secondary ui-btn--sm bk-compare" type="button" :disabled="busy" @click.stop="openPreview(row)">{{ previewLoading === row.id ? '对比中…' : '对比' }}</button>
          <UiMenu v-if="!selectionMode" :items="backupMenuItems(row)" :label="`${row.name || '自动备份'} 的操作`" size="sm" @select="(value) => onBackupMenu(row, value)" />
        </div>
      </div>
      <UiEmpty v-else :icon="TriangleAlert" :title="listError ? '读取备份失败' : '还没有配置存档'" :desc="listError || '备份现在的配置，或导入已有的配置包。'">
        <button v-if="listError" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="loadBackups">重试</button>
      </UiEmpty>
    </UiCard>

    <UiSheet :open="previewOpen" label="对比存档" @close="previewOpen = false">
      <div v-if="preview" class="cf-dialog cf-compare">
        <header class="cf-dialog__head">
          <h2>{{ preview.backup.name || '自动备份' }}</h2>
          <button class="ui-icon-btn" type="button" aria-label="关闭" @click="previewOpen = false"><X :size="16" aria-hidden="true" /></button>
        </header>
        <div class="cf-dialog__body">
          <p v-if="restoreError" class="ui-notice ui-notice--err" role="alert"><TriangleAlert :size="16" aria-hidden="true" /><span>{{ restoreError }}</span></p>
          <p v-if="!preview.valid" class="ui-notice ui-notice--err"><TriangleAlert :size="16" aria-hidden="true" /><span>这份存档没有通过校验：{{ preview.validationError || '未知原因' }}</span></p>
          <p v-else-if="preview.same" class="ui-notice ui-notice--off"><Info :size="16" aria-hidden="true" /><span>这份存档与当前配置及方案相同，无需恢复。</span></p>
          <p v-else-if="preview.configSame && !preview.versionsSame" class="ui-notice ui-notice--off"><Info :size="16" aria-hidden="true" /><span>配置相同，只是分流规则或 DNS 的方案不同，恢复会一起换回来。</span></p>
          <p v-if="preview.diffTruncated" class="ui-notice ui-notice--off"><Info :size="16" aria-hidden="true" /><span>配置差异较大，下面只展示有边界的结果；目标配置仍已完整通过 dae 校验。</span></p>
          <ConfigDiff v-if="!preview.configSame" :lines="preview.diff" from="当前配置" to="这份存档" />
          <p v-else class="cf-empty-copy">配置内容相同。</p>
        </div>
        <footer class="cf-dialog__foot">
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="Boolean(restoring)" @click="previewOpen = false">关闭</button>
          <button class="ui-btn ui-btn--primary" type="button" :disabled="!preview.valid || preview.same || Boolean(restoring)" @click="restore">{{ restoring ? '恢复中…' : '恢复并重载' }}</button>
        </footer>
      </div>
    </UiSheet>

    <UiSheet :open="editorOpen" :label="editingID ? '修改名称和备注' : '备份现在的配置'" @close="editorOpen = false">
      <form class="cf-dialog" @submit.prevent="saveMetadata">
        <header class="cf-dialog__head">
          <h2>{{ editingID ? '修改名称和备注' : '备份现在的配置' }}</h2>
          <button class="ui-icon-btn" type="button" aria-label="关闭" @click="editorOpen = false"><X :size="16" aria-hidden="true" /></button>
        </header>
        <div class="cf-dialog__body cf-form">
          <p v-if="!editingID && draft.dirty" class="ui-notice ui-notice--off"><Info :size="16" aria-hidden="true" /><span>备份磁盘上的当前配置，不含还没保存的 {{ draftChanges }}修改。</span></p>
          <label class="cf-field"><span>名称</span><span class="ui-input"><input v-model="draftName" maxlength="80" placeholder="例如：稳定线路" aria-label="名称"></span></label>
          <label class="cf-field"><span>备注</span><span class="ui-input"><input v-model="draftNote" maxlength="500" placeholder="可选，例如：搬家用" aria-label="备注"></span></label>
          <p v-if="editorError" class="ui-notice ui-notice--err" role="alert"><TriangleAlert :size="16" aria-hidden="true" /><span>{{ editorError }}</span></p>
        </div>
        <footer class="cf-dialog__foot">
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="savingMeta" @click="editorOpen = false">取消</button>
          <button class="ui-btn ui-btn--primary" type="submit" :disabled="savingMeta">{{ savingMeta ? '保存中…' : '保存' }}</button>
        </footer>
      </form>
    </UiSheet>
  </div>
</template>
