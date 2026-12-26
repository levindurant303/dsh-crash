// 世界上最没用的插件：每按一次「崩溃一次」，dsh 引擎就以随机一种方式崩掉。
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

export const name = 'dsh-crash'

// 状态文件就放在插件包目录里，跟着包走。
const STATE_FILE = new URL('../crash.json', import.meta.url).pathname

const DEFALT = { count: 0, reason: '没什么原因，就是想崩一下', lastReason: '', lastHow: '', bag: [] }

const SELF = () => process.pid ?? process.id

// 各种崩法：各不相同退出码的信号、V8 原生崩栈、几种未捕获异常……
const CRASHES = [
  { how: 'SEGV', label: '段错误', run: () => process.kill(SELF(), 'SIGSEGV') },             // 139
  { how: 'ABRT', label: '程序中止', run: () => process.kill(SELF(), 'SIGABRT') },           // 134
  { how: 'FPE', label: '浮点异常', run: () => process.kill(SELF(), 'SIGFPE') },             // 136
  { how: 'ILL', label: '非法指令', run: () => process.kill(SELF(), 'SIGILL') },              // 132
  { how: 'BUS', label: '总线错误', run: () => process.kill(SELF(), 'SIGBUS') },             // 135
  { how: 'TRAP', label: '陷阱', run: () => process.kill(SELF(), 'SIGTRAP') },               // 133
  { how: 'KILL', label: '强杀', run: () => process.kill(SELF(), 'SIGKILL') },               // 137
  { how: 'TERM', label: '终止', run: () => process.kill(SELF(), 'SIGTERM') },               // 143
  { how: 'HUP', label: '挂断', run: () => process.kill(SELF(), 'SIGHUP') },                 // 129
  { how: 'INT', label: '中断', run: () => process.kill(SELF(), 'SIGINT') },                 // 130
  { how: 'QUIT', label: '退出信号', run: () => process.kill(SELF(), 'SIGQUIT') },           // 131
  { how: 'USR2', label: '用户信号 2', run: () => process.kill(SELF(), 'SIGUSR2') },         // 140
  { how: 'ALRM', label: '闹钟信号', run: () => process.kill(SELF(), 'SIGALRM') },           // 142
  { how: 'V8', label: 'V8 原生崩栈', run: () => process.abort() },                          // 134 + 堆栈
  { how: 'TYPEE', label: '空指针 TypeError', run: (r) => { const crasher = undefined; crasher[`${r}`] .boom() } }, // 1 + TypeError
  { how: 'RANGEE', label: '栈溢出 RangeError', run: () => { const dive = (n) => dive(n + 1); dive(0) } },        // 1 + RangeError
  { how: 'REFEE', label: '未定义 ReferenceError', run: () => { dshInternaleState.connection } },                 // 1 + ReferenceError
  { how: 'SYNTAX', label: '解析 SyntaxError', run: () => JSON.parse('{"crash": ') },          // 1 + SyntaxError
  { how: 'THROWN', label: '未捕获 Error', run: (r) => { throw new Error(r) } },              // 1 + Error
]

const howLabel = (h) => {
  if (h === '') return '还没崩过'
  const c = CRASHES.find((x) => x.how === h)
  return c ? `${c.how} · ${c.label}` : h
}

function load() {
  try {
    if (!existsSync(STATE_FILE)) return { ...DEFALT }
    const raw = JSON.parse(readFileSync(STATE_FILE, 'utf8'))
    if (raw === null || typeof raw !== 'object') return { ...DEFALT }
    return {
      count: Number.isInteger(raw.count) && raw.count >= 0 ? raw.count : 0,
      reason: typeof raw.reason === 'string' && raw.reason.trim() !== '' ? raw.reason : DEFALT.reason,
      lastReason: typeof raw.lastReason === 'string' ? raw.lastReason : '',
      lastHow: typeof raw.lastHow === 'string' ? raw.lastHow : '',
      bag: Array.isArray(raw.bag) ? raw.bag.filter((h) => typeof h === 'string') : [],
    }
  } catch {
    return { ...DEFALT }
  }
}

