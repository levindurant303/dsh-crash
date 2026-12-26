# 崩溃插件（dsh-crash）

**心情不好就崩一下。** 世界上最没用的 dsh-go 插件。

每按一次「崩溃一次」，本机 dsh 引擎就会以随机一种方式真的崩掉；崩溃次数、原因和上次崩法会给你记着，崩法一轮里不重复。

## 安装

```sh
dsh plugin --profile web add /path/to/dsh-crash
```

装完不用重启。入口：dsh-go App 输入框上方的状态条，点开面板。
（改过 `lib/index.js` 后，去 App「引擎」页重启一次引擎才生效。）

## 面板

- 崩溃次数
- 原因、上次崩法
- 按钮：**崩溃一次** · **编辑原因** · **清零**

点「崩溃一次」：先写盘、返回界面，60ms 后让 dsh 引擎按抽到的方式崩掉，App 会自动把引擎拉起来（记忆还在）。

## 崩法（19 种，洗牌袋随机，抽过不放回）

信号类，退出码互不相同：

| 崩法 | 退出码 |
|---|---|
| SIGHUP 挂断 | 129 |
| SIGINT 中断 | 130 |
| SIGQUIT 退出信号 | 131 |
| SIGILL 非法指令 | 132 |
| SIGTRAP 陷阱 | 133 |
| SIGABRT 程序中止 | 134 |
| SIGBUS 总线错误 | 135 |
| SIGFPE 浮点异常 | 136 |
| SIGKILL 强杀 | 137 |
| SIGSEGV 段错误 | 139 |
| SIGUSR2 用户信号 2 | 140 |
| SIGALRM 闹钟信号 | 142 |
| SIGTERM 终止 | 143 |

其它诡异崩法：

- V8 原生崩（`process.abort()`，134 + 原生/JS 堆栈）
- 未捕获 `TypeError`（空指针，报错里带上你写的原因）
- 未捕获 `RangeError`（栈溢出）
- 未捕获 `ReferenceError`（未定义变量）
- 未捕获 `SyntaxError`（JSON 解析半截）
- 未捕获 `Error(你的原因)`

兜底：1.2 秒还没死，就 V8 原生崩一次。

## 文件

状态存在插件目录里的 `crash.json`（已进 `.gitignore`，不会跟仓库走）。

## 卸载

```sh
dsh plugin --profile web remove dsh-crash
rm -r /path/to/dsh-crash
```
