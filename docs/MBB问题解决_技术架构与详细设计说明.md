# MBB Problem Solving 技术架构与详细设计说明

*模块接口  数据字典  执行时序  校验规则与故障处理*

产品基线 0.6.0+codex.20260826050917 · 核验日期 2026年12月23日

本说明面向插件开发与维护，展开0.6.0版本的宿主执行边界、四个技能协议、JSON数据模型、三个CLI入口及四个运行时模块。核心实现是由模型完成分析和内容协作，再由本地确定性脚本校验结构、引用、批准元数据与冻结文件；两类机制分别承担不同责任。

正文中的“当前实现”依据发布包源码；“执行约定”表示SKILL和参考文档要求宿主遵守，但没有独立运行时强制；“建议设计”表示尚未实现的后续方案。开发历史和面向使用者的产品介绍见前两份配套文档，本说明重点支持代码理解、接口接入与故障定位。

| 基线项目 | 核验值 |
|---|---|
| 插件版本 | 0.6.0+codex.20260826050917 |
| 发布包文件 | 44个文件；运行库与策略文件哈希见附录C1 |
| 当前执行环境 | Node.js v24.22.1；ES Modules；fs/path/crypto等Node内置模块 |
| 当前生产合同 | VF 2.0；Gate及Receipt 1.0；Handoff 1.2；Composition 1.0 |
| 补充检查（2026年11月10日） | 6项临时合成探测；不修改插件目录或真实内容 |

### 阅读导航

第1至3章说明组件与数据边界；第4至6章展开校验和交接算法；第7至9章给出接口、文件一致性与异常处理；第10至11章说明验证与扩展。附录A是从当前Schema提取的字段字典，附录B列完整页面错误码，附录C对应代码位置。Word标题层级可用于导航。

## 1 技术架构与运行边界

![图1](images/fig-35c91dbc.png)

*图1  宿主执行 四技能协议 确定性模块与外部生产边界*

### 1.1 组件部署

插件是一个本地目录包，不是四个微服务。宿主加载技能说明，调用可用模型和工具处理资料；需要确定性检查时执行Node脚本。脚本进程从相邻runtime目录加载Schema和策略，通过本地文件系统交换页面JSON、回执与交接清单。MBB Style通过文件合同接收结果，本插件没有实现HTTP接口、消息队列或数据库服务。[C01、C02、C07]

| 层次 | 当前构件 | 执行与持久化方式 |
|---|---|---|
| 宿主层 | 用户会话、模型、可用工具及材料访问 | 由宿主提供；插件未实现独立调度服务 |
| 技能协议层 | 4份SKILL、11份参考文档、4份agents元数据 | 指导模型选择角色、产生内容和维护台账 |
| 接口层 | 页面CLI、Handoff Builder、Handoff Validator CLI | 三个独立Node入口；参数与文件输入输出 |
| 确定性模块层 | schema-validator、page-content-gate、handoff-validator、contract-fingerprints | ES Module函数；Schema和策略含进程内缓存 |
| 工件层 | 页面、草稿、vf目录、gate目录、交接及audit | JSON文件；只有vf和gate目标有逐文件冲突保护 |
| 外部消费者 | MBB Style | 消费验证后的有序页面队列；视觉几何与生产另属下游 |

### 1.2 源码结构

```text
.codex-plugin/plugin.json
.qoder-plugin/plugin.json
skills/
  manage-mbb-engagement/  SKILL + references + agents + scripts
  apply-mbb-methods/       SKILL + references + agents
  develop-mbb-pages/       SKILL + references + agents + scripts
  review-mbb-logic/        SKILL + references + agents
runtime/
  contracts/  5份Schema，包含旧版VF 1.1
  lib/        4个确定性运行时模块
  registry/   page-content-gate-policy-v1.json
  fixtures/   合成页面、草稿、交接与回执
  qa/         3组自带回归测试
```

库文件没有服务注册或网络监听逻辑。运行时所需的本地权限来自宿主和操作系统；包内没有额外的用户、角色或文件访问控制系统。路径便携性检查与读取授权是不同机制。包内提供Qoder与Codex两份宿主清单；脚本读取版本号时优先使用.qoder-plugin/plugin.json，不存在时回退到.codex-plugin/plugin.json，两份清单的版本号保持一致。

## 2 四个技能的技术协作协议

技能之间的handoff是由宿主执行的对象和职责约定，不是代码中的RPC。当前Node代码只处理页面合同及之后的校验打包，不会调用模型运行37项方法，也不会自行建立完整项目台账。[C01]

| 技能 | 消费对象 | 产出对象与下一接收者 |
|---|---|---|
| manage-mbb-engagement | 用户问题、材料、现有分析、Review意见与版本 | 项目简报、Storyline、章节与页面登记、依赖、审查批次；按对象调用其余技能 |
| apply-mbb-methods | 决策问题、范围、目标路由、证据ID与上下游角色 | analysis_id、method_stack及实际工件、finding_id、证据与反证测试；交develop或manage |
| develop-mbb-pages | 稳定Storyline与章节角色、READY分析和发现 | 精确Message、内容块、主张、证据及exhibit意图；生成VF v2候选，交review与Gate |
| review-mbb-logic | 准确对象及版本、目标问题、分析与来源 | AUDIT及REVISE结果、严重度、修正版、影响对象；返回原所有者，不授予VF |

### 2.1 总控与分析引擎

manage按题目材料、解决思路、Storyline、章节、页面Message、逐页深化、VF交接七阶段推进。apply可以横向服务于多个阶段。目标路由有U1至U3、D1至D3、C1至C3九种目标；选一个主目标，必要时选一个次目标。C3的主要审查工作交review。每项方法必须记录输入、应用步骤、工件、结果和不确定性。

analysis_readiness采用ANALYSIS_WIP或ANALYSIS_READY的分析记录语义；项目页面登记使用not_required、wip、ready；VF页面JSON的analysis_trace.readiness又采用not_required、WIP、READY。当前没有自动转换器。宿主生成JSON时必须按目标合同映射，不能直接照搬大小写。[C01、C04]

### 2.2 页面开发与审查

develop把结论标题当作需要证明的主张，形成内容块和证据链；review检查逻辑、证据、因果和页面完备性。review的READY_FOR_USER_REVIEW是角色判断，不等于页面JSON的REVIEW，也不等于Gate已经PASS。技术接入中应保留三项信息：审查结果、确切候选页面版本、对应字节的Gate回执。

四个角色共享同一宿主时，“独立审查”不意味着强制不同模型或进程。希望采用另一个模型复核时，需要由宿主编排另外实现；当前包没有该功能开关。

## 3 数据架构与状态分层

![图2](images/fig-de4a61d8.png)

*图2  页面内引用关系与当前未解析的外部分析记录*

### 3.1 数据权威与约束位置

