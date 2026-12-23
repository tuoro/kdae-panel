# HTTP API

所有接口以 `/api/v1` 为前缀，使用 UTF-8 JSON。除健康检查、认证状态、首次初始化和登录外，都需要有效会话。

## 通用约定

**CSRF**：登录、初始化和状态响应会返回 `csrfToken`。已登录的非只读请求必须带上：

```http
X-CSRF-Token: <csrfToken>
```

**会话 Cookie**：`kdae_panel_session`，`HttpOnly`、`SameSite=Strict`，可配置 `Secure`。

**错误格式**：

```json
{
  "error": {
    "code": "configuration_invalid",
    "message": "dae 配置校验失败：..."
  }
}
```

认证失败返回 `401`，CSRF 或来源检查失败返回 `403`，登录限速返回 `429` 并带 `Retry-After`。

**串行操作**：配置保存、备份恢复、服务控制等会改动状态的操作共用一把锁，已有操作执行时返回 `409 operation_in_progress`。

**异步任务**：dae 安装、Geo 更新、面板更新立即返回 `202` 和任务快照，客户端轮询对应的 `GET` 接口获取进度。dae 安装与 Geo 更新的任务阶段为 `downloading` → `applying` → `done` / `failed`。

## 认证

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/auth/status` | 初始化和登录状态 |
| `POST` | `/auth/bootstrap` | 用初始化链接中的 token 换取短时初始化 Cookie |
| `POST` | `/auth/setup` | 创建首个管理员，只能成功一次 |
| `POST` | `/auth/login` | 登录 |
| `POST` | `/auth/logout` | 注销当前会话 |
| `POST` | `/auth/password` | 修改密码并注销旧会话 |

未初始化时 `/auth/status` 返回 `bootstrapRequired: true`。前端从链接的 `#bootstrap=...` 片段读取 token，调用 `/auth/bootstrap` 换取有效期 10 分钟的初始化 Cookie，再用 `/auth/setup` 提交用户名和密码。

## dae 能力

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/health` | 面板健康状态和版本 |
| `GET` | `/dae/capabilities` | dae 可用性、版本和命令能力 |
| `GET` | `/dae/outline` | 当前 dae 的配置结构 |

## 配置

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/config` | 入口配置文本、SHA-256 和文件信息 |
| `POST` | `/config/validate` | 只校验，不保存 |
| `PUT` | `/config` | 保存，可选立即重载 |
| `GET` | `/config/section-versions` | 列出 DNS 和路由区块版本 |
| `POST` | `/config/section-versions` | 保存区块版本 |
| `PUT` | `/config/section-versions/{id}` | 更新区块版本 |
| `DELETE` | `/config/section-versions/{id}` | 删除区块版本 |
| `GET` | `/config/backups` | 列出自动备份和存档 |
| `POST` | `/config/backups` | 把当前配置保存为存档 |
| `POST` | `/config/backups/import` | 导入 `.kdae` 包或 `.dae` 文件为存档 |
| `PUT` | `/config/backups/{id}` | 修改存档名称和备注 |
| `DELETE` | `/config/backups/{id}` | 删除存档 |
| `GET` | `/config/backups/{id}/export` | 导出 `.kdae` 包（含配置和区块版本）；`?format=dae` 只导出配置原文 |
| `GET` | `/config/backups/{id}/preview` | 与当前配置比较，并用当前 dae 预先校验 |
| `POST` | `/config/backups/{id}/restore` | 恢复存档 |

### 保存配置

```json
{
  "content": "global { ... }\nrouting { fallback: direct }\n",
  "expectedHash": "读取时拿到的 SHA-256",
  "apply": true
}
```

- 入口配置已存在时 `expectedHash` 必填，不匹配返回 `409 configuration_conflict`；新建时必须为空。
- `apply` 默认 `true`。dae 未运行时仍然保存成功，响应带 `"deferred": true`，表示下次启动时生效。
- `managedSubscriptions` 可选：随本次保存一起生效的自定义 User-Agent 订阅列表，每条须先经过 `prepare`。列表无效返回 `400 managed_subscriptions_invalid`。

### 存档

创建和编辑存档：

