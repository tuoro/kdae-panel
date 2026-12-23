export interface User {
  id: number
  username: string
  createdAt: string
}

export interface AuthStatus {
  initialized: boolean
  authenticated: boolean
  user?: User
  csrfToken?: string
  expiresAt?: string
  bootstrapRequired?: boolean
  bootstrapAuthorized?: boolean
}

export interface DaeReport {
  binary: string
  available: boolean
  version?: string
  commands: Record<string, boolean>
  outlineSupported: boolean
  outlineVersion?: string
  problem?: string
  detectedAt: string
}

export type DiagnosticLevel = 'ok' | 'warning' | 'error' | 'unknown'

export interface DiagnosticItem {
  id: string
  category: string
  title: string
  level: DiagnosticLevel
  summary: string
  details?: string[]
  suggestion?: string
}

export interface DiagnosticReport {
  generatedAt: string
  overall: DiagnosticLevel
  counts: Record<DiagnosticLevel, number>
  items: DiagnosticItem[]
}

export interface OutlineElement {
  name?: string
  mapping?: string
  isArray?: boolean
  defaultValue?: string
  required?: boolean
  type?: string
  desc?: string
  structure?: OutlineElement[]
}

export interface DaeOutline {
  version: string
  leaves: string[]
  structure: OutlineElement[]
}

export interface ServiceStatus {
  name: string
  description?: string
  loadState?: string
  activeState?: string
  subState?: string
  unitFileState?: string
  mainPid?: number
  execMainStatus?: number
  activeSince?: string
  startedAt?: string
  memoryBytes?: number
  tasks?: number
  restarts?: number
  unitPath?: string
  suspended?: boolean
}

export interface NetworkInterface {
  name: string
  addresses?: string[]
}

export interface ConfigDocument {
  path: string
  content: string
  hash: string
  size: number
  mode: string
  modifiedAt: string
}

export interface ConfigSaveResult {
  hash: string
  backupId?: string
  applied: boolean
  deferred?: boolean
  savedAt: string
  rolledBack: boolean
}

export interface ConfigBackup {
  id: string
  hash: string
  size: number
  createdAt: string
  sourcePath: string
  name?: string
  note?: string
  dnsVersions: number
  routingVersions: number
}

export type ConfigSectionKind = 'dns' | 'routing'

export interface ConfigSectionVersion {
  id: string
  kind: ConfigSectionKind
  name: string
  content: string
  hash: string
  createdAt: string
  updatedAt: string
}

export interface ConfigSectionVersions {
  schemaVersion: number
  versions: ConfigSectionVersion[]
}

export interface ConfigDiffLine {
  kind: 'context' | 'add' | 'remove' | 'skip'
  oldLine?: number
  newLine?: number
  text: string
  skipCount?: number
}

export interface ConfigBackupPreview {
  backup: ConfigBackup
  currentHash: string
  currentPresent: boolean
  same: boolean
  configSame: boolean
  versionsSame: boolean
  valid: boolean
  validationError?: string
  diff: ConfigDiffLine[]
  diffTruncated?: boolean
}

export type UpstreamSource = 'official' | 'kdae'

export interface UpstreamVersion {
  source: UpstreamSource
  ref: string
  label: string
  description?: string
  publishedAt: string
  prerelease?: boolean
  installable: boolean
  note?: string
  expiresAt?: string
  cached?: boolean
  cachedOnly?: boolean
  cachedAt?: string
  cachedBytes?: number
}

/** /api/v1/dae/versions：读不到上游也 200，error 写原因，limited 表示只剩已下载的本地版本。 */
export interface VersionListResponse {
  versions: UpstreamVersion[]
  error?: string
  limited?: boolean
}

export interface InstalledState {
  source?: UpstreamSource
  ref?: string
  label?: string
  platform?: string
  version?: string
  installedAt?: string
  sha256?: string
}

export interface InstallStatus {
  binaryPath?: string
  /** @deprecated 兼容旧客户端的首选构建标识。 */
  platform: string
  architecture?: string
  preferredPlatform?: string
  ready: boolean
  present: boolean
  version?: string
  managed?: InstalledState
  drifted?: boolean
  rollbackAvailable: boolean
  serviceActive: boolean
  warnings?: string[]
  problem?: string
}

export interface InstallProvision {
  possible: boolean
  installed: boolean
  binaryPath: string
  configPath: string
  unitPath: string
  blockers?: string[]
  notes?: string[]
}

export type InstallPhase = 'idle' | 'downloading' | 'applying' | 'done' | 'failed'

export interface InstallJob {
  phase: InstallPhase
  source?: string
  ref?: string
  label?: string
  cached?: boolean
  startedAt?: string
  endedAt?: string
  error?: string
}