| 对象 | 事实或状态归属 | 约束位置 |
|---|---|---|
| 项目及分析台账 | 宿主维护的项目工件 | Markdown或YAML参考规范，非独立数据库 |
| 页面内容 | VF Page Contract v2原始JSON字节 | Schema加Page Content Gate |
| 批准记录 | 用户批准行为及页面内approval元数据 | 运行时只验证字段和版本关系 |
| 章节与页序 | 草稿composition及pages | Composition Schema和Handoff Validator |
| Gate回执 | 针对确切字节与策略得到的检查结果 | Receipt Schema、文件哈希及独立重放 |
| 交接包 | 冻结内容文件、回执及有序信封 | Handoff Schema、版本、指纹和跨文件检查 |

页面主张到证据、来源的引用被约束在同一JSON对象内。analysis_ids和finding_ids只要求字段及必要的非空数组，未读入外部分析记录验证存在性。内容块的evidence_ids与其所指claim的evidence_ids也没有自动语义等价检查；结构完整不等于推论正确。[C03、C04]

### 3.2 共享词表

| 词表 | 当前允许值 |
|---|---|
| page_role | cover；section-divider；executive-answer；context；diagnosis；evidence；option；recommendation；operating-model；roadmap；implementation；risk；synthesis；appendix |
| proof_intent | rank；compare；trend；composition；bridge；correlation；profile；matrix；decomposition；before-after；sequence；capability-map；architecture；answer；scorecard |
| transition | open；continue；pivot；synthesize；close |
| data_status | 页面visual_handoff：none或illustrative或provided或verified；exhibits不允许none |
| editability | native；editable-shapes；raster-ok |

### 3.3 状态对象不可混用

![图3](images/fig-7328a616.png)

*图3  内容治理状态与重新确认回路  由宿主维护而非数据库自动迁移*

| 状态所在对象 | 允许值 | 进入条件及解释 |
|---|---|---|
| 项目内容流程 | WIP、REVIEW、VF、REVALIDATE、PRODUCTION、FINAL | SKILL执行约定；影响传播由宿主分析依赖 |
| VF JSON status | WIP、REVIEW、VF、LOCKED | Schema枚举；handoff模式进一步只接受VF或LOCKED |
| analysis_trace.readiness | not_required、WIP、READY | 实质页必须READY且有分析和发现ID |
| 逻辑审查readiness | WIP或READY_FOR_USER_REVIEW | 审查角色输出，不由页面状态自动推导 |
| 回执decision与handoff_ready | PASS或FAIL；布尔值 | 仅PASS且mode为handoff时handoff_ready为true |

review模式读取到WIP会返回REVIEW_STATE_NOT_READY。当前接入方式应把完整候选文件暂设REVIEW再运行Gate，PASS后才在项目台账宣布可审；失败仍按WIP工作处理。批准后补approval、设VF并运行handoff Gate。批准元数据的写入会改变文件字节，因此review回执不能重用为handoff回执。

## 4 Schema校验模块详细设计

schema-validator.mjs负责结构校验，根目录由import.meta.url解析到runtime。Schema按合同标识读取contracts/<id>.schema.json，使用进程内Map缓存。合同名只接受正则^[a-z0-9.-]+$，避免把任意路径直接作为合同标识。[C02]

| 接口 | 输入 | 返回及异常 |
|---|---|---|
| validateSchema(value, schema, options) | 任意JSON值；Schema对象；contract默认contract；maxIssues默认20 | 成功返回原value；失败抛ContractValidationError |
| loadContractSchema(contract) | 合同标识字符串 | 异步返回解析后的Schema对象；名称、读取或JSON解析失败直接抛异常 |
| validateContract(contract, value, options) | 合同名、待验证JSON、可选检查参数 | 加载Schema并调用validateSchema；成功返回原value |

### 4.1 校验算法

```text
validateNode(value, schema, path, issues, maxIssues)
  若Schema无效或issues已到停止阈值则返回
  检查type，不匹配时记录错误并结束当前节点
  检查enum
  字符串检查minLength / maxLength / pattern
  数字检查minimum / maximum
  数组检查minItems / maxItems并递归items
  对象检查required / minProperties并递归properties
  未声明字段按additionalProperties处理
  若存在issues，抛ContractValidationError
```

支持的关键字为type、enum、minLength、maxLength、pattern、minimum、maximum、minItems、maxItems、items、required、minProperties、properties、additionalProperties。$schema与$id是元数据；实现不访问这些URL。$ref、oneOf、anyOf、if/then、format和uniqueItems等没有实现。Schema写了新关键字也不会自动获得对应校验；本轮oneOf探测确认该关键字被忽略。

maxIssues是递归入口及部分循环的停止阈值，不能视为严格的返回条数上限。Schema字符串长度采用JavaScript UTF-16 length；页面实质文字长度采用Array.from后的码点数，两者并非完全相同。数值number必须有限，integer要求整数。enum采用JSON.stringify比较，不提供通用的语义深比较。

### 4.2 错误对象

```text
ContractValidationError {
  name: "ContractValidationError",
  code: "CONTRACT_INVALID",
  contract: <合同名>,
  issues: [{path: "/claims/0/claim_id", keyword: "required", message: "is required"}]
}
```

JSON Pointer把路径中的~转义为~0、/转义为~1。结构错误应由输入工件所有者修复；该模块不做字段补全、类型强转、版本迁移或未知字段清洗。

## 5 页面内容门禁详细设计

page-content-gate.mjs把页面Schema、门禁策略与引用规则合成回执。策略文件在首次使用时缓存；策略指纹是该文件原始字节的SHA-256。该模块不访问互联网、不执行数据计算，也不认证来源或批准身份。[C03、C04]

| 接口 | 输入与默认值 | 输出或异常 |
|---|---|---|
| runPageContentGate(content, options) | raw可选；mode默认review；validatorPlugin默认mbb-problem-solving；version默认development；evaluatedAt默认当前ISO时间 | 异步返回PASS或FAIL回执；mode无效直接Error；不因业务规则失败主动抛GateError |
| assertPageContentGate(content, options) | 同run接口 | PASS返回回执；FAIL抛PageContentGateError并带receipt和issues |
| verifyPageContentGateReceipt(content, receipt, options) | 页面、回执及原始字节选项 | 校验回执Schema、按回执mode重放；只有可交接PASS回执才能返回 |
| getPageContentGatePolicyFingerprint() | 无参数 | 异步返回缓存策略的SHA-256 |

### 5.1 校验顺序与分支

首先验证VF v2 Schema。若结构失败，将每项结构错误转为VF_SCHEMA_INVALID，全部检查组置false，不继续深层字段读取；随后仍生成结构合格的失败回执。若Schema成功，按页面角色执行行政或实质页分支，再检查ID、内容块、主张、证据、exhibit、来源、缺口及批准状态。

| 检查组 | 主要规则 | 边界 |
|---|---|---|
| message | 最小文字长度及占位词；实质页必须conclusion并有问题、证明负担和管理含义 | 不判断标题是否真的可由正文证明 |
| analysis | 实质页READY且analysis_ids及finding_ids非空 | 不读取外部分析记录 |
| supporting_blocks | 正文与含义长度；claim_ids及evidence_ids非空且可解析 | 不验证所有文字与所引证据的语义一致 |
| evidence与sources | 五类ID分别唯一；material主张有证据；fact与calculation有来源 | 不下载来源、不鉴定证据等级 |
| quantitative_exhibits | 量化字段完整；exhibit存在并反向含claim；所需数据非空 | 不重新计算calculation字符串或核验data字段 |
| visual_handoff | 关系字段及proof_intent关联提示 | proof_intent不匹配可仅warning |
| unresolved_gaps | 任一blocking缺口阻断 | 非阻断缺口不被自动改写为已解决 |
| approval | review拒WIP；handoff只接VF或LOCKED，要求批准记录及版本匹配 | 批准身份与日期语义未认证 |

