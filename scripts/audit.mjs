#!/usr/bin/env node
// 泄漏审计：口令 / 真实 IP / 私钥 / 连接串主机。命中即非零退出，export 拿它当提交门禁。
//   node .agents/skills/tpl-repo/scripts/audit.mjs <目录>
import fs from 'node:fs'
import path from 'node:path'

const target = process.argv[2]
if (!target || !fs.existsSync(target)) {
  console.error('用法：audit.mjs <目录>')
  process.exit(2)
}

const SKIP_DIR = new Set(['node_modules', '.git', 'target', 'dist', 'build', 'logs', '.idea', '.vscode', 'pyenv'])
const SKIP_FILE = /^(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$/
const TEXT = /\.(yml|yaml|properties|xml|json|js|mjs|cjs|ts|vue|java|kt|sql|sh|bat|md|env|conf|ini|toml|txt)$/i

const LOOPBACK = /^(127(\.\d{1,3}){3}|0\.0\.0\.0|localhost|::1|\[::1\])$/
const OK_VALUES = new Set([
  'admin123456', 'changeme', 'changeit', 'your-password', 'your_password', 'xxx', 'xxxx',
  'password', 'true', 'false', 'null', 'none', 'ruoyi', 'minioadmin'
])
const OK_HOSTS = new Set(['8.8.8.8', '1.2.3.4'])

const hits = []
const add = (file, line, kind, value) => {
  const masked = value.length <= 4 ? value[0] + '***' : value.slice(0, 2) + '***'
  hits.push({ file, line, kind, masked })
}

// 值像不像真实口令：允许字母数字与常见符号，排除点号路径、函数调用、标识符、表达式
const looksLiteral = (v) => {
  if (!v || v.length < 5) return false
  if (!/^[A-Za-z0-9@%._+\-/=]+$/.test(v)) return false
  if (/^[a-z][A-Za-z0-9_]*\.[a-z]/i.test(v)) return false // form.password / this.value
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(v)) return false // 纯标识符
  return /\d|[@%+/=_-]/.test(v)
}

const scanText = (file, text) => {
  let inBlock = false
  text.split('\n').forEach((raw, i) => {
    const line = raw.replace(/\s+$/, '')
    if (!line) return
    if (inBlock) {
      if (line.includes('*/')) inBlock = false
      return
    }
    if (line.trimStart().startsWith('/*')) {
      if (!line.includes('*/')) inBlock = true
      return
    }
    const isComment = line.trimStart().startsWith('#') || line.trimStart().startsWith('//') || line.trimStart().startsWith('*')
    const isDotEnv = /\.(env|properties)$/i.test(file) || /\/bin\/gen-env\.sh$/.test(file)

    // 1. 口令/密钥字面值
    if (!isComment || isDotEnv) {
      const m =
        line.match(/(?:password|passwd|pwd|secret|secret[-_]?key|access[-_]?key|api[-_]?key|token)\s*[:=]\s*(.+)$/i) ||
        line.match(/<password>([^<]{4,})<\/password>/i)
      if (m) {
        const v = m[1].trim().replace(/^["']|["',;)]+$/g, '').split(/[\s,;#]/)[0]
        const isRef = v.includes('${') || v.includes('$(') || v.includes('process.env') || v.startsWith('@')
        const envStyle = /^(\$\{?[A-Za-z0-9_]+\}?|\$[A-Za-z0-9_]+)$/.test(v)
        const shortPort = v.length <= 3 && /^\d+$/.test(v)
        if (!isRef && !envStyle && !shortPort && !OK_VALUES.has(v.toLowerCase()) && looksLiteral(v)) {
          add(file, i + 1, '口令/密钥', v)
        }
      }
    }

    // 2. JDBC / redis / mysql 主机
    for (const mm of line.matchAll(/(?:jdbc:[a-z]+:|redis:|mysql:)\/\/([^\s"'?#]*)/gi)) {
      const authority = mm[1]
      if (authority.includes('${')) continue
      const host = authority.includes('@') ? authority.split('@').pop().split(':')[0] : authority.split(':')[0]
      if (host && !LOOPBACK.test(host) && !OK_HOSTS.has(host)) add(file, i + 1, '连接串主机', host)
    }

    // 3. IPv4：跳过私网判断代码与版本号
    const codeish = /startsWith\(|matches\(|Pattern|正则|PrivateAddress|privateIp/i.test(line)
    for (const mm of line.matchAll(/\b((?:\d{1,3}\.){3}\d{1,3})\b/g)) {
      const ip = mm[1]
      if (LOOPBACK.test(ip) || OK_HOSTS.has(ip) || codeish) continue
      if (/^(\d+)\.\1\.\1\.\1$/.test(ip)) continue
      const looksVersion = /version|版本|<version>|jdk|spring|boot|vue|node|pnpm/i.test(line)
      if (looksVersion && !/jdbc|http|host|addr|url|ip|server-addr/i.test(line)) continue
      add(file, i + 1, 'IP', ip)
    }

    // 4. 私钥
    if (/BEGIN (RSA |OPENSSH |EC |PGP )?PRIVATE KEY/.test(line)) add(file, i + 1, '私钥', 'PRIVATE KEY')
  })
}

const walk = (dir) => {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      if (SKIP_DIR.has(ent.name)) continue
      walk(p)
      continue
    }
    if (SKIP_FILE.test(ent.name) || !TEXT.test(ent.name)) continue
    const st = fs.statSync(p)
    if (st.size > 2 * 1024 * 1024) continue
    scanText(p, fs.readFileSync(p, 'utf8'))
  }
}

walk(path.resolve(target))

if (!hits.length) {
  console.log('✅ 泄漏审计通过：口令 / IP / 私钥 0 命中')
  process.exit(0)
}

console.error(`❌ 泄漏审计命中 ${hits.length} 处（值已掩码）：`)
for (const h of hits.slice(0, 80)) console.error(`  ${path.relative(process.cwd(), h.file)}:${h.line} [${h.kind}] ${h.masked}`)
if (hits.length > 80) console.error(`  … 其余 ${hits.length - 80} 处省略`)
console.error('\n处置：口令改 admin123456 占位，地址改 127.0.0.1 / localhost，真实值只进本机 env/*.env。')
process.exit(1)