export interface GeoFile {
  name: string
  path?: string
  present: boolean
  size?: number
  modTime?: string
  /** 被 path 遮蔽的同名副本；dae 只读优先级最高的那一份。 */
  shadowed?: string[]
  /** 下一次更新时该文件的落盘位置。 */
  targetPath: string
}

export interface GeoResidual {
  path: string
  kind: 'temporary' | 'rollback'
  size: number
  modTime: string
  targetPath?: string
  restorable: boolean
  deletable: boolean
}

export type GeoSource = 'loyalsoldier' | 'v2fly' | `custom:${string}`

export interface GeoSourceInfo {
  source: GeoSource
  label: string
  /** 如实列出全部信任根；同一来源可能横跨多个仓库。 */
  repositories: string[]
  note: string
  custom?: boolean
}

export interface CustomGeoSource {
  id: string
  source: `custom:${string}`
  label: string
  geoipUrl: string
  geoipSha256Url: string
  geositeUrl: string
  geositeSha256Url: string
}

export type CustomGeoSourceInput = Omit<CustomGeoSource, 'id' | 'source'>

export interface GeoState {
  source: GeoSource
  repositories?: string[]
  tag: string
  updatedAt: string
}

export interface GeoStatus {
  sources: GeoSourceInfo[]
  /** 界面该预选的来源：用过就沿用上次那个，否则用内置默认。 */
  defaultSource: GeoSource
  targetDir: string
  searchPath: string[]
  files: GeoFile[]
  residuals?: GeoResidual[]
  updatable: boolean
  problem?: string
  managed?: GeoState
  warnings?: string[]
  /** active 时立即 reload；inactive 时文件在 dae 下次启动时读取。 */
  serviceState: 'active' | 'inactive' | 'unknown'
}

/** 面板自身的新版本检查结果；dev 构建或检查被关闭时 latest 为空。 */
export interface PanelUpdateCheck {
  current: string
  latest?: string
  updateAvailable: boolean
  checkedAt: string
  error?: string
}

/** 面板更新状态与可行性；enabled 只反映部署配置（KDAE_PANEL_ENABLE_SELF_UPDATE=false 才关闭），界面不能修改。 */
export interface PanelUpdateStatus {
  current: string
  binaryPath: string
  platform: string
  enabled: boolean
  channel: 'stable' | 'preview'
  updatable: boolean
  problem?: string
  previousPath?: string
}

export interface PanelUpdatePayload {
  check: PanelUpdateCheck
  status?: PanelUpdateStatus
  job?: InstallJob
}

/** GitHub Token 永不回传；前端只知道是否配置以及由谁管理。 */
export interface GitHubCredentialStatus {
  configured: boolean
  source?: 'environment' | 'panel'
}

/** 定时任务（订阅自动刷新 / geo 自动更新）的设置与执行状态，两个端点同构。 */
export interface ScheduleStatus {
  enabled: boolean
  intervalMinutes: number
  lastRunAt?: string
  lastError?: string
  nextRunAt?: string
}

export interface ManagedSubscriptionDefinition {
  tag: string
  url: string
  userAgent: string
}

export interface ManagedSubscription extends ManagedSubscriptionDefinition {
  localUrl: string
  updatedAt?: string
  lastError?: string
}

export interface ManagedSubscriptionsResponse {
  subscriptions: ManagedSubscription[]
}

export interface SubscriptionNode {
  name: string
  protocol?: string
  host?: string
  matches: number
}

export interface SubscriptionNodeSource {
  tag: string
  nodes: SubscriptionNode[]
  cachedAt: string
  skipped?: number
  problem?: string
}

export interface LogEntry {
  timestamp: string
  priority: number
  level: string
  message: string
  unit?: string
  pid?: string
  cursor: string
}

export interface ConnectionEntry {
  id: string
  /** 只有从 dae API 读取时才有；日志不知道连接是否还在。 */
  state?: 'active' | 'closed'
  at: string
  endedAt?: string
  network: 'tcp' | 'udp'
  client: string
  host?: string
  port?: number
  address?: string
  group?: string
  node?: string
  process?: string
  /** 省略表示不知道，和 0 不同。 */
  upload?: number
  download?: number
  uploadRate?: number
  downloadRate?: number
}

export interface ConnectionRate {
  upload: number
  download: number
}

export interface NativeAPIResult {
  changed: boolean
  restarted: boolean
  deferred: boolean
  reachable: boolean
  message: string
}

/** 一段等长区间内的新建连接数；at 是区间起点。空桶会被保留为 0。 */
export interface ConnectionBucket {
  at: string
  count: number
}

export interface ConnectionFacet {
  id: string
  label: string
  count: number
  note?: string
}

export interface ConnectionFacets {
  targets: ConnectionFacet[]
  clients: ConnectionFacet[]
}