### 5.2 文字策略与行政页

| 字段 | 最小码点数 |
|---|---|
| message | 8 |
| page_question | 6 |
| proof_burden | 8 |
| so_what | 8 |
| block_body | 12 |
| block_implication | 8 |
| claim_statement | 8 |
| evidence_description | 8 |
| exhibit_question | 8 |
| exhibit_takeaway | 8 |

文字先trim再以Array.from计数；对若干实质字段及source.citation执行忽略大小写的子串占位检查。占位词为TODO、TBD、待补充、待确认、占位、placeholder；不是语义分类器。真实引用若正好包含这些字样也可能被阻断，需要修正规则或说明文案，而不是宣称证据已完成核验。

行政角色由page_role决定，当前仅cover和section-divider。行政页仍需完整根字段与message；message_type应为administrative，analysis_trace可以not_required或READY。行政页免除部分实质内容要求，不免除已有对象的格式、引用、缺口与handoff批准检查；agenda不是现行策略中的单独豁免角色。

### 5.3 量化主张规则

所有claim_type为quantitative的主张均进入量化检查，不限material。必须给出metric_definition、unit、period、scope、comparison_basis、calculation、exhibit_id。目标exhibit必须存在，且claim_id出现在exhibit.claim_ids中。exhibit承载量化主张时required_data不能为空；data_status为provided或verified时需要source_ids。

metric_value存在时，相关内容块必须指向至少一个量化主张。检查并不证明metric_value与该主张的数值相等。exhibit.required_annotations与limitations需要字段存在，但数组可以为空；required_data同样只是一组字符串，不会被解析为data对象的实际字段路径。

### 5.4 回执生成与重放

任何blocking issue使decision为FAIL；warnings不会改变PASS。回执含检查组、错误、警告、页面与策略哈希、模式和生成元数据。raw为Buffer时直接哈希；未提供raw时会以JSON.stringify(content, null, 2)构造字节。与真实文件绑定时应传原始Buffer，避免重序列化改变摘要。调用前提是content由同一raw解析而来；库不自行核对两者一致性，Builder与CLI满足此前提。

```text
handoff_ready = (decision === "PASS" && mode === "handoff")
content_sha256 = SHA256(rawBytes)
receipt.gate_policy_sha256 = SHA256(policyFileBytes)
重放比较的字段
  gate_policy / gate_policy_sha256 / page_id / content_version
  content_sha256 / content_status / mode / decision / handoff_ready
  checks / issues
```

verify使用回执中的时间、验证者标签及mode重放规则，以便保持结果稳定；warnings不在comparable对象中，也不作为放行门槛。重放不匹配会产生GATE_RECEIPT_MISMATCH。回执即便结构合法，只要不是PASS或handoff_ready为false，也会被verify拒绝。

## 6 交接构建与验证详细设计

![图4](images/fig-92905e59.png)

*图4  一次本地自包含交接构建的成功时序  未包含外部MBB Style生产*

### 6.1 Builder输入及字段派生

Builder接受draft文件，不要求调用者手工计算页序、哈希和版本指纹。draft不是一份独立Schema合同：入口只先检查若干身份字段、pages存在以及composition.pages数量匹配，之后由完整Handoff Validator检验派生结果。[C06]

| 值的来源 | 派生字段 |
|---|---|
| draft信封 | handoff_id、project_id、deck_id、content_version、scope、created_at、composition及excluded_pages |
| VF原始页面 | page_id、content_version、status、精确字节与content_sha256 |
| 循环序号 | sequence从1开始；文件名采用三位序号前缀 |
| composition.pages同位置元素 | section_id、role、transition、narrative_job及repetition_exception |
| draft.pages可选字段 | chapter_id、analysis_ids、finding_ids、dependencies |
| 本地manifest与合同文件 | producer_plugin_version、固定profile和五项指纹 |
| 重新执行的Gate | handoff模式PASS回执及其原始序列化字节哈希 |

Builder固定输出handoff_version=1.2、VF=2.0、Composition=1.0、Gate=1.0；source_plugin和target_plugin也固定。content_version不会自动统一到页面：Validator要求每页版本等于信封版本，混合不同内容版本的整套必须先在内容工作流中整理。

### 6.2 文件名称与写入

```text
outBase/
  mbb-deck-handoff.json
  audit.json                       可选
  vf/001-<safe-page-id>.content.json
  gate/001-<safe-page-id>.gate-receipt.json
```

safeName把非a-z、A-Z、0-9、点、下划线或连字符的字符替换成连字符。含中文的页面ID可以存在于JSON，但文件名会按该规则清洗。序号来自draft.pages遍历位置，不是页面ID本身。portableRelative按输出目录计算相对路径，再把系统分隔符转换成/。

只有--bundle-content作为独立开关且parseArgs结果严格等于布尔true时，才复制内容到vf目录；不打包内容时仍生成gate目录，content_contract可能带../指向源工作区。receipt时间优先使用draft.created_at，其次使用页面approval.approved_at，最后用当前时间；信封created_at则只在draft未提供时使用当前时间。

### 6.3 Validator跨文件算法

validateMbbDeckHandoff先验证Handoff与Composition Schema，然后读取本地指纹。1.2要求VF 2.0、Gate 1.0及profile v2；对每一项本地指纹要求严格相等。1.0与1.1走LEGACY_UNVERIFIED路径，产生警告而非在本验证器中一律拒绝。[C05]

| 阶段 | 具体不变量 |
|---|---|
| 范围与组合 | composition.pages数量等于pages；sections展开page_ids与页面清单精确同序；partial非空排除清单；full排除清单为空 |
| 唯一性 | page_id唯一；解析后的内容路径唯一；1.2回执路径唯一；排除ID不重复且不同时入选 |
| 页序与语义 | sequence为index+1；page_id、section_id、role、transition、narrative_job、repetition_exception与composition同位置一致 |
| 内容身份 | 内容page_id、version、status与entry一致；所有页面version与deck一致；存在page_role时应与entry.role一致 |
| 内容字节 | 重新读取原文件并计算SHA-256，与entry.content_sha256一致 |
| 回执 | 文件哈希一致；validator_plugin为mbb-problem-solving；验证者version等于信封producer version；mode为handoff；独立重放通过 |

读取或解析某页失败时，Validator记录该页issue并继续后续页；Schema及必要字段不合法的页面也会记录后跳过其后续检查。所有关系issue汇总后抛HandoffValidationError；顶层Schema异常则直接抛ContractValidationError。原始错误类不完全相同，调用方不能只匹配一种错误。

### 6.4 审计结果与设计队列