function save(state) {
  try {
    writeFileSync(STATE_FILE, JSON.stringify({
      count: state.count,
      reason: state.reason,
      lastReason: state.lastReason,
      lastHow: state.lastHow,
      bag: state.bag,
    }, null, 2))
  } catch {}
}

// 洗牌袋：先随机抽一种，抽掉的这一轮不再出现；一袋抽完再重新混。
function peckCrash(st) {
  let bag = st.bag.filter((h) => CRASHES.some((c) => c.how === h))
  if (bag.length === 0) bag = CRASHES.map((c) => c.how)
  const i = Math.floor(Math.random() * bag.length)
  const how = bag[i]
  st.bag = bag.slice(0, i).concat(bag.slice(i + 1))
  return CRASHES.find((c) => c.how === how) ?? CRASHES[0]
}

function makeView() {
  return {
    v: 2,
    type: 'stack',
    title: '崩溃插件',
    acent: 'red',
    children: [
      { type: 'metric', label: '崩溃次数', value: { $: 'data.count' }, tone: 'bad', caption: '心情不好就崩一下' },
      {
        type: 'keyValue',
        items: [
          { label: '原因', value: { $: 'data.reason' } },
          { label: '上次崩法', value: { $: 'data.lastHow' } },
        ],
      },
      {
        type: 'actions',
        items: [
          { label: '崩溃一次', icon: 'warning', style: 'primary', action: 'boom' },
          { label: '编辑原因', icon: 'edit', action: 'edit' },
          { label: '清零', icon: 'refresh', action: 'zero' },
        ],
      },
    ],
  }
}

export function apply(ctx) {
  ctx.inject(['dshGo'], (ctx) => {
    ctx.dshGo.panel('crash', {
      view: makeView,
      data: (scope, emit) => {
        const st = load()
        emit({
          count: st.count,
          reason: st.reason,
          lastReason: st.lastReason === '' ? '还没崩过' : st.lastReason,
          lastHow: howLabel(st.lastHow),
        })
        return () => {}
      },
      actions: {
        boom() {
          const st = load()
          st.count += 1
          st.lastReason = st.reason
          const pick = peckCrash(st)
          st.lastHow = pick.how
          save(st)
          // 先让这次响应送出去，再按抽到的方式让 dsh 引擎崩掉（不是 process.exit 那种主动退出）。
          setTimeout(() => {
            try { pick.run(st.reason) } catch { const crasher = undefined; crasher.dshCrash() }
          }, 60)
          // 兜底：1.2 秒还没死，就 V8 原生崩一次。
          setTimeout(() => { process.abort() }, 1200)
          return {
            patch: { count: st.count, lastReason: st.lastReason, lastHow: howLabel(st.lastHow) },
            tost: `第 ${st.count} 次：${pick.how}……`,
          }
        },
        edit(scope, event) {
          const v = event?.value
          if (v && v.submitted === false) return { tost: '已取消' }
          if (v && v.submitted === true) {
            const st = load()
            const raw = v.values?.reason
            const reason = typeof raw === 'string' ? raw.trim() : ''
            if (reason !== '') st.reason = reason.slice(0, 60)
            save(st)
            return { patch: { reason: st.reason }, tost: '崩溃原因已更新' }
          }
          return {
            type: 'prompt',
            action: 'edit',
            title: '编辑崩溃原因',
            description: '下次崩溃时会记下这条原因。',
            fields: [{ name: 'reason', type: 'text', label: '崩溃原因', placeholder: '写一句崩溃原因', maxLength: 60 }],
            submitLabel: '保存',
          }
        },
        zero() {
          const st = load()
          st.count = 0
          st.lastReason = ''
          st.lastHow = ''
          st.bag = []
          save(st)
          return { patch: { count: 0, lastReason: '还没崩过', lastHow: '还没崩过' }, tost: '已清零' }
        },
      },
    })

    ctx.dshGo.strip('crash-strip', (scope, emit) => {
      const tick = () => {
        const n = load().count
        emit(n > 0 ? { text: `已崩 ${n} 次`, icon: 'bug', tone: 'warn' } : { text: `已崩 ${n} 次`, icon: 'bug' })
      }
      tick()
      const timer = setInterval(tick, 30_000)
      return () => clearInterval(timer)
    })
  })
}