export interface ConnectionsResponse {
  serviceRunning: boolean
  /** 连接记录的来源；logsOk 表示这个来源当前可读。 */
  source: 'api' | 'log'
  nativeApi: {
    supported: boolean
    enabled: boolean
    reachable: boolean
  }
  logsOk: boolean
  logLevel?: 'error' | 'warn' | 'info' | 'debug' | 'trace'
  requiredLogLevel: 'info' | 'debug'
  /** 配置里是否绑定了局域网或广域网接口；配置读不到时缺省。 */
  interfaceBound?: boolean
  dropped?: number
  truncated?: boolean
  /** 采集时读到的当前上下行速度；dae 停止或读不到时缺省。 */
  rate?: ConnectionRate
  summary: {
    windowEvents: number
    windowClients: number
    windowTargets: number
    /** 此刻进行中的连接数，只有来源是 API 时才有。 */
    activeConnections?: number
  }
  series?: ConnectionBucket[]
  /**
   * 曲线可信区间的起点。事件存储只从面板开始轮询才积累，早于这个时刻的桶
   * 是"面板不知道"而非"当时没有流量"，必须画成空白而不是零。
   * 存储为空时缺省，代表整个窗口都无从判断。
   */
  seriesSince?: string
  facets: ConnectionFacets
  groups: string[]
  entries?: ConnectionEntry[]
  /** 符合筛选条件的总数，不受 limit 影响。 */
  matched: number
  /** id 对应的连接，不受筛选和 limit 影响；找不到时缺省。 */
  selected?: ConnectionEntry
}

export type DaeGroupKind = 'select' | 'pin' | 'none'
export type DaeHealthState = 'healthy' | 'unavailable'
export type DaeProbeState = 'healthy' | 'unavailable' | 'unknown'

export interface DaeNodeHealth {
  state: DaeHealthState
  latencyMs: number | null
  /** dae 观测时间，Unix 秒。 */
  at: number | null
}

export interface DaeNode {
  id: string
  name: string
  protocol: string
  subscription: string
  tcp: DaeNodeHealth | null
  udp: DaeNodeHealth | null
}

export interface DaeGroup {
  id: string
  name: string
  /** config 里的 policy.native，例如 select(0)、min_moving_avg。 */
  policy: string
  kind: DaeGroupKind
  tcp: string | null
  udp: string | null
  pinned: boolean
  members: string[]
}

export interface DaeSubscription {
  tag: string
  nodes: number
  /** 上次成功的时间，没有是空的。 */
  updatedAt: string
  error: string
}

export interface DaeGroupsResponse {
  groups: DaeGroup[]
  nodes: DaeNode[]
  subscriptions: DaeSubscription[]
}

export interface DaeProbeResult {
  id: string
  state: DaeProbeState
  latencyMs: number | null
  at: number | null
  error: string
}

export interface DaeProbeResponse {
  results: DaeProbeResult[]
}

/** dae 最近一小时的流量桶；seconds 为 0 表示这段时间不知道，不等于流量为零。 */
export interface TrafficBucket {
  /** 桶起点的 Unix 秒。 */
  at: number
  upload: number
  download: number
  seconds: number
}

export interface TrafficRate {
  upload: number
  download: number
}

export interface TrafficOutbound {
  name: string
  active: number
  upload: number
  download: number
}

/** `/dae/traffic`：桶固定 24 个，rate 是请求时现读的速度。 */
export interface TrafficResponse {
  bucketSeconds: number
  buckets: TrafficBucket[]
  rate: TrafficRate | null
  outbounds: TrafficOutbound[]
}

export interface TraceRequest {
  network: string
  domain: string
  address: string
  port: number
  client: string
  clientPort: number
  process: string
}

export interface TraceRule {
  index: number
  text: string
  matched: boolean
}

export interface TraceResult {
  address: string
  outbound: string
  missing: string[]
  rules: TraceRule[]
}

export interface TraceLookup {
  type: string
  status: string
  upstream: string
  addresses: string[]
}

export interface TraceResponse {
  results: TraceResult[]
  lookups: TraceLookup[]
}

export interface DNSAnswer {
  type: string
  ttl: number
  data: string
}

export interface DNSRecord {
  id: string
  at: string
  name: string
  type: string
  client: string
  status: string
  cached: boolean
  upstream: string
  elapsedMs: number
  answers: DNSAnswer[]
}

export interface DNSLogResponse {
  reset: boolean
  records: DNSRecord[]
}

export interface DNSQueryResult {
  type: string
  status: string
  upstream: string
  elapsedMs: number
  answers: DNSAnswer[]
}

export interface DNSQueryResponse {
  results: DNSQueryResult[]
}

export interface DNSCacheResponse {
  entries: number
}

export interface DNSCacheFlushResponse {
  deleted: number
}
