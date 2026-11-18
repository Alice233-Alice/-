# Apeiria Code 0.3.6

在同一个 VS Code 窗口中使用独立的 Codex 原生客户端，连接自己的第三方模型。活动栏保留官方 Codex，另有 Apeiria Code 入口，分别维护渠道、凭证、配置和会话。

0.3 使用固定版本 `26.1021.22027` 的 Codex 扩展客户端与网页资源，保留原生聊天界面、会话菜单、编辑器引用、工具卡片、审批、文件差异、设置与快捷操作。自写设置界面负责第三方模型渠道、子代理默认值和费用。原先 0.1 的自写聊天面板已经退出运行入口。

## 0.3.6 MCP 截图的多层 JSON 包装

- 修复截图结果被 MCP 桥接层连续包装为 JSON 文本后仍显示代码块的问题。原生聊天在解析工具结果时识别其中的图片，复用原生图片预览；历史截图按相同方式显示，原始会话记录保持完整。
- Vertex 图片转换与原生聊天共用包装识别，最多展开 8 层。多张截图、周围文字、结构化内容、元数据与错误标记得到保留；图片字节作为多模态内容发送，避免把 Base64 当成普通文本。
- 普通 JSON、格式错误的内容与带独立受众注解的文本保留原有表现。验证使用带两层包装的本地 MCP 服务、真实内核和独立 VS Code 测试窗口，付费模型请求为零。

## 0.3.5 中文、模型与子代理设置及性能