成功返回status=HANDOFF_VALID、页数、章节数、content_hashes_verified以及page_content_gate_verified。contract_compatibility为VERIFIED或LEGACY_UNVERIFIED等状态；1.2发生指纹不匹配会带issues抛出，不能拿失败前的局部变量作放行结果。

audit.pages含resolved_content_contract等绝对解析路径，供本机定位。audit.design_queue是嵌入审计对象的队列，不是独立队列服务：每页保持内容顺序，并带section、role、transition、narrative_job、内容路径与哈希、回执状态、内容status及design_status=PENDING。是否进入下游严格生产，还需下游验证自己的兼容要求。

## 7 CLI与程序接口接入

| 入口 | 参数 | 行为及进程结果 |
|---|---|---|
| validate_page_content.mjs | --page必填；--mode可选默认review；--out可选 | 输出完整回执；PASS退出0，规则FAIL退出2；参数读取或JSON等未捕获异常通常退出1 |
| build_mbb_style_handoff.mjs | --draft及--out必填；--audit可选；--bundle-content布尔开关 | 先打包vf与gate，再验证整套；成功写清单并输出摘要；未捕获错误退出1 |
| validate_mbb_style_handoff.mjs | --handoff必填；--out可选 | 重读交接并验证；可写audit，stdout输出完整audit；不修改原页面或交接 |

三个入口使用相同的简单--key value扫描方式：不以--开头的独立token被跳过，重复参数后值覆盖前值，未知key未被统一拒绝。不支持通用的--key=value语法。独立--bundle-content可得到true；--bundle-content true得到字符串true，反而不会开启复制。值缺失变成布尔true后，文件路径调用可能抛TypeError；这不是成熟的参数规范化层。

### 7.1 页面校验调用

```text
node skills/develop-mbb-pages/scripts/validate_page_content.mjs \
  --page work/P01.content.json --mode review --out work/P01.review.json
node skills/develop-mbb-pages/scripts/validate_page_content.mjs \
  --page work/P01.content.json --mode handoff --out work/P01.handoff.json
```

第二条需要文件中已有真实审批对应的VF或LOCKED版本。独立页面CLI的回执可以用于检查和留档，但Builder会重新生成自己的handoff回执，不接受调用者在draft中指定一份旧PASS替代重算。

### 7.2 构建与重检

```text
node skills/manage-mbb-engagement/scripts/build_mbb_style_handoff.mjs \
  --draft work/handoff.draft.json \
  --out work/export/mbb-deck-handoff.json \
  --audit work/export/audit.json --bundle-content
node skills/manage-mbb-engagement/scripts/validate_mbb_style_handoff.mjs \
  --handoff work/export/mbb-deck-handoff.json \
  --out work/export/recheck.audit.json
```

draft中content_contract以draft目录为相对基准；交接清单中的路径以handoff文件所在目录为基准。两个基准不能混用。CLI提供--out时的“校验”会写审计文件；只读指的是被验证内容，不代表整个进程没有任何文件写入。

### 7.3 其余导出接口

| 模块与接口 | 输入 | 输出与调用方式 |
|---|---|---|
| getHandoffContractFingerprints() | 无参数 | Promise返回五项SHA-256对象；4份Schema并行读取再读policy |
| validateMbbDeckHandoff(handoff, handoffPath) | 内存信封及其目标文件路径 | Promise返回audit；路径决定如何解析内容引用 |
| loadAndValidateMbbDeckHandoff(handoffPath) | 交接路径 | Promise返回{handoff, audit, path}，path为绝对路径 |

## 8 持久化一致性与版本兼容

### 8.1 三种哈希承担不同责任

| 哈希对象 | 绑定什么 | 不包含什么 |
|---|---|---|
| content_sha256 | 页面文件的完整原始字节 | 不证明事实、推论或用户真的批准 |
| content_gate_receipt_sha256 | 回执文件的精确序列化字节 | 不等同验证者数字签名 |
| contract_fingerprints | VF、Composition、Handoff、Receipt四份Schema及Gate policy | 不覆盖运行时JavaScript代码与SKILL文本 |

JSON空格、换行或键顺序改变都会改变原文件哈希。合同指纹也是原始文件哈希，单纯美化Schema或策略会引起跨插件不匹配。生产者和消费者只匹配合同及策略文件，不能据此断言校验算法完全相同；运行时实现一致性应由发布比对与回归保障。

### 8.2 缓存与升级

Schema用Map按合同名缓存在进程内；Gate policy同样首读缓存。getHandoffContractFingerprints每次重新读磁盘。若在长寿命进程内热替换Schema或policy，缓存与新指纹可能不同步。当前正常使用方式是短命CLI；升级后应在新进程中重检，不把热更新视为已支持能力。

| 工件组合 | 当前行为 | 接入处理 |
|---|---|---|
| Handoff 1.2 + VF 2.0 + Gate 1.0 +五项匹配指纹 | 执行回执重放与严格关系检查 | 新交接默认路径 |
| Handoff 1.0或1.1 | 可返回HANDOFF_VALID但compatibility为LEGACY_UNVERIFIED，Gate verified为false | 不能仅看status；严格下游需显式迁移或授权旧版入口 |
| 新交接缺回执或指纹不匹配 | 拒绝并返回结构或交接错误 | 上游重建，不能补造摘要或跳过Gate |
| 同deck混合页面content_version | 拒绝不等于deck版本的页面 | 先统一批准的deck内容版本 |

### 8.3 幂等与失败残留

writeBundledContent以wx创建文件。EEXIST后读取目标，相同字节可复用，不同字节报HANDOFF_OUTPUT_CONFLICT。它只覆盖vf内容和gate回执，不覆盖最终handoff及audit。后两者使用普通writeFile，可覆写同名清单。本轮D02至D04探测分别确认复用、覆写及冲突行为。

逐页打包发生在整套验证之前。第二页失败或组合语义不一致时，前面已写入的vf与gate文件可能保留；旧handoff也可能仍在目录中。当前没有整包回滚、目录事务、进程锁、fsync提交或失败清理机制。使用新目录并以本次成功审计为消费依据，是操作约定而不是代码保证。历史明确暂缓的事务化工作，仍未在此处实现。

### 8.4 路径与依赖

运行库通过import.meta.url定位自身目录，不需要硬编码用户目录。内容路径允许相对跳出和绝对引用，不属于路径访问授权边界；是否允许读某个文件由宿主和系统权限决定。audit内的resolved路径是本机诊断信息，自包含handoff内容引用的便携性不等于audit可以在另一台机器直接复用。

## 9 异常模型与排障

| 异常类别 | 结构或消息 | 触发点与恢复 |
|---|---|---|
| ContractValidationError | code=CONTRACT_INVALID；contract；issues含path keyword message | Schema不合格；修复准确输入字段 |
| PageContentGateError | code=PAGE_CONTENT_GATE_FAILED；receipt；issues | assert或回执重放失败；回内容所有者补证或重建回执 |
| HandoffValidationError | code=HANDOFF_INVALID；issues含path与message | 跨文件身份页序哈希指纹等不一致；修正源工件并重新导出 |
| Builder草稿错误 | 普通Error，消息以HANDOFF_DRAFT_INVALID开头 | 初始字段缺失或数量不符；不保证有error.code |
| Builder写入冲突 | 普通Error，消息以HANDOFF_OUTPUT_CONFLICT开头 | vf或gate同路径异字节；使用明确的新交接目录或处理已有工件 |
| 原生读写解析错误 | ENOENT等系统code，或SyntaxError等 | 检查路径访问和JSON；不伪装为业务规则FAIL |

