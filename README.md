# DrD MBB Problem Solving 插件（skills）

MBB（McKinsey / BCG / Bain）式问题解决与内容工程插件：从题目与材料分析、解决思路、Storyline、章节逻辑、逐页 Message，到证据化页面内容、独立逻辑审查、VF 审批，以及交接给 MBB Style 插件的可审计 Deck Handoff。

同一份代码包兼容 **Qoder** 和 **Codex** 两种宿主。

## 技能

| 技能 | 用途 |
|---|---|
| `manage-mbb-engagement` | 端到端总控：题目材料 → 解决思路 → Storyline → 逐页 VF → 审批 → 交接 |
| `apply-mbb-methods` | 按业务目标选择并实际应用 MBB 方法库，产出证据化分析 |
| `develop-mbb-pages` | 把 Storyline 展开为逐页 Message 和 VF Page Contract v2 |
| `review-mbb-logic` | 独立审查逻辑与证据链（MECE、因果、支撑、So What），给出修正版 |

## 文档

- [产品说明](docs/MBB问题解决_产品说明.md)：适用场景、四个技能、使用流程、交付内容与审查批准规则，面向使用者。
- [技术架构与详细设计说明](docs/MBB问题解决_技术架构与详细设计说明.md)：模块接口、数据字典、校验规则、异常处理与代码映射，面向开发与维护。

两份文档均为 Markdown 格式，可直接在 GitHub 上阅读，与 0.6.0 版本对应。同目录下的 `.docx` 文件是内容相同的 Word 版本，供下载编辑。

## 安装

### Qoder

1. 下载本仓库并打包：`zip -r mbb-problem-solving.zip mbb-problem-solving`（在仓库根目录执行，须保持 `mbb-problem-solving/` 作为顶层目录）。
2. 在 Qoder 中安装本地插件，选择该 zip。清单文件为 `mbb-problem-solving/.qoder-plugin/plugin.json`。

### Codex

直接使用 `mbb-problem-solving/` 目录，清单文件为 `mbb-problem-solving/.codex-plugin/plugin.json`。

## 目录结构

```
mbb-problem-solving/
├── .qoder-plugin/plugin.json   # Qoder 清单
├── .codex-plugin/plugin.json   # Codex 清单（两套清单版本号保持一致）
├── skills/                     # 4 个技能及其参考文档、校验脚本
└── runtime/
    ├── contracts/             # JSON Schema（VF Page Contract、Deck Handoff、Gate Receipt）
    ├── lib/                    # 门禁与校验实现（纯 Node.js，无第三方依赖）
    ├── qa/                     # 自带测试
    ├── fixtures/               # 示例数据
    └── registry/               # 门禁策略
```

## 测试

需要 Node.js（已在 v24 上验证），无外部依赖：

```bash
cd mbb-problem-solving/runtime/qa
node test_handoff_contract.mjs
node test_page_content_gate.mjs
node test_portable_paths.mjs
```

## 说明

- 运行时脚本只做本地文件读写，不发起网络请求，不读取环境变量或凭据。
- 视觉设计与文件生成由独立的 MBB Style 插件负责，本插件只负责到 VF 审批和内容交接。
