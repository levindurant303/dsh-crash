# dsh-crash (崩溃插件)

**Crash when you feel bad.**

The world's most useless dsh-go plugin. One tap on **Crash once** makes your local dsh engine genuinely crash — in a random way, never the same twice in a row — then the app brings the engine back up. It counts your crushes, shows the last crash method, and lets you write your own crash reason.

## Install

```sh
dsh plugin --profile web add /path/to/dsh-crash
```

Takes effect right away (no reboot). Entry: the strip above the composer in the dsh-go app; tap it to open the panel. (After editing `lib/index.js`, restart the engine from the app's Engine page.)

## Panel

- Crash count
- Reason, last crash method
- Buttons: **Crash once** · **Edit reason** · **Zero**

Tapping **Crash once** writes the state, returns the UI update, and 60 ms later crashes the dsh engine in the chosen way; the app restarts the engine automatically and the count stays.

## Crash methods (19, shuffled bag — no repeats in a shuffle)

Signals, each with a different exit code:

| Crash way | Exit code |
|---|---|
| SIGHUP hang up | 129 |
| SIGINT interrupt | 130 |
| SIGQUIT quit | 131 |
| SIGILL illegal instruction | 132 |
| SIGTRAP trap | 133 |
| SIGABRT aborted | 134 |
| SIGBUS bus error | 135 |
| SIGFPE floating-point exception | 136 |
| SIGKILL killed | 137 |
| SIGSEGV segmentation fault | 139 |
| SIGUSR2 user signal 2 | 140 |
| SIGALRM alarm | 142 |
| SIGTERM terminated | 143 |

Other wild ways:

- V8 native crash (`process.abort()`, 134 + native/JS stack trace)
- Uncaught `TypeError` (null pointer; the message carries your reason)
- Uncaught `RangeError` (stack overflow)
- Uncaught `ReferenceError` (undeclared variable)
- Uncaught `SyntaxError` (half-parsed JSON)
- Uncaught `Error(your reason)`

Safeguard: if it is still alive after 1.2 s, it falls back to a V8 native crash.

## Files

State lives in `crash.json` next to the package (listed in `.gitignore`, so it does not travel with the repo).

## Uninstall

```sh
dsh plugin --profile web remove dsh-crash
rm -r /path/to/dsh-crash
```
