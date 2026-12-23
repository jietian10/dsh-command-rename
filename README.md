# dsh-command-rename

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![DSH plugin](https://img.shields.io/badge/DSH-plugin-4f7cf7)](https://github.com/jietian10/dsh-command-rename)
[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.4-4f7cf7)](https://github.com/jietian10/dsh-command-rename)

DeepSeek Harness（DSH）插件：给会话加上 `/rename` 斜杠指令，在输入框里直接改会话标题，**立即生效，不经过模型回合**。

标签 / Topics：`dsh-plugin` · `dsh` · `deepseek-harness` · `deepseek` · `rename` · `session-title` · `slash-command` · `plugin`

## 用法

| 输入 | 行为 |
|---|---|
| `/rename <新标题>` | 直接把当前会话改名为指定标题，并固定标题（自动标题不再覆盖） |
| `/rename` | 不带参数：由 AI 根据当前对话自动总结命名 |

示例：

```text
/rename 发布 dsh-turn-outputs v0.1.0
/rename
```

无参路径调用官方 `sessionTitle.refresh()`，复用当前已注册的标题生成器（例如自动标题插件），和设置页的「重新生成」按钮走同一条路径；若没有挂载 AI 生成器，会回退为默认标题，并在结果里说明。

## 安装

在 DSH 侧边栏「插件」页点安装，填入本仓库地址即可，无需手动构建（纯 JavaScript、无运行时依赖）：

```
https://github.com/jietian10/dsh-command-rename
```

也可以下载 Release 里的 zip，解压后在 DSH「插件」页添加本地目录（`package.json` 所在目录）。

> 安装后请确认「插件」页里的 `dsh-command-rename` 已启用；若输入框里暂时没有 `/rename`，重新打开会话或重启 DSH 即可。

## 说明与限制

- 标题会经过官方 `sessionTitle` 服务的清洗与长度截断，返回文本显示的是最终被接受的标题。
- 改名结果是会话日志里一条持久的 `session/title` 事件，重启、恢复会话后仍然保留；侧边栏列表同步更新。
- 空标题、会话无内容、生成器报错都会以指令错误的形式返回，**不会**写入标题。
- `/rename` 不带参数时需要当前 profile 已挂载标题生成器；没有挂载时官方 `sessionTitle.refresh()` 会回退为默认标题并提示。
- 已在 **Windows + DSH Desktop 0.3.0-rc.4** 上使用；其它平台未单独验证（插件只调用 DSH 官方服务，无平台相关代码）。

## 开发与测试

纯 ESM，无构建步骤、无运行时依赖：

```bash
node --check index.js
node --test tests/*.test.mjs
```

- `index.js`：注册全局 `/rename` 命令；带标题走 `sessionTitle.rename()`，不带标题走 `sessionTitle.refresh()`。
- `cordis.patch.yml`：DSH bundle 层，插入 `command-rename` 插件行。
- `locale/zh.json`、`locale/en.json`、`icon.svg`：插件管理页展示元数据与图标。

## 许可证

[MIT](LICENSE) © 2026 jietian10