```json
{ "name": "稳定线路", "note": "家庭网络使用" }
```

`name` 必填，最多 80 字符；`note` 可选，最多 500 字符。所有备份和存档共用上限：最多 50 份、总计 256 MiB，超出时删除最旧的。

区块版本的 `kind` 为 `dns` 或 `routing`，`content` 是不含外层声明的区块内容。导入只创建存档，不会覆盖当前配置。

恢复前应先调用 `preview`，响应包含：

| 字段 | 含义 |
|---|---|
| `same` | 配置和区块版本都与当前一致 |
| `configSame` / `versionsSame` | 分别比较配置和区块版本 |
| `valid` / 校验错误 | 当前 dae 是否接受该存档 |
| `diff` | 逐行差异，最多 4000 行；输入超过 5 万行时不生成差异，但仍会校验 |
| `currentHash` | 恢复请求要用的乐观锁 |

### 错误码

| HTTP | code | 含义 |
|---|---|---|
| `400` | `configuration_backup_invalid` | 存档名称或备注长度不符合要求 |
| `409` | `configuration_conflict` | 磁盘内容已经变化 |
| `422` | `configuration_invalid` | dae 拒绝候选配置 |
| `502` | `configuration_apply_failed` | 保存后重载失败，响应包含回滚状态 |

## 订阅

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/subscriptions/nodes` | 读取 dae 订阅缓存中的节点，供分组编辑器使用 |
| `GET` | `/subscriptions/managed` | 列出自定义 User-Agent 的订阅 |
| `POST` | `/subscriptions/managed/prepare` | 按草稿下载并校验一条订阅，不激活 |

`/subscriptions/nodes` 返回 `sources` 数组，每个来源有 `tag`、`cachedAt` 和 `nodes`。节点只有 `name`、`protocol`、`host` 和同名数量 `matches`，不含链接、密码或 UUID。单个缓存损坏或超限时，该来源带 `problem`，不影响其他来源。

`prepare` 请求体：

```json
{ "tag": "my-sub", "url": "https://example.com/sub", "userAgent": "clash-verge" }
```

`userAgent` 填 `Shadowrocket`、`clash-verge` 或 `FlClash` 时，面板下载用对应客户端真实的 UA，例如 `clash-verge/v2.6.0`；其他内容原样发送。

成功时返回订阅条目，其中 `localUrl` 是写入配置用的 `file://managed.d/...` 地址。订阅要在保存配置时通过 `managedSubscriptions` 字段一起提交才会生效。下载失败返回 `502 managed_subscription_prepare_failed`。

## dae 版本管理

显式设置 `KDAE_PANEL_ENABLE_DAE_INSTALL=false` 时，以下接口返回 `503 dae_install_disabled`。

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/dae/install` | 安装状态与当前任务 |
| `GET` | `/dae/versions?source=kdae\|official` | 上游与本地版本，`limit` 1–100，默认 30 |
| `POST` | `/dae/install` | 安装指定版本 |
| `DELETE` | `/dae/cache` | 删除本地缓存的版本 |
| `POST` | `/dae/rollback` | 回滚到上一版本 |
| `POST` | `/dae/uninstall` | 卸载 dae |

安装请求体：

```json
{ "source": "kdae", "ref": "30187784287", "label": "d63a0c1" }
```

`source` 只接受 `kdae` 和 `official`。`ref` 对 kdae 是构建编号，对官方是发布 tag。版本管理任务同一时刻只能有一个，重复提交返回 `409 install_in_progress`。

**版本列表**总是返回 `200`。读不到 GitHub 时 `versions` 只有已下载到本机的版本（`cachedOnly`），`error` 说明原因；原因是请求次数受限时，`limited` 为 `true`。

**安装状态**中三个平台字段含义不同，不能互相替代：

| 字段 | 含义 |
|---|---|
| `architecture` | CPU 架构 |
| `preferredPlatform` | 本机首选的发布资产（兼容字段 `platform` 与它相同） |
| `managed.platform` | 实际安装的资产；旧记录没有该字段，`drifted` 为真时也不再可信，应显示为未知 |

机器上还没有 dae 时，响应带 `provision` 字段，说明首次安装是否可行、会写入哪些路径。任务进行中不返回该字段，客户端应沿用上一次的值。

**版本列表**额外带 `cached`、`cachedAt`、`cachedBytes`；只在本地存在的版本带 `cachedOnly`。

**删除缓存**请求体为 `{ "source": "official", "ref": "v2.0.0" }`。当前正在使用的版本返回 `409 cached_version_in_use`，不存在返回 `404 cached_version_not_found`。

**卸载**请求体可省略，默认都不删除：

```json
{ "purgeConfig": false, "purgeGeo": false }
```

### GitHub Token

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/settings/github` | 是否已配置 Token，以及来源（`panel` / `environment`） |
| `PUT` | `/settings/github` | 保存 `{"token":"..."}`，立即生效 |
| `DELETE` | `/settings/github` | 清除面板保存的 Token；由环境变量管理时返回 `409` |