页面CLI在规则失败时输出完整FAIL回执，便于定位JSON Pointer。Builder和Validator CLI未实现统一的顶层JSON错误包装，未捕获异常可能以Node堆栈输出。集成方应读取进程退出码，并分别解析成功stdout和失败stderr，不假定所有失败都有同样的JSON格式。

### 9.1 典型定位顺序

- 先区分JSON解析错误、Schema错误、Page Gate错误与跨文件Handoff错误，不从改状态字段开始排障。
- 页面有FAIL回执时，按issues.path定位内容、主张、证据或批准版本；修复后对原始新字节重跑。
- content_sha256不匹配时检查原始文件、编码与格式化操作；不要把摘要改成新值后沿用旧批准。
- 回执冲突时检查策略、插件版本、输入字节及evaluated_at来源；不得仅复制另一页PASS回执。
- HANDOFF_VALID仍需同时检查page_content_gate_verified及contract_compatibility，再决定严格下游能否接收。

## 10 性能与测试设计

Builder与Validator逐页串行处理，读取页面和回执为完整Buffer。成功Builder对每页先assert一次，再由最终Validator重放一次；后续独立重检又会读取并执行Gate。Schema有缓存，但合同指纹每次读取；没有并发批量队列或跨进程缓存。[C02至C07]

页面内部多处使用数组includes、find和some；ID与主张数量增长时部分关联检查可能呈二次复杂度。包内没有输入文件大小、页数或嵌套深度的专门资源上限，也没有性能基准，因此本说明不提供吞吐、时延或容量承诺。若面向大批量，先测量再考虑Map索引和受控并发，并保持错误顺序可复现。

### 10.1 现有回归

| 测试资产 | 覆盖 | 尚未证明 |
|---|---|---|
| test_page_content_gate.mjs | 正向review与handoff、空壳Schema、缺exhibit、弱正文、阻断缺口、旧回执不匹配 | 业务事实、因果、真实分析记录与数学正确性 |
| test_handoff_contract.mjs | 自包含打包、内容一致性、1.2指纹与回执、旧版识别、角色哈希及partial约束 | 任意多页变更组合、并发写、事务回滚与完整视觉生产 |
| test_portable_paths.mjs | 扫描指定文本后缀中的机器专属及临时路径模式 | 运行时文件访问授权或所有平台的终端兼容 |

### 10.2 本轮针对细节的探测

| 编号 | 临时合成探测 | 观察结果 |
|---|---|---|
| D01 | 构建单页自包含交接 | 退出0；Handoff为1.2 |
| D02 | 相同字节重复打包 | 退出0，内容和回执可重用 |
| D03 | 同路径重建仅改变handoff_id的信封 | 退出0，最终清单被替换 |
| D04 | 把已打包内容改为冲突字节后重跑 | 退出1，出现HANDOFF_OUTPUT_CONFLICT |
| D05 | 只给Schema的oneOf约束 | 未验证该关键字，输入被接受 |
| D06 | 更改页面proof_intent使其不匹配exhibit | decision仍为PASS，同时有warning |

D01至D06只在临时目录运行合成样例，未改动插件文件。本轮没有重做MBB Style整套PPTX、PDF及目标终端验收；这些结果也不代表真实客户项目的内容或业务效果已验证。

### 10.3 建议补充的技术验收

- 多页中间失败和冲突后残留：确认调用方不消费旧清单；若未来支持事务，验证整包原子提交。
- 行政页、review状态顺序、未知CLI参数和--key=value：把当前实际行为固化为测试并同步文档。
- 完整数据链：准备有真实分析工件、计算基准和反例的脱敏样本，分开报告结构与语义评估。
- 升级矩阵：同时测试Schema、policy、运行库、生产者和消费者组合，不能只比较版本名。

## 11 后续扩展设计与变更影响

以下为建议设计，不属于当前已实现接口。每项扩展都应先明确新的权威数据源和验收方式，再考虑加入更多组件。

| 扩展点 | 建议机制 | 影响的现有接口 |
|---|---|---|
| 完整分析追溯 | 可选analysis bundle，解析analysis_id与finding_id并校验记录版本和哈希 | VF Schema、Gate、Builder、交接fingerprints和下游重放 |
| 批准行为关联 | 把approval记录关联宿主的明确批准事件或独立审查存档 | approval字段、Gate模式及签署工件，不能由Hash直接替代 |
| 更完整的Schema支持 | 采用维护明确的验证实现或补齐受支持关键字清单与负向测试 | validateSchema及合同编写规则；上线前做兼容回归 |
| 稳定CLI错误协议 | 顶层捕获异常，统一{code,path,issues,retryable}并保留退出码 | 三个CLI；兼容已有stderr解析者 |
| 整包一致性 | 独立新目录预构建、全量验证后原子发布；显式冲突与覆盖策略 | Builder文件提交阶段；不改变已批准页面字节 |
| 共享合同发布 | 共同发布Schema与policy，并对运行库版本做额外兼容测试 | fingerprints模块、两个插件发布流程 |

新增业务判断或修改证据会改变内容版本，需要重新批准和生成门禁及交接；视觉参数调整应留在MBB Style。为保持专业判断和确定性检查的边界，扩展不应让校验器偷偷补事实、改Message或自动授予VF。

## 附录A 当前合同字段字典

必填性来自各自对象的required列表；它不自动包含Gate的条件性要求。例如approval在VF根Schema中可选，但handoff模式强制存在；量化字段在claim Schema中可选，但量化分支强制填写。数组字段必填也不表示至少一个元素，除非写有minItems或由Gate另行要求。

### A1 VF页面合同 根对象

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| contract_schema | enum 必填 | 枚举 vf-page-contract-v2 |
| page_id | string 必填 | 最少字符 1 |
| content_version | string 必填 | 最少字符 1 |
| status | enum 必填 | 枚举 WIP / REVIEW / VF / LOCKED |
| chapter | string 可选 | 仅类型约束 |
| page_role | enum 必填 | page_role词表 见3 2 |
| eyebrow | string 可选 | 仅类型约束 |
| message_type | enum 必填 | 枚举 conclusion / administrative |
| message | string 必填 | 最少字符 1 |
| subtitle | string 可选 | 仅类型约束 |
| page_question | string 必填 | 仅类型约束 |
| proof_burden | string 必填 | 仅类型约束 |
| so_what | string 必填 | 仅类型约束 |
| analysis_trace | object 必填 | 字段结构见对应子对象 |
| content_blocks | array 必填 | 元素为对象 见子表 |
| claims | array 必填 | 元素为对象 见子表 |
| evidence | array 必填 | 元素为对象 见子表 |
| exhibits | array 必填 | 元素为对象 见子表 |
| evidence_gaps | array 必填 | 元素为对象 见子表 |
| data | object 可选 | 开放object 当前未细化字段 |
| sources | array 必填 | 元素为对象 见子表 |
| visual_handoff | object 必填 | 字段结构见对应子对象 |
| exact_copy_constraints | array 可选 | 元素 string 仅类型约束 |
| approval | object 可选 | 字段结构见对应子对象 |