- 修复本地中文翻译加载依赖远程实验开关的问题。原生设置中选择“简体中文”后直接加载随包翻译，可以来回切换语言。
- 在侧栏齿轮的“模型提供商”页面中，打开“模型与子代理”。可分别选择默认主模型、工作模型及各自的思考等级，并设置启用状态、同时运行数量和子代理层数。命令面板也提供 `Apeiria Code：模型与子代理设置`。
- 一个主模型指挥一个工作模型时，选择“1 个工作代理”和“1 层”。可在聊天中说明：“请把实现任务交给工作代理，你负责规划、审查和验收。”模型根据任务决定分派时机；明确传给某次分派的模型与等级优先于默认值。[原生子代理配置说明](https://learn.chatgpt.com/docs/agent-configuration/subagents)。
- 设置保存在本扩展专属 `globalStorage/agent-settings.json`，修改前保留一份 `.bak`。保留原生 `engine-home/config.toml` 中的 MCP、权限、技能及注释；没有选择模型或等级时沿用原生继承规则。高级配置文件手动编辑后重新加载窗口。保存界面设置会在当前任务结束后更新独立内核，不调用模型，不切换已有会话的当前模型。
- 模型目录与原生配置查询一起失效刷新，使新聊天使用保存的主模型与等级。真实 VS Code 测试核验发送到模拟上游的模型和 High 参数，区分自动生成会话标题使用的独立请求。
- 费用记录改为增量读取及汇总，内存只保留累计数据、去重 ID、最近 30 条明细和进行中的请求；磁盘保留完整账单。状态栏使用轻量汇总，费用页隐藏或切到其他设置时停止传输实时快照，隐藏的管理页允许释放网页上下文，未保存的子代理选项通过 VS Code 网页状态恢复。
- 相同签名回合的并行工具历史在每次 Vertex 转换中只读取一次；请求完成即释放该缓存，避免多次解析同一段大型历史。历史图片、工具参数、返回值与签名保持完整。
- 本机 2 万条账单、30 次更新的对照测试中，计费模块保留堆内存约从 13.0 MB 降到 1.54 MB，快照中位耗时从 77.9 ms 降到 0.17 ms。数据只衡量此模块，整体 VS Code 的使用量仍受会话、图片、其他扩展和内核影响。性能报告位于 `test-output/performance-0.3.5/report.json`。
- 本地真实内核验证主模型指挥不同渠道的工作模型，两种历史继承方式均执行了实际终端工具并返回结果；综合工具验证覆盖文件补丁、命令审批、MCP、截图多模态内容及工具错误后的继续处理。全部使用本地模拟服务，付费生成请求为零。

## 0.3.4 续接、Vertex 流式等待与工具图片

- 修复原生续接按钮未识别第三方临时错误的问题。手动停止或 Vertex 网络失败后，输入框为空且没有待发附件时，可点击原来的 Resume（恢复）按钮，沿用同一对话继续；保留模型、协作模式、审批及原生快速连点保护。正常完成的对话继续使用原来的发送行为。
- 对照 [Kilo 的流式 fetch 包装](https://github.com/Kilo-Org/kilocode/blob/main/packages/core/src/aisdk.ts)和 [Kilo 的 chunk timeout 策略](https://github.com/Kilo-Org/kilocode/blob/main/packages/opencode/src/kilocode/session/llm.ts)，取消 Vertex 适配器默认的首段与流静默期限。Vertex 专用 HTTP dispatcher 同时关闭传输库默认的响应头与 body 空闲计时，保留用户停止与显式内部超时参数。其余渠道的传输配置保持原样。
- 对照 [Kilo 的 Google 思考参数转换](https://github.com/Kilo-Org/kilocode/blob/main/packages/opencode/src/provider/transform.ts)，请求包含 `includeThoughts: true`，将 Google 提供的思考摘要送入原生思考展示。用户选择的 High 继续使用 `thinkingLevel: "HIGH"`，原有签名保留。
- 只对收到明确 HTTP 拒绝的临时错误执行退避重试。上游已接受生成、流内失败及结果不确定的网络故障均保留现状，交由用户续接，避免静默重放已计费生成。429、503 等明确拒绝仍保留自动重试。
- 连接错误显示本机超时或连接中断及传输错误码，输出频道记录本次耗时、上游是否已接受和是否已输出内容；本机网络错误不再标成 Google 实际返回 HTTP 503。
- 修复 DevTools 等工具返回的 `input_image` 被替换成 `[image]`、模型实际收不到截图的问题。依照 [Google Gen AI SDK 的 FunctionResponse 定义](https://github.com/googleapis/js-genai/blob/main/src/types.ts)，将图片放入 `functionResponse.parts[].inlineData`，保留同次工具的文字与签名；后续用户消息、切换模型和压缩历史也保留图片。
- 标准 MCP 图片结果被完整打印为 JSON 时，转换其图片为多模态内容，避免把 Base64 同时作为普通文字发给 Vertex。此转换仅作用于发给模型的请求，原生工具调用记录保留。
- 验证使用本机模型夹具：对比复现 120 秒旧限制，模拟七分钟静默后继续输出，检查原生界面的断流续接、手动停止续接、同一模型与历史保留和快速连点。未调用真实 Vertex 生成。

## 0.3.3 Vertex 实时费用

- 状态栏显示本月 Vertex 费用，点击可打开费用页；原生侧栏标题栏与命令面板也提供 `Apeiria Code：Vertex 实时费用`。模型提供商页面新增“Vertex 费用”页签，支持本次、最近会话、今日、本月、累计及最近 30 次请求。
- 直接读取 Vertex 流的 `usageMetadata`，按累计快照更新，包含输入、缓存命中、输出与其中的思考 tokens；思考只计入输出一次。工具循环、压缩和实际重试分别统计。收到 Google 用量后自动刷新，缺少用量或未知单价显示“待确认”。
- 内置 [Google 官方标准按量价格](https://cloud.google.com/model-garden/pricing)，核对日期为 2026-11-14。Gemini 4 Argon、Carbon 普通版 Global 活动净价为每百万 tokens 输入 $2、输出 $10、缓存读取 $0.10；原价为 $4、$20、$0.20。促销通过 50% 返还抵扣金提供，至 11 月 30 日结束；12 月 1 日起按原价估算，美国太平洋时间切换。Cyber Permissive 按原价计算。
- Hydrogen Global 输入 $1.50、输出 $7.50、缓存读取 $0.075；支持非 Global 区域的 10% 价差。费用页同时展示原价、活动抵扣估算与优惠后估算，历史记录保留请求发生时的单价。今日、本月按北京时间统计。
- 统计从启用此功能开始。记录保存于独立 `globalStorage/vertex-billing`，多窗口合并已结束请求，重启后恢复。只保存模型、地区、会话标识、用量和费用信息，未记录聊天正文或凭证。Google 未返回的用量无法精确计费；停止和断流保留已返回的部分用量，HTTP 非 200 请求按官方规则不收输入输出费。账户赠金、专属折扣、税费和另行收费的云服务以 Cloud Billing 实付账单为准。

## 0.3.2 修复

- Gemini 4 Carbon、Argon、Hydrogen 自动使用 1,048,576 tokens 的统一上下文容量，修复 Carbon、Hydrogen 回落到 128K 导致过早压缩的问题。自动压缩阈值为 891,289 tokens，保留生成和工具周转空间；手动填写的容量继续优先生效。
- Vertex 只重放当前请求已声明工具的原生调用与签名。摘要请求中的历史工具调用和结果转为历史文本，并显式设置 `functionCallingConfig.mode: "NONE"`。正常工具调用继续保留完整原生签名；摘要意外返回工具时停止处理，保留原会话。
- 补齐 Carbon 的自动 Low、Medium、High 档位，以及 Hydrogen 的 Low、Medium、High、XHigh 档位，继续优先使用用户选择的预设。
- 增加真实内核回归：模拟连续 150K 输入，验证无需提前压缩；摘要失败后可继续原会话，重新压缩成功后重启内核仍能恢复任务。测试使用本机模拟模型，未调用付费生成。

上下文与思考档位参照 [Google Gemini 4 官方说明](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/start/get-started-with-gemini-4)。统一容量包括输入、思考、工具调用与回答。

## 0.3.1 修复

- 修复 Windows 隔离环境丢失变量名大小写语义的问题。原生宿主读取 `PATH` 时会正确取得 `Path`，子进程保留 Node、npx、pnpx、Git 等程序的搜索路径，避免 MCP 启动失败后反复探测。
- 流心跳改为内核可识别的 `response.in_progress` 事件，统一维护事件序号，并立即刷新本机响应头；内核的模型流空闲期限设为 10 分钟，适配模型长时间思考。停止操作与上游自身的超时策略继续生效。
- 接入层输出频道记录“模型请求已发出”的本机准备耗时及首段模型内容到达耗时，便于分辨发送准备与服务端等待。模型和思考档位保持用户选择，Vertex 的 High 继续发送 `thinkingLevel: "HIGH"`。
- 增加真实内核慢思考对照测试，以及 Windows 混合大小写环境下的 Chrome DevTools 实际工具调用验证。浏览器验证仅列出现有标签页。

## 0.3 修复

- 修复原生 RPC 与隔离运行环境之间的对象识别，覆盖文件选择、附件、排队消息及侧栏状态。文件选择保留 VS Code URI 的路径与方法，支持文件、图片、目录和取消。
- OpenAI Responses 与 Chat Completions 在尚未收到模型内容时，自动重试 HTTP 408、429、500、502、503、504、流内过载错误及临时连接故障，默认最多重试 6 次。遵守 `Retry-After` 与 `retry-after-ms`，采用带随机抖动的退避，单次服务端等待超过 120 秒时交回用户处理。点击停止会取消等待与请求。
- 收到正文、思考或工具内容后保留当前结果；凭证错误、参数错误与明确的额度耗尽会直接报告。失败保留渠道错误类别和尝试次数，接入层输出频道记录重试进度。
- 原生标签页的读取、变更事件和关闭操作保持会话归属；IPC 根据独立数据目录命名，支持官方插件共存及多个 VS Code 配置分别运行。
- Vertex 原生适配器沿用已有实现与重试策略。
- 修复安装助手的 JSONC 解析依赖打包，并等待 Windows Node 运行时实际结束后报告安装结果；原生 API 授权失败会明确报错。

## 安装与开始

1. 在此目录运行 `powershell -ExecutionPolicy Bypass -File ./install-apeiria.ps1`，安装 `apeiria-code-0.3.6-win32-x64.vsix` 并启用该独立扩展需要的原生 API。安装脚本先备份 `argv.json`，只在 `enable-proposed-api` 列表加入 `ayanami-local.apeiria-code`，保留其他启动选项。
2. 完全退出并重新打开 VS Code，点击左侧 Apeiria Code 图标，或运行 `Apeiria Code：打开原生聊天`。
3. 点击齿轮中的“模型提供商”，添加 OpenAI 兼容或 Google Vertex Gemini 渠道。侧栏标题栏也提供管理齿轮。
4. 回到原生聊天，从输入框底部原有模型菜单选择已保存的模型。

官方 Codex 无需关闭、卸载或退出账号。新版无需 GPT 官方登录；独立安装后运行时也无需官方扩展处于启用状态。首次没有渠道时可以打开侧栏与设置，配置完成前不会发送模型生成请求。

也可手动从 VSIX 安装，并通过“首选项：配置运行时参数”在 `argv.json` 的 `enable-proposed-api` 数组中加入上述扩展 ID。原版的 VS Code Chat 会话和语言模型代理集成使用提议 API，独立 ID 需要单独启用。仅重载扩展窗口无法替代完整重启。

## 模型提供商

OpenAI 兼容渠道支持 Chat Completions 和 Responses，基础地址使用服务商提供的 API 根地址，通常以 `/v1` 结尾。API Key 可留空；自定义 Authorization 请求头优先于 API Key。支持多个渠道与多个模型、显示名称、上下文容量、输出上限、图片输入和思考档位。

Vertex Gemini 使用原生 Google 协议，支持粘贴或导入服务账号 JSON，项目默认读取 JSON 内的 `project_id`，地区默认 `global`，模型 ID 手动填写。导入后的凭证独立保存，不依赖原文件路径。

保存配置不会发送生成请求。“测试连接”只检查 OpenAI 模型目录或 Google OAuth 认证，测试结果会说明尚未验证指定模型的生成权限。渠道配置保存后，在当前任务完成时单独重连新版内核，更新原生模型目录；当前对话历史保留。同一对话切换已配置的模型后在下一轮生效。

API Key、服务账号 JSON、请求头值保存于本扩展专属 VS Code SecretStorage，已保存的秘密不回填网页。编辑时保留现有秘密，显式替换或清除才更新。仅复制 `providers.json` 无法迁移凭证。

## 原生编码能力与边界

聊天、流式文本、思考展示、停止、排队与追加指令、附件、历史恢复、文件引用、工具执行、审批与差异视图均由保留的原生客户端和固定版本 Codex CLI 承担。

模型目录继承相同内核内嵌的完整编码指令、Code Mode 和多代理 v2 机制。协议适配保留工具命名空间、子代理任务与返回结果、图片、推理内容、用量和上下文压缩。权限和 MCP 审批仍走 app-server 的原生请求。实际模型须支持相应工具调用和多模态能力；原生界面的保留无法使服务商获得其未提供的能力。

云任务、官方套餐额度、GPT 官方登录及依赖官方账号的在线服务需要继续在官方版中使用。新版关闭官方登录操作、官方上游回退、官方云插件目录与自动同步，辅助后台地址指向本机拒绝端点。原生客户端中依赖这些服务的部分入口可能仍可见，但不可用。

原生设置打开的是新版独立 `engine-home/config.toml`。MCP 放在其中的 `mcp_servers` 配置；个人技能放在独立 `engine-home/skills`。当前项目的指令、项目技能继续加载。官方用户目录的技能不会自动混入新版。

两版共用工作区文件与系统资源。并行改动同一项目时可分别使用 Git worktree；会话历史分别保存。

## 隔离与实现

扩展 ID 为 `ayanami-local.apeiria-code`，全部命令、设置、视图和会话类型使用独立命名空间。原生宿主通过局部 VS Code API 映射运行，不替换全局模块加载器，不写入其他扩展的设置，也不改变共享扩展宿主的环境变量。

新版自带 `0.164.0-alpha.11.1` 内核，运行前校验 `engine/manifest.json` 中的 SHA-256。CLI 启动器使用当前 VS Code 自带 Node 运行时，所有 Codex 子进程指定独立 `CODEX_HOME`，数据库、日志、模型目录和配置均位于新版 `globalStorage/engine-home`。本机接入层只接受其临时令牌，真实模型凭证由提供商层附加，官方账号凭证不会转发给第三方。

原生客户端资源位于 `native`，保留原许可及来源校验清单。运行副本修改独立 IPC 名称、跨运行环境 RPC 类型识别、独立内核重连、渠道管理菜单、模型目录刷新通知、官方实验离线模式、历史编辑兼容与语法标识；其余原生页面资源直接复用。宿主命令与 URI 等标识在本副本的 API 边界映射，官方安装文件保持原样。

## 开发

在 `tools/apeiria-code` 下运行：

```powershell
npm install
npm run bundle-engine -- "C:/path/to/licensed/bin/windows-x86_64"
npm run prepare-native -- "C:/path/to/installed/openai.chatgpt-26.1021.22027-win32-x64"
npm run prepare-native-models
npm run configure-native
npm run typecheck
npm run build
npm test
npm run package
```

只接受上述固定版本。客户端副本从本机已有安装准备，不会改动源安装；内核许可、NOTICE 和客户端原许可分别随包保存。`native/provenance.json` 记录复制来源与运行副本校验值。自有集成代码采用 MIT，原生客户端保留其原许可，不重新授权为 MIT。

测试使用临时目录、临时秘密存储和本机模拟服务，不使用真实模型凭证或付费生成。`test/native-baseline-live.test.ts` 检查三种协议经过实际内核的 Code Mode、工具与审批；`test/native-multiagent-live.test.ts` 检查真实子代理协作；`test/native-runtime.test.ts` 检查完整 stdio 协议、无渠道首次启动与动态模型目录。

`node scripts/native-vscode-smoke.cjs` 使用独立测试配置启动真实 VS Code，`scripts/native-render-smoke.mjs` 仅检查专用本机调试端口上的测试实例。运行器校验实际加载版本，隔离测试目录中的旧构建，避免误验旧包。双方加入 `--fixture --retry-fixture` 可验证界面发送消息经过模拟 429、503 后自动恢复；运行器加入 `--installed --coexist --render --fresh` 可同时验证安装模式、官方插件共存和全新配置。`scripts/isolation-snapshot.mjs` 对官方安装关键文件与配置作前后指纹核验。

`test/native-boundaries.test.ts` 检查真实原生 RPC 分类器、文件选择与标签页边界；`test/upstream-retry.test.ts` 检查两种 OpenAI 协议的重试、停止、额度错误和部分输出保护；`test/native-retry-live.test.ts` 通过真实 app-server 验证同一轮消息在 HTTP 与流内 429 后恢复。

`test/stream-idle-live.test.ts` 使用缩短的内核空闲期限，先复现慢思考断流，再验证协议心跳能维持同一轮生成；同时断言 Vertex High 原生参数。`test/windows-mcp-live.test.ts` 是显式启用的真实浏览器测试，需本机已有 Chrome DevTools MCP 安装及可连接的 Chrome；设定 `APEIRIA_CHROME_SMOKE=1` 后单独运行。它通过独立内核的 Code Mode 调用实际 DevTools 标签页工具，不调用付费模型。

上游资料：[Codex app-server](https://learn.chatgpt.com/docs/app-server)、[Codex 开源组件范围](https://learn.chatgpt.com/docs/open-source)、[VS Code 提议 API](https://code.visualstudio.com/api/advanced-topics/using-proposed-api)。