响应只包含 `configured` 和 `source`，不会返回 Token 本身。

## Geo 数据

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/dae/geo` | 文件状态、可选来源与当前任务 |
| `POST` | `/dae/geo` | 更新到指定来源的最新版 |
| `POST` | `/dae/geo/residuals/cleanup` | 清理异常中断留下的暂存文件 |
| `POST` | `/dae/geo/residuals/restore` | 正式文件缺失时，从回滚点恢复 |
| `GET` | `/dae/geo/sources` | 列出自定义来源 |
| `POST` | `/dae/geo/sources` | 添加自定义来源 |
| `PUT` | `/dae/geo/sources/{id}` | 修改自定义来源 |
| `DELETE` | `/dae/geo/sources/{id}` | 删除自定义来源 |

更新请求体可省略，省略时使用 `status.defaultSource`（上次使用的来源）：

```json
{ "source": "loyalsoldier" }
```

`source` 可以是 `loyalsoldier`、`v2fly` 或 `custom:<id>`，未知来源返回 `400 invalid_geo_source`。Geo 任务同一时刻只能有一个，重复提交返回 `409 geo_update_in_progress`。

保存自定义来源时，如果能确定是哪个字段不对，`error.details.field` 给出它的名字（例如 `geositeUrl`）。

`GET` 响应中：

- `status.sources`：可选来源；`status.searchPath`：dae 的查找顺序；
- 每个文件的实际路径、大小、写入位置 `targetPath`，以及被遮蔽的副本 `shadowed`。两个文件可能在不同目录，以各自的 `targetPath` 为准；
- `status.residuals`：异常中断留下的文件。恢复请求体为 `{ "path": "..." }`。

自定义来源请求体包含 `label`、`geoipUrl`、`geoipSha256Url`、`geositeUrl`、`geositeSha256Url`，都必须是公网 HTTPS。数据文件上限 64 MiB，校验文件上限 64 KiB。正在使用的来源不能删除。

## 定时任务

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` / `PUT` | `/schedule/reload` | 订阅定时刷新 |
| `GET` / `PUT` | `/schedule/geo` | Geo 定时更新 |

两组接口格式相同：

```json
{ "enabled": true, "intervalMinutes": 1440 }
```

响应另带 `lastRunAt`、`lastError`、`nextRunAt`。间隔范围为 5 分钟到 30 天。

- 下一次执行时间按"上次执行 + 间隔"计算，重启面板或提交相同设置不会重置倒计时；停机期间错过的会在启动一分钟后补做。
- 订阅刷新就是执行一次 `dae reload`，因此之前用 `apply: false` 保存但未应用的配置也会随之生效。
- Geo 定时更新沿用上次使用的来源，不会自动切换。
- 拿不到控制锁时跳过这一轮，原因写入 `lastError`。