### A1 VF页面合同 analysis_trace

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| readiness | enum 必填 | 枚举 not_required / WIP / READY |
| analysis_ids | array 必填 | 元素 string 最少字符 1 |
| finding_ids | array 必填 | 元素 string 最少字符 1 |

### A1 VF页面合同 content_blocks 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| block_id | string 必填 | 最少字符 1 |
| heading | string 必填 | 最少字符 1 |
| body | string 必填 | 仅类型约束 |
| implication | string 必填 | 仅类型约束 |
| claim_ids | array 必填 | 元素 string 最少字符 1 |
| evidence_ids | array 必填 | 元素 string 最少字符 1 |
| role | string 可选 | 仅类型约束 |
| metric | string / number 可选 | 仅类型约束 |
| metric_value | number 可选 | 仅类型约束 |
| unit | string 可选 | 仅类型约束 |
| source_id | string 可选 | 仅类型约束 |

### A1 VF页面合同 claims 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| claim_id | string 必填 | 最少字符 1 |
| statement | string 必填 | 最少字符 1 |
| claim_type | enum 必填 | 枚举 qualitative / quantitative / recommendation / implementation |
| materiality | enum 必填 | 枚举 material / supporting |
| evidence_ids | array 必填 | 元素 string 最少字符 1 |
| exhibit_id | string 可选 | 最少字符 1 |
| metric_definition | string 可选 | 仅类型约束 |
| unit | string 可选 | 仅类型约束 |
| period | string 可选 | 仅类型约束 |
| scope | string 可选 | 仅类型约束 |
| comparison_basis | string 可选 | 仅类型约束 |
| calculation | string 可选 | 仅类型约束 |
| limitations | array 可选 | 元素 string 仅类型约束 |

### A1 VF页面合同 evidence 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| evidence_id | string 必填 | 最少字符 1 |
| evidence_type | enum 必填 | 枚举 fact / calculation / assumption / inference / hypothesis / expert-judgment |
| description | string 必填 | 最少字符 1 |
| source_ids | array 必填 | 元素 string 最少字符 1 |
| limitations | array 必填 | 元素 string 仅类型约束 |

### A1 VF页面合同 exhibits 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| exhibit_id | string 必填 | 最少字符 1 |
| analytical_question | string 必填 | 最少字符 1 |
| intended_takeaway | string 必填 | 最少字符 1 |
| proof_intent | enum 必填 | proof_intent词表 见3 2 |
| relationship | string 必填 | 最少字符 1 |
| claim_ids | array 必填 | 元素 string 最少字符 1 |
| required_data | array 必填 | 元素 string 最少字符 1 |
| required_annotations | array 必填 | 元素 string 最少字符 1 |
| source_ids | array 必填 | 元素 string 最少字符 1 |
| data_status | enum 必填 | 枚举 illustrative / provided / verified |
| limitations | array 必填 | 元素 string 仅类型约束 |

### A1 VF页面合同 evidence_gaps 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| gap_id | string 必填 | 最少字符 1 |
| description | string 必填 | 最少字符 1 |
| blocking | boolean 必填 | 仅类型约束 |
| required_action | string 必填 | 最少字符 1 |

### A1 VF页面合同 sources 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| id | string 必填 | 最少字符 1 |
| citation | string 必填 | 最少字符 1 |
| url | string 可选 | 仅类型约束 |
| note | string 可选 | 仅类型约束 |

### A1 VF页面合同 visual_handoff

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| proof_intent | enum 必填 | proof_intent词表 见3 2 |
| relationship | string 必填 | 最少字符 1 |
| required_exhibit_family | string 可选 | 仅类型约束 |
| data_status | enum 必填 | 枚举 none / illustrative / provided / verified |
| comparison_basis | string 必填 | 最少字符 1 |
| editability | enum 必填 | 枚举 native / editable-shapes / raster-ok |
| layout_constraints | array 可选 | 元素 string 仅类型约束 |
| theme_preference | string 可选 | 仅类型约束 |

### A1 VF页面合同 approval

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| decision | enum 必填 | 枚举 APPROVED |
| approved_by | string 必填 | 最少字符 1 |
| approved_at | string 必填 | 最少字符 1 |
| approved_content_version | string 必填 | 最少字符 1 |
| approval_note | string 可选 | 仅类型约束 |

### A2 交接合同 根对象

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| handoff_schema | enum 必填 | 枚举 mbb-deck-handoff-v1 |
| handoff_version | enum 必填 | 枚举 1.0 / 1.1 / 1.2 |
| contract_versions | object 必填 | 字段结构见对应子对象 |
| compatibility | object 可选 | 字段结构见对应子对象 |
| handoff_id | string 必填 | 最少字符 1 |
| source_plugin | enum 必填 | 枚举 mbb-problem-solving |
| target_plugin | enum 必填 | 枚举 mbb-style |
| project_id | string 必填 | 最少字符 1 |
| deck_id | string 必填 | 最少字符 1 |
| content_version | string 必填 | 最少字符 1 |
| handoff_scope | enum 必填 | 枚举 full-deck / partial-deck |
| created_at | string 可选 | 最少字符 1 |
| composition | object 必填 | 开放object 当前未细化字段 |
| pages | array 必填 | 最少项 1；元素为对象 见子表 |
| excluded_pages | array 可选 | 元素为对象 见子表 |

### A2 交接合同 contract_versions

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| vf_page_contract | enum 必填 | 枚举 1.1 / 2.0 |
| deck_composition | enum 必填 | 枚举 1.0 |
| page_content_gate | enum 可选 | 枚举 1.0 |

### A2 交接合同 compatibility

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| profile | enum 必填 | 枚举 mbb-cross-plugin-handoff-v1 / mbb-cross-plugin-handoff-v2 |
| producer_plugin_version | string 必填 | 最少字符 1 |
| contract_fingerprints | object 必填 | 字段结构见对应子对象 |

### A2 交接合同 contract_fingerprints

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| vf_page_contract | string 必填 | 正则 ^[a-f0-9]{64}$ |
| deck_composition | string 必填 | 正则 ^[a-f0-9]{64}$ |
| mbb_deck_handoff | string 必填 | 正则 ^[a-f0-9]{64}$ |
| page_content_gate_receipt | string 可选 | 正则 ^[a-f0-9]{64}$ |
| page_content_gate_policy | string 可选 | 正则 ^[a-f0-9]{64}$ |