## 面板更新

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/panel/update` | 新版本检查结果与更新状态 |
| `POST` | `/panel/update/check` | 立即检查新版本 |
| `PUT` | `/panel/update/preference` | 保存更新通道 |
| `POST` | `/panel/update` | 执行更新 |

- `check` 包含 `current`、`latest`、`updateAvailable`、`checkedAt`，失败时带 `error`。成功结果缓存 6 小时，失败缓存 15 分钟；手动检查有 1 分钟冷却。dev 构建和 `KDAE_PANEL_DISABLE_UPDATE_CHECK=true` 时不检查。
- `preference` 接受 `{"channel": "stable"|"preview"}`。`preview` 通道包含预发布版本。
- 执行更新可选 `{"version": "v2.0.1"}`，省略时使用检查到的最新版。更新被部署配置关闭时返回 `409 panel_self_update_disabled`。

## 服务、日志与诊断

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/service` | systemd 状态与资源数据 |
| `POST` | `/service/actions/start` | 启动 dae，并设为开机自启 |
| `POST` | `/service/actions/stop` | 停止 dae，并取消开机自启 |
| `POST` | `/service/actions/restart` | 重启 dae |
| `POST` | `/service/actions/reload` | 重载 dae；未运行时返回延后状态 |
| `POST` | `/service/actions/suspend` | 暂停 dae |
| `GET` | `/logs?limit=200` | 最近 1–500 条 journald 日志 |
| `GET` | `/host/interfaces` | 本机网络接口与地址 |
| `GET` | `/diagnostics/report` | 故障诊断报告 |
| `GET` | `/diagnostics/sysdump` | 导出 dae sysdump 归档 |

动作名和参数由服务端白名单决定，请求内容不能注入额外的命令参数。

诊断报告中每个检查项有 `level`（`ok` / `warning` / `error` / `unknown`）、摘要、详情和可选建议。单项检查失败只会让该项为 `unknown`，不会让整个报告失败。

## 连接

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/connections` | 最近 15 分钟的连接和统计；进行中的不论建立多久都在内 |
| `DELETE` | `/connections/{id}` | 断开一条连接 |
| `DELETE` | `/connections` | 断开所有符合条件的进行中连接，不带条件就是全部 |
| `POST` | `/connections/native-api` | 在 dae 配置里开启 `api` 段并重启 dae |

查询参数：

| 参数 | 含义 |
|---|---|
| `state` | `active` 或 `closed`；记录来自日志时忽略 |
| `q` | 搜索目标、地址、客户端、分组、节点和进程，不分大小写 |
| `group` / `client` / `target` | 与 `entries` 里的 `group` / `client` / `host` 完全相同 |
| `sort` | `speed` 或 `traffic`，从大到小，不知道的排最后；默认最近的在前 |
| `limit` | 1–2000，返回 `entries`；不带就没有 |
| `id` | 另外返回这一条，放在 `selected`；找不到时省略 |
| `buckets` | 1–240，返回 `series`；不带就没有 |

前三行是筛选条件，`GET` 和 `DELETE` 通用。它们只影响 `entries` 和 `matched`，其余字段都按全部连接统计。

`entries` 的每一项（不知道的字段省略，和 `0` 不同）：

| 字段 | 含义 |
|---|---|
| `id` | 编号，日志来源的由内容拼成 |
| `state` / `endedAt` | `active` 或 `closed`、结束时间；只有 dae 的 API 知道 |
| `at` / `network` / `client` / `process` | 建立时间、`tcp` 或 `udp`、客户端 IP、进程名 |
| `host` / `port` / `address` | 域名（没有就是 IP）、端口、实际连接的 `IP:端口`。一个 UDP 会话可以对应多个目标，这时三项都省略 |
| `group` / `node` | 出站分组、节点 |
| `upload` / `download` | 累计字节，只有进行中的 TCP 连接有 |
| `uploadRate` / `downloadRate` | 每秒字节，由前后两次采集的差值算出，第一次见到时没有 |

其余字段：

| 字段 | 含义 |
|---|---|
| `matched` | 符合条件的总数，不受 `limit` 限制 |
| `summary` | `windowEvents` 新建连接数、`windowClients` 客户端数、`windowTargets` 目标数、`activeConnections` 进行中的连接数（来自日志时省略） |
| `facets.clients` / `facets.targets` | 连接最多的 5 个；日志带 MAC 时按 MAC 合并同一台设备 |
| `groups` | 出现过的出站分组名 |
| `rate` | dae 最近一秒的上下行速度，读不到时省略 |
| `series` / `seriesSince` | 等长时间桶（`at`、`count`）和可信数据的起点，更早的桶表示"不知道" |
| `source` | 记录的来源：`api` 或 `log` |
| `nativeApi` | `supported` 当前 dae 有没有 API（仅在没开启时探测）；`enabled` 配置里是否开启；`reachable` 最近一次读取是否成功 |
| `logsOk` | 来源现在能不能读 |
| `serviceRunning` | dae 是否在运行 |
| `logLevel` / `requiredLogLevel` | 当前配置的日志级别，以及日志来源所需的最低级别。kdae 自 r1148、官方 dae 自 v2.1.0 起为 `debug`；确认是更早版本才为 `info` |
| `interfaceBound` | 生效配置（含 include）是否声明了非空的 `lan_interface` 或 `wan_interface`；读不到配置时省略 |
| `truncated` | 连接太多，记录不完整 |
| `dropped` | 无法解析的连接日志行数 |

`DELETE` 成功返回 `204`，连接已经不在也算成功。遇到第一个错误就停止并返回，错误码与[节点分组](#节点分组)相同。

`POST /connections/native-api` 不带请求体，返回 `changed`（改过配置）、`restarted`（重启过 dae）、`deferred`（dae 没在运行，下次启动生效）、`reachable`（API 已能访问）和 `message`。失败时的错误码：

| 错误码 | 含义 |
|---|---|
| `native_api_unsupported` | 当前 dae 没有 API |
| `native_api_declared_elsewhere` | `api` 段写在 include 的文件里，面板不改入口之外的文件 |
| `native_api_port_in_use` | 监听端口被占用；dae 遇到这种情况会启动失败，因此在改动之前就拒绝 |
| `native_api_restart_failed` | 开启后 dae 没能启动；`message` 说明是否已恢复原配置 |

## 流量统计

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/dae/traffic` | 最近一小时的流量、现在的速度和各出站的累计流量 |

需要有效的面板会话，错误码与[节点分组](#节点分组)相同。

```json
{
  "bucketSeconds": 150,
  "buckets": [
    { "at": 1797930900, "upload": 4096, "download": 65536, "seconds": 150 },
    { "at": 1797931050, "upload": 0, "download": 0, "seconds": 0 }
  ],
  "rate": { "upload": 1024, "download": 8192 },
  "outbounds": [
    { "name": "proxy", "active": 2, "upload": 4096, "download": 65536 },
    { "name": "direct", "active": 0, "upload": 0, "download": 0 }
  ]
}
```

- `buckets`：固定 24 个，从旧到新，最后一个是当前的。`seconds` 是其中真正观测到的秒数，平均速度 = 字节 ÷ `seconds`；为 0 表示不知道（面板刚启动、dae 重启或读取中断），不是没有流量。
- `rate`：最近一秒的速度（字节每秒），请求时现读；dae 没有给出计数时为 `null`。
- `outbounds`：dae 启动以来的累计字节和进行中的连接数，按流量从大到小。
- 只含经过 dae 用户态的流量，内核直接转发的直连不在内。

## 节点分组

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/dae/groups` | 页面所需的全部节点、分组、健康与固定状态 |
| `PUT` | `/dae/groups/{id}/selection` | 切换或固定分组成员，TCP/UDP 一起生效 |
| `DELETE` | `/dae/groups/{id}/selection` | 取消自动分组的固定，恢复配置行为 |
| `POST` | `/dae/groups/{id}/probe` | 通过 dae 测速，等任务结束后返回结果 |

需要有效的面板会话；`PUT`、`DELETE`、`POST` 还要带 CSRF 头。这些接口不占配置/服务控制的全局 `operations` 锁。`api` 段放在 include 文件里同样能定位到。

`GET /dae/groups` 响应：

```json
{
  "groups": [
    {
      "id": "g_hk",
      "name": "香港",
      "policy": "select(0)",
      "kind": "select",
      "tcp": "n_hk_01",
      "udp": "n_hk_01",
      "pinned": false,
      "members": ["n_hk_01", "n_jp_02"]
    },
    {
      "id": "g_auto",
      "name": "自动",
      "policy": "min_moving_avg",
      "kind": "pin",
      "tcp": "n_hk_01",
      "udp": "n_hk_01",
      "pinned": true,
      "members": ["n_hk_01", "n_jp_02"]
    }
  ],
  "nodes": [
    {
      "id": "n_hk_01",
      "name": "香港 01",
      "protocol": "shadowsocks",
      "subscription": "sub-a",
      "tcp": { "state": "healthy", "latencyMs": 2.65979, "at": 1797931096 },
      "udp": { "state": "unavailable", "latencyMs": null, "at": 1797931092 }
    },
    {
      "id": "n_jp_02",
      "name": "日本 02",
      "protocol": "vless",
      "subscription": "sub-b",
      "tcp": null,
      "udp": null
    }
  ],
  "subscriptions": [
    { "tag": "sub-a", "nodes": 18, "updatedAt": "2026-12-23T04:00:00Z", "error": "" },
    { "tag": "sub-b", "nodes": 2, "updatedAt": "2026-12-22T04:00:00Z", "error": "subscription answered HTTP 403" }
  ]
}
```

- `subscriptions` 来自 dae 的 `/providers`；dae 没有这个接口时是空数组，分组和节点照常返回。`error` 有内容而 `nodes` 不是 0，说明还在用之前的节点。

- `policy` 是 dae 的 `policy.native` 配置表达式，例如 `select(0)`、`min_moving_avg`；`kind` 是后端给前端的操作能力，前端只按它决定按钮：
  - `select`：可以切换成员，不能取消固定；
  - `pin`：可以切换成员并固定，也可以取消固定；
  - `none`：只展示，不提供切换/固定操作。
- `members` 按 `/nodes` 返回的节点顺序排列，分组成员由节点的 `group_ids` 反推。只有 `pin` 分组额外读取 `/groups/{id}` 判断 `pinned`。
- 节点健康只合并 `purpose: "data"` 的记录：`tcp`、`udp` 各自合并 IPv4 与 IPv6；任一记录为 `healthy` 取健康记录中的最小延迟，两种地址都检查过且都不健康才返回 `unavailable`，没检查过或只有一种地址失败、另一种还没有结果时返回 `null`；`dns` 等其它记录不计入。`at` 是参与合并的最新一条记录的 `observed_at`，Unix 秒。
- `pinned` 和当前选择是 **dae 进程内存里的运行时状态**：只通过 dae API 修改，面板不落盘。daemon reload 或重启后，临时切换、固定和取消固定都会消失，恢复为配置里的行为。

`PUT /dae/groups/{id}/selection` 请求 `{"member":"n_hk_01"}`，成功返回 **204** 空响应；TCP/UDP 一起切换。`DELETE /dae/groups/{id}/selection` 成功也返回 **204** 空响应。页面成功之后自行重读 `GET /dae/groups`。

`POST /dae/groups/{id}/probe` 请求 `{"members":["n_hk_01","n_jp_02"]}`；上限 8 个成员，超过返回 `400 invalid_request`。面板不拆批，一次请求只提交并等待一个 kdae 测速任务。只测 IPv4 HTTP，请求体固定带 `transport: ["tcp"]`、`ip_version: "ipv4"`、`warmth: "cold"`。结果示例：

```json
{
  "results": [
    { "id": "n_hk_01", "state": "healthy", "latencyMs": 2.65979, "at": 1797931096, "error": "" },
    { "id": "n_jp_02", "state": "unavailable", "latencyMs": null, "at": 1797931097, "error": "Head \"http://192.0.2.1/\": dial tcp 192.0.2.9:1080: connect: no route to host" },
    { "id": "n_us_03", "state": "unknown", "latencyMs": null, "at": 1797931098, "error": "" }
  ]
}
```

- 测速结果状态为 `healthy`、`unavailable`、`unknown`；`at` 是测速的 `observed_at`，Unix 秒，前端与节点健康的 `at` 比较后显示较新的那个。kdae 会为每个请求成员返回一行结果。
- `error` 保留 dae 的原始英文拨号错误，供前端悬停查看，不作为主提示文案。
- 测速不更新节点健康，`GET /dae/groups` 的 `health` 不会因本次测速改变。请求取消后停止轮询。

错误响应的 `message` 是可直接展示的中文主文案；dae 英文原文不作为主文案，密钥不会出现在响应、日志或错误中：

| 错误码 | HTTP | 含义 |
|---|---|---|
| `dae_api_disabled` | 409 | dae 配置没有开启 `api` 段 |
| `dae_api_unreachable` | 503 | 连不上 dae API 或普通请求 5 秒超时 |
| `dae_api_unauthorized` | 502 | dae API 拒绝当前密钥 |
| `dae_api_unsupported` | 502 | 当前 dae 不支持节点分组接口 |
| `group_changed` | 404/409/422 | 分组、节点或选择状态已变化，刷新后重试 |
| `probe_busy` | 429/503 | 测速太频繁或任务队列已满 |
| `dae_api_error` | 500/502/503 | 其他 dae API 错误 |
| `invalid_request` | 400 | 面板请求参数不合法 |

## 规则测试与 DNS 诊断

| 方法 | 路径 | 说明 |
|---|---|---|
| `POST` | `/dae/trace` | 按 dae 正在运行的规则测试一个目标 |
| `GET` | `/dae/dns/log` | 读取查询日志，`after` 是上次最新一条的 `id` |
| `POST` | `/dae/dns/query` | 直接向指定上游或按规则解析一个域名 |
| `GET` | `/dae/dns/cache` | 读取 DNS 缓存条数 |
| `DELETE` | `/dae/dns/cache` | 清空 DNS 缓存 |

需要有效的面板会话；`POST`、`DELETE` 还要带 CSRF 头。`api` 段没有开启时返回 `409 dae_api_disabled`。面板沿用同一条 dae HTTP 连接池。普通请求 5 秒超时，仍按连不上 dae API 返回 `503 dae_api_unreachable`；`trace` 等 15 秒、`dns/query` 等 10 秒，等满或 dae 返回 `503` 时返回 `504 dae_api_timeout`。

### 规则测试

`POST /dae/trace` 请求：

```json
{
  "network": "tcp",
  "domain": "example.com",
  "address": "",
  "port": 443,
  "client": "192.0.2.10",
  "clientPort": 0,
  "process": ""
}
```

- `network` 只能是 `tcp` 或 `udp`；`domain`、`address` 至少有一个，`address` 是 IP，`port` 是 1 到 65535。
- `client` 可省略，填了必须是 IP；`clientPort` 为 0 时面板传 `50000`；`process` 空字符串也会传给 dae 的 `pname`，局域网设备没有进程名时不能省。
- 有 `address` 时面板传 `resolve: "none"` 和 `dst_ip`，否则传 `resolve: "live"`。只有 IP 没有域名时，把 IP 文字当 `domain` 传给 dae；`dscp` 固定传 0。
- 面板只转发 `matched`、`indeterminate` 的规则和最后一条 `fallback`（`index` 为 -1），不把 16 个地址乘以几百条规则的原始响应转给浏览器。`text` 是配置原文，`matched` 表示这条规则是否命中；`must_rules` 命中后还会继续匹配，最后一条 `matched` 才算数。
- `outbound` 没有结论时是空字符串；`missing` 是 dae 报告的缺失输入。`lookups` 是 dae 为 `live` 解析做的 DNS 查询，`upstream` 为空表示没有上游。
- `live` 解析出的地址去重后超过 16 个，或地址数乘以规则数超过 4096 时，dae 会对整个测试返回 `413`。此时面板不指定上游调用一次 `dns/query` 取全部地址，只取第一个 A 和第一个 AAAA 各做一次 `resolve: "none"` 的测试；`results` 只含测过的地址，`lookups` 保留全部地址，前端据此说明只测了其中几个。

响应示例：

```json
{
  "results": [
    {
      "address": "192.0.2.1",
      "outbound": "media",
      "missing": [],
      "rules": [
        { "index": 4, "text": "domain(geosite:netflix) -> media", "matched": true },
        { "index": -1, "text": "fallback: direct", "matched": false }
      ]
    }
  ],
  "lookups": [
    {
      "type": "A",
      "status": "NOERROR",
      "upstream": "udp://192.0.2.53:53",
      "addresses": ["192.0.2.1"]
    }
  ]
}
```

dae 的 `live` 解析最多等 12 秒，超时返回 `503`；面板把它和等满 15 秒都映射为 `dae_api_timeout`。dae 对 `trace` 限每分钟 30 次，超过返回 `429`，面板映射为 `rate_limited`。域名被 DNS 请求规则拒绝或解析失败时 `results` 为空，`lookups` 保留 dae 报告的状态。

### DNS 查询日志

`GET /dae/dns/log` 响应：

```json
{
  "reset": false,
  "records": [
    {
      "id": "2026-12-23T23:15:56Z:dl_120",
      "at": "2026-12-23T23:15:56Z",
      "name": "example.com",
      "type": "A",
      "client": "192.0.2.10",
      "status": "NOERROR",
      "cached": false,
      "upstream": "udp://192.0.2.53:53",
      "elapsedMs": 12.5,
      "answers": [{ "type": "A", "ttl": 60, "data": "192.0.2.1" }]
    }
  ]
}
```

- `records` 从新到旧，最多 1000 条；dae 只在内存里保留最近 1024 条。面板不翻页。
- 不带 `after` 时读 1000 条并返回 `reset: true`。带 `after` 时先读 200 条：找到它只返回比它新的记录；没找到且 dae 还有更多，再读 1000 条；仍然找不到就返回读到的全部记录并设 `reset: true`。
- `id` 由 `observed_at` 和 dae 的编号拼成，dae 重启后编号从 `dl_1` 重新开始也不会与重启前混淆。`after` 只认完整 `id`。
- `name` 去掉末尾的点；`client` 只保留 IP，IPv4 映射的 IPv6 还原成 IPv4；`upstream` 为空表示缓存命中、请求规则拒绝、失败或没有上游。`answers` 只保留类型、TTL 和数据。

### 解析测试

`POST /dae/dns/query` 请求 `{"domain":"example.com","upstream":"googledns"}`；`upstream` 可省略或为空，此时由 dae 按请求规则选择，结果里的 `upstream` 说明实际选择。面板固定请求 `A`、`AAAA`，`cache_mode` 为 `bypass`。响应：

```json
{
  "results": [
    {
      "type": "A",
      "status": "NOERROR",
      "upstream": "udp://192.0.2.53:53",
      "elapsedMs": 12.5,
      "answers": [{ "type": "A", "ttl": 60, "data": "192.0.2.1" }]
    }
  ]
}
```

被请求规则拒绝是 `REJECT`，转发给原 DNS 服务器是 `ASIS_UNAVAILABLE`。整个请求 dae 限时 5 秒、每分钟 60 次；面板等 10 秒。指定了配置里还不存在的上游时，dae 返回 `422`，面板返回 `422 upstream_not_loaded`。解析测试不写进查询日志。

### 清空缓存

- `GET /dae/dns/cache` 只向 dae 请求 `limit=1`，把 `usage.entries` 的字符串转成数字返回 `{"entries":342}`。dae 每次都要拷贝并排序整个缓存，页面不要高频轮询这个接口。
- `DELETE /dae/dns/cache` 请求体为空，面板调用 dae 的 `POST /api/v1/dns/cache/flush`（请求体 `{}`），返回 `{"deleted":342}`。清空缓存会同时删掉 dae 内核里的域名和地址对应关系，设备之前查到的地址在重新查询前可能不会再按域名规则走。

通用错误码：

| 错误码 | HTTP | 含义 |
|---|---|---|
| `dae_api_unsupported` | 502 | 当前 dae 没有这个接口，请升级 |
| `rate_limited` | 429 | 测试太频繁，请稍后再试 |
| `upstream_not_loaded` | 422 | dae 还没有用上这个上游，重载后再试 |
| `dae_api_timeout` | 504 | `trace` 或 `dns/query` 等满，或 dae 返回 503；可能是 DNS 上游没有回应 |
| `dae_api_unreachable` | 503 | 连不上 dae API，或普通接口 5 秒超时 |
| `dae_api_error` | 502 | 其他 dae API 错误 |
| `invalid_request` | 400 | 面板请求参数不合法 |