### A2 交接合同 pages 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| page_id | string 必填 | 最少字符 1 |
| sequence | integer 必填 | 最小值 1 |
| content_contract | string 必填 | 最少字符 1 |
| content_sha256 | string 必填 | 正则 ^[a-f0-9]{64}$ |
| content_gate_receipt | string 可选 | 最少字符 1 |
| content_gate_receipt_sha256 | string 可选 | 正则 ^[a-f0-9]{64}$ |
| content_version | string 必填 | 最少字符 1 |
| status | enum 必填 | 枚举 VF / LOCKED |
| chapter_id | string 可选 | 仅类型约束 |
| section_id | string 必填 | 最少字符 1 |
| role | enum 必填 | page_role词表 见3 2 |
| transition | enum 必填 | 枚举 open / continue / pivot / synthesize / close |
| narrative_job | string 必填 | 最少字符 1 |
| analysis_ids | array 可选 | 元素 string 仅类型约束 |
| finding_ids | array 可选 | 元素 string 仅类型约束 |
| dependencies | array 可选 | 元素 string 仅类型约束 |
| repetition_exception | object 可选 | 字段结构见对应子对象 |

### A2 交接合同 excluded_pages 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| page_id | string 必填 | 最少字符 1 |
| reason | string 必填 | 最少字符 1 |

### A3 门禁回执 根对象

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| receipt_schema | enum 必填 | 枚举 page-content-gate-receipt-v1 |
| receipt_version | enum 必填 | 枚举 1.0 |
| gate_policy | enum 必填 | 枚举 page-content-gate-v1 |
| gate_policy_sha256 | string 必填 | 正则 ^[a-f0-9]{64}$ |
| page_id | string 必填 | 最少字符 1 |
| content_version | string 必填 | 最少字符 1 |
| content_sha256 | string 必填 | 正则 ^[a-f0-9]{64}$ |
| content_status | enum 必填 | 枚举 WIP / REVIEW / VF / LOCKED / UNKNOWN |
| mode | enum 必填 | 枚举 review / handoff |
| decision | enum 必填 | 枚举 PASS / FAIL |
| handoff_ready | boolean 必填 | 仅类型约束 |
| evaluated_at | string 必填 | 最少字符 1 |
| validator_plugin | string 必填 | 最少字符 1 |
| validator_plugin_version | string 必填 | 最少字符 1 |
| checks | object 必填 | 字段结构见对应子对象 |
| issues | array 必填 | 元素为对象 见子表 |
| warnings | array 必填 | 元素 string 仅类型约束 |

### A3 门禁回执 checks

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| schema | boolean 必填 | 仅类型约束 |
| approval | boolean 必填 | 仅类型约束 |
| message | boolean 必填 | 仅类型约束 |
| analysis | boolean 必填 | 仅类型约束 |
| supporting_blocks | boolean 必填 | 仅类型约束 |
| evidence | boolean 必填 | 仅类型约束 |
| quantitative_exhibits | boolean 必填 | 仅类型约束 |
| visual_handoff | boolean 必填 | 仅类型约束 |
| sources | boolean 必填 | 仅类型约束 |
| unresolved_gaps | boolean 必填 | 仅类型约束 |

### A3 门禁回执 issues 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| code | string 必填 | 最少字符 1 |
| path | string 必填 | 最少字符 1 |
| check | string 必填 | 最少字符 1 |
| severity | enum 必填 | 枚举 blocking |
| message | string 必填 | 最少字符 1 |
| required_action | string 必填 | 最少字符 1 |

### A4 整套组合合同 根对象

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| composition_version | enum 必填 | 枚举 1.0 |
| mode | enum 必填 | 枚举 audit / enforce |
| audience | string 必填 | 最少字符 1 |
| communication_job | string 必填 | 最少字符 1 |
| decision_question | string 可选 | 仅类型约束 |
| narrative_arc | enum 必填 | 枚举 question-analysis-answer / context-stakes-evidence-action / problem-causes-recommendation / current-future-roadmap / technical-learning-progression / custom |
| sections | array 必填 | 最少项 1；元素为对象 见子表 |
| pages | array 必填 | 最少项 1；元素为对象 见子表 |
| rules | object 必填 | 字段结构见对应子对象 |

### A4 整套组合合同 sections 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| section_id | string 必填 | 最少字符 1 |
| title | string 必填 | 最少字符 1 |
| purpose | string 必填 | 最少字符 1 |
| page_ids | array 必填 | 最少项 1；元素 string 最少字符 1 |
| expected_roles | array 可选 | 元素 page_role词表 见3 2 |

### A4 整套组合合同 pages 元素

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| page_id | string 必填 | 最少字符 1 |
| section_id | string 必填 | 最少字符 1 |
| role | enum 必填 | page_role词表 见3 2 |
| transition | enum 必填 | 枚举 open / continue / pivot / synthesize / close |
| narrative_job | string 必填 | 最少字符 1 |
| repetition_exception | object 可选 | 字段结构见对应子对象 |

### A4 整套组合合同 rules

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| require_cover | boolean 必填 | 仅类型约束 |
| require_close | boolean 必填 | 仅类型约束 |
| require_unique_page_messages | boolean 必填 | 仅类型约束 |
| max_consecutive_same_family | integer 必填 | 最小值 1；最大值 6 |
| max_consecutive_same_layout | integer 必填 | 最小值 1；最大值 6 |
| max_consecutive_same_composition | integer 可选 | 最小值 1；最大值 6 |
| max_consecutive_high_density | integer 必填 | 最小值 1；最大值 5 |
| duplicate_message_similarity | number 必填 | 最小值 0.7；最大值 1 |
| warning_policy | enum 必填 | 枚举 report / block |

### A4 repetition_exception

| 字段 | 类型及必填性 | 结构约束 |
|---|---|---|
| applies_to | array 必填 | 最少项 1；元素 枚举 message / exhibit_family / layout / density / composition_variant |
| reason | string 必填 | 最少字符 1 |

上述对象通常additionalProperties=false，未列字段会被拒绝。例外包括data和handoff.composition等开放object；composition随后会再按专用Schema验证。旧VF 1.1仍保留供旧交接读取，不用于新建1.2严格交接。

## 附录B 页面门禁错误码与代码位置

下表覆盖page-content-gate.mjs内47个规则错误码，加上结构转换和回执不匹配共49项。行号对应本次核验版本；修改代码后需重新生成映射。所有规则issue的severity为blocking；proof_intent不一致的提示属于warnings而非以下错误码。

| 错误码 | 含义 | 源码位置 |
|---|---|---|
| VF_SCHEMA_INVALID | Schema错误转换 | C03 第87行 |
| MESSAGE_WEAK | Message过短或含占位词 | C03 第107行 |
| MESSAGE_TYPE_INVALID | 行政页未声明administrative | C03 第109行 |
| MESSAGE_NOT_CONCLUSION | 实质页未声明conclusion | C03 第111行 |
| PAGE_QUESTION_MISSING | 页面问题不足 | C03 第112行 |
| PROOF_BURDEN_MISSING | 证明负担不足 | C03 第113行 |
| SO_WHAT_MISSING | 管理含义不足 | C03 第114行 |
| ANALYSIS_STATE_INVALID | 行政页分析状态不支持 | C03 第118行 |
| ANALYSIS_NOT_READY | 实质页分析未READY | C03 第120行 |
| ANALYSIS_TRACE_MISSING | 缺analysis ID | C03 第121行 |
| FINDING_TRACE_MISSING | 缺finding ID | C03 第122行 |
| SOURCE_ID_DUPLICATE | 来源ID重复 | C03 第130行 |
| EVIDENCE_ID_DUPLICATE | 证据ID重复 | C03 第131行 |
| CLAIM_ID_DUPLICATE | 主张ID重复 | C03 第132行 |
| EXHIBIT_ID_DUPLICATE | 展现ID重复 | C03 第133行 |
| BLOCK_ID_DUPLICATE | 内容块ID重复 | C03 第134行 |
| SOURCE_PLACEHOLDER | 来源含占位词 | C03 第137行 |
| SUPPORTING_BLOCKS_MISSING | 实质页没有解释块 | C03 第140行 |
| BLOCK_BODY_WEAK | 正文不足 | C03 第142行 |
| BLOCK_IMPLICATION_WEAK | 解释块含义不足 | C03 第143行 |
| BLOCK_CLAIM_MISSING | 解释块未映射主张 | C03 第144行 |
| BLOCK_EVIDENCE_MISSING | 解释块未映射证据 | C03 第145行 |
| BLOCK_CLAIM_UNKNOWN | 解释块引用未知主张 | C03 第147行 |
| BLOCK_EVIDENCE_UNKNOWN | 解释块引用未知证据 | C03 第150行 |
| METRIC_WITHOUT_QUANTITATIVE_CLAIM | 数值几何未映射量化主张 | C03 第154行 |
| CLAIMS_MISSING | 实质页无主张 | C03 第158行 |
| CLAIM_STATEMENT_WEAK | 主张文字不足 | C03 第160行 |
| MATERIAL_CLAIM_UNSUPPORTED | 重要主张无证据 | C03 第161行 |
| CLAIM_EVIDENCE_UNKNOWN | 主张引用未知证据 | C03 第163行 |
| QUANTITATIVE_FIELD_MISSING | 量化定义字段缺失 | C03 第167行 |
| QUANTITATIVE_EXHIBIT_MISSING | 量化主张缺exhibit | C03 第170行 |
| EXHIBIT_CLAIM_BACKLINK_MISSING | 展现未反向引用主张 | C03 第171行 |
| EVIDENCE_DESCRIPTION_WEAK | 证据描述不足 | C03 第176行 |
| EVIDENCE_SOURCE_MISSING | 事实或计算证据缺来源 | C03 第177行 |
| EVIDENCE_SOURCE_UNKNOWN | 证据引用未知来源 | C03 第179行 |
| EXHIBIT_QUESTION_WEAK | 展现分析问题不足 | C03 第184行 |
| EXHIBIT_TAKEAWAY_WEAK | 展现结论不足 | C03 第185行 |
| EXHIBIT_CLAIMS_MISSING | 展现未证明任何主张 | C03 第186行 |
| EXHIBIT_CLAIM_UNKNOWN | 展现引用未知主张 | C03 第188行 |
| EXHIBIT_DATA_MISSING | 量化展现缺所需数据清单 | C03 第191行 |
| EXHIBIT_SOURCE_MISSING | 已提供或已核验数据缺来源 | C03 第192行 |
| EXHIBIT_SOURCE_UNKNOWN | 展现引用未知来源 | C03 第194行 |
| VISUAL_RELATIONSHIP_MISSING | 缺证明关系 | C03 第198行 |
| BLOCKING_EVIDENCE_GAP | 存在阻断缺口 | C03 第203行 |
| REVIEW_STATE_NOT_READY | review模式仍为WIP | C03 第207行 |
| VF_STATUS_REQUIRED | handoff不是VF或LOCKED | C03 第209行 |
| APPROVAL_RECORD_MISSING | 缺批准记录 | C03 第211行 |
| APPROVAL_VERSION_MISMATCH | 批准版本与内容版本不一致 | C03 第213行 |
| GATE_RECEIPT_MISMATCH | 回执与当前字节和策略的重放不一致 | C03 第273行 |

## 附录C 代码映射与源文件指纹

P代表插件包根目录mbb-problem-solving/。本说明中的函数签名为阅读简写，默认值和行为以对应代码为准。

| 编号及模块 | 相对P的路径 | 定位说明 |
|---|---|---|
| C01 技能及交互协议 | skills/*/SKILL.md；对应references与agents/openai.yaml | 四角色与宿主执行约定 |
| C02 Schema引擎 | runtime/lib/schema-validator.mjs | 33至102递归；104至120错误；123至134加载与接口 |
| C03 页面Gate | runtime/lib/page-content-gate.mjs | 52至123入口分支；125至215关系与批准；220至277回执及重放 |
| C04 Gate策略 | runtime/registry/page-content-gate-policy-v1.json | 行政页、文字长度、占位、量化字段与handoff状态 |
| C05 交接Validator | runtime/lib/handoff-validator.mjs | 35至80范围指纹；82至165逐页；167至218审计与队列 |
| C06 交接Builder | skills/manage-mbb-engagement/scripts/build_mbb_style_handoff.mjs | 11至20清单读取；24至59参数路径写入；61至80入口检查；82至120逐页；122至152信封及提交 |
| C07 页面CLI | skills/develop-mbb-pages/scripts/validate_page_content.mjs | 10至19清单读取；31至48读取校验输出退出码 |
| C08 Validator CLI | skills/manage-mbb-engagement/scripts/validate_mbb_style_handoff.mjs | 17至25读取及审计输出 |
| C09 合同指纹 | runtime/lib/contract-fingerprints.mjs | 8至21四份Schema加策略的哈希 |
| C10 JSON Schema | runtime/contracts/ | VF v2、旧VF 1.1、Receipt v1、Handoff v1、Composition v1 |
| C11 现有QA | runtime/qa/ | 内容门禁、交接及便携路径3组 |
| C12 回归样例 | runtime/fixtures/ | 合成内容、草稿、回执与交接示例 |

### C1 关键源码哈希

```text
.codex-plugin/plugin.json
2f6c851c70b072b0dc884802b04566cb34895975875538d1cc6f8648c17a9d4f
.qoder-plugin/plugin.json
699db5ad68e977a047f23c53b8fde26891fb2462e581c71073704563e416b896
runtime/lib/schema-validator.mjs
d7a7301cb50e0759bff4a4cee7ae41b4635bc1ee6400cc948bf02006f45c4379
runtime/lib/page-content-gate.mjs
8f807c1b4cf73e4e2a0ce858ab5f511e76253272599346d8ebc47e27e9c82c28
runtime/lib/handoff-validator.mjs
3547bb4793ecdc36ab05658d1ac54a0f39e639b22f77ec5b7fae910cd2e51352
runtime/lib/contract-fingerprints.mjs
96ff81183e0da96ed80c7585720ccfe4734b8a91b9d97017a6f25ab6bf1d4e98
runtime/registry/page-content-gate-policy-v1.json
686412163fe397d7f1d4629c9e3d94affff9a4bf8f9160e54b477b24403be0ff
```
