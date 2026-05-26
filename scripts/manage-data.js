#!/usr/bin/env node
// Remote data management tool for https://www.jxwh.net.cn
// Uses plink to SSH into server and modify data files directly.
// Usage: node scripts/manage-data.js <command> [options]

import { execSync } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PLINK = 'D:\\DownLoad\\plink.exe'
const PSCP = 'D:\\DownLoad\\pscp.exe'
const HOST = 'root@8.136.142.187'
const PASSWORD = 'Xuailin0813'
const REMOTE_DIR = '/opt/lucky-disposition/server/data'

const REMOTE_FILES = {
  visits: `${REMOTE_DIR}/visits.json`,
  pool: `${REMOTE_DIR}/prize-pool.json`,
  entries: `${REMOTE_DIR}/entries.jsonl`,
}

// ── SSH helpers ──

function ssh(cmd) {
  return execSync(`${PLINK} -pw ${PASSWORD} ${HOST} "${cmd}"`, {
    encoding: 'utf-8',
    timeout: 15000,
  }).trim()
}

function readRemoteJson(key) {
  try {
    const json = ssh(`cat ${REMOTE_FILES[key]}`)
    return JSON.parse(json)
  } catch {
    return null
  }
}

function writeRemoteJson(key, data) {
  const tmp = `/tmp/_md_${key}_${Date.now()}.json`
  const content = JSON.stringify(data, null, 2) + '\n'
  // Write content to tmp file via heredoc, then move
  const escaped = content.replace(/'/g, "'\"'\"'")
  ssh(`cat > ${tmp} << 'JSONEOF'\n${content}\nJSONEOF\nmv ${tmp} ${REMOTE_FILES[key]}`)
}

function readRemoteEntries() {
  try {
    const content = ssh(`cat ${REMOTE_FILES.entries} 2>/dev/null`)
    if (!content) return []
    return content.split('\n').filter(Boolean).map(line => {
      try { return JSON.parse(line) } catch { return null }
    }).filter(Boolean)
  } catch {
    return []
  }
}

function writeRemoteEntries(entries) {
  const tmp = `/tmp/_md_entries_${Date.now()}.jsonl`
  const lines = entries.map(e => JSON.stringify(e)).join('\n')
  ssh(`cat > ${tmp} << 'EOF'\n${lines}\nEOF\nmv ${tmp} ${REMOTE_FILES.entries}`)
  console.log(`  已保存 (${entries.length} 条)`)
}

function deleteRemoteFile(key) {
  ssh(`> ${REMOTE_FILES[key]}`)
}

function printTable(headers, rows) {
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map(r => String(r[i] ?? '').length))
  )
  const pad = (s, w) => String(s).padEnd(w)
  const sep = widths.map(w => '─'.repeat(w)).join('─┼─')
  console.log(headers.map((h, i) => pad(h, widths[i])).join(' │ '))
  console.log(sep)
  rows.forEach(r => {
    console.log(r.map((c, i) => pad(c ?? '', widths[i])).join(' │ '))
  })
  console.log(`\n共 ${rows.length} 条`)
}

// ── Commands ──

const commands = {
  // ─── visits.json ───

  'visits:list'() {
    const data = readRemoteJson('visits')
    if (!data) return console.log('visits.json 不存在')
    console.log(`总访问: ${data.total}`)
    console.log('每日明细:')
    const entries = Object.entries(data.daily || {})
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, count]) => [date, String(count)])
    printTable(['日期', '访问数'], entries)
  },

  'visits:set'(args) {
    const [key, value] = parseArgs(args)
    if (!key || value === undefined) return console.log('用法: visits:set <日期> <数量>')
    let data = readRemoteJson('visits') || { total: 0, daily: {} }
    const old = data.daily[key] || 0
    data.daily[key] = Number(value)
    data.total = Object.values(data.daily).reduce((s, v) => s + v, 0)
    writeRemoteJson('visits', data)
    console.log(`  ${key}: ${old} → ${value}`)
  },

  'visits:add'(args) {
    const [key, value] = parseArgs(args)
    if (!key || value === undefined) return console.log('用法: visits:add <日期> <数量>')
    let data = readRemoteJson('visits') || { total: 0, daily: {} }
    data.daily[key] = (data.daily[key] || 0) + Number(value)
    data.total = Object.values(data.daily).reduce((s, v) => s + v, 0)
    writeRemoteJson('visits', data)
    console.log(`  ${key}: +${value} → ${data.daily[key]}`)
  },

  'visits:delete'(args) {
    const [key] = parseArgs(args)
    if (!key) return console.log('用法: visits:delete <日期>')
    let data = readRemoteJson('visits') || { total: 0, daily: {} }
    if (!data.daily[key]) return console.log(`  ${key} 不存在`)
    delete data.daily[key]
    data.total = Object.values(data.daily).reduce((s, v) => s + v, 0)
    writeRemoteJson('visits', data)
    console.log(`  已删除 ${key}`)
  },

  'visits:reset'() {
    writeRemoteJson('visits', { total: 0, daily: {} })
    console.log('  访问数据已重置')
  },

  // ─── prize-pool.json ───

  'pool:list'() {
    const data = readRemoteJson('pool')
    if (!data) return console.log('prize-pool.json 不存在（使用默认配置）')
    const rows = data.map(s => [
      s.id, s.name, s.angle + '°',
      String(s.probability), String(s.maxCount),
      s.isWin ? '是' : '否',
    ])
    printTable(['ID', '名称', '角度', '概率', '上限', '中奖'], rows)
  },

  'pool:set'(args) {
    const [id, field, value] = args
    if (!id || !field || value === undefined)
      return console.log('用法: pool:set <id> <字段> <值>')
    let data = readRemoteJson('pool')
    if (!data) return console.log('prize-pool.json 不存在')
    const sector = data.find(s => s.id === id)
    if (!sector) return console.log(`  ID "${id}" 不存在`)
    const old = sector[field]
    sector[field] = isNaN(Number(value)) ? value : Number(value)
    writeRemoteJson('pool', data)
    console.log(`  ${id}.${field}: ${old} → ${sector[field]}`)
  },

  'pool:add'(args) {
    const [id] = args
    if (!id) return console.log('用法: pool:add <id>')
    let data = readRemoteJson('pool') || []
    if (data.find(s => s.id === id)) return console.log(`  ID "${id}" 已存在`)
    data.push({ id, name: '新奖品', angle: 0, probability: 0, maxCount: 0, isWin: false })
    writeRemoteJson('pool', data)
  },

  'pool:delete'(args) {
    const [id] = args
    if (!id) return console.log('用法: pool:delete <id>')
    let data = readRemoteJson('pool')
    if (!data) return console.log('prize-pool.json 不存在')
    const len = data.length
    data = data.filter(s => s.id !== id)
    if (data.length === len) return console.log(`  ID "${id}" 不存在`)
    writeRemoteJson('pool', data)
    console.log(`  已删除 ${id}`)
  },

  'pool:reset'() {
    const defaults = [
      { id: 'first',   name: '一等奖',   angle: 0,   probability: 0.025, maxCount: 2,  isWin: true  },
      { id: 'retry_1', name: '再来一次', angle: 36,  probability: 14.05, maxCount: 0,  isWin: false },
      { id: 'second',  name: '二等奖',   angle: 72,  probability: 0.05,  maxCount: 4,  isWin: true  },
      { id: 'none_1',  name: '谢谢参与', angle: 108, probability: 19,    maxCount: 0,  isWin: false },
      { id: 'third',   name: '三等奖',   angle: 144, probability: 0.125, maxCount: 10, isWin: true  },
      { id: 'none_2',  name: '谢谢参与', angle: 180, probability: 19,    maxCount: 0,  isWin: false },
      { id: 'retry_2', name: '再来一次', angle: 216, probability: 14,    maxCount: 0,  isWin: false },
      { id: 'none_3',  name: '谢谢参与', angle: 252, probability: 19,    maxCount: 0,  isWin: false },
      { id: 'lucky',   name: '幸运奖',   angle: 288, probability: 0.25,  maxCount: 20, isWin: true  },
      { id: 'none_4',  name: '谢谢参与', angle: 324, probability: 14.5,  maxCount: 0,  isWin: false },
    ]
    writeRemoteJson('pool', defaults)
    console.log('  奖品池已恢复默认')
  },

  // ─── entries.jsonl ───

  'entries:list'() {
    const entries = readRemoteEntries()
    if (!entries.length) return console.log('entries.jsonl 为空')
    const rows = entries.map((e, i) => [
      String(i + 1), e.name, e.phone, e.address, e.prizeLevel,
      e.time.slice(0, 16).replace('T', ' '),
    ])
    printTable(['#', '姓名', '手机', '地址', '奖品', '时间'], rows)
  },

  'entries:get'(args) {
    const entries = readRemoteEntries()
    const idx = parseInt(args[0])
    if (isNaN(idx) || idx < 1 || idx > entries.length)
      return console.log(`用法: entries:get <序号> (1-${entries.length})`)
    console.log(JSON.stringify(entries[idx - 1], null, 2))
  },

  'entries:add'(args) {
    if (args.length < 4)
      return console.log('用法: entries:add <姓名> <手机> <地址> <奖品>')
    const [name, phone, address, prizeLevel] = args
    if (!/^1[3-9]\d{9}$/.test(phone)) return console.log('  手机号格式不正确')
    const entry = {
      id: crypto.randomUUID(), name, phone, address, prizeLevel,
      time: new Date().toISOString(),
    }
    const entries = readRemoteEntries()
    entries.push(entry)
    writeRemoteEntries(entries)
    console.log(`  已添加: ${name} / ${phone}`)
  },

  'entries:edit'(args) {
    if (args.length < 2)
      return console.log('用法: entries:edit <序号> <字段> <值>')
    const entries = readRemoteEntries()
    const idx = parseInt(args[0])
    if (isNaN(idx) || idx < 1 || idx > entries.length)
      return console.log(`序号无效 (1-${entries.length})`)
    const [, field, value] = args
    if (!entries[0]?.hasOwnProperty(field))
      return console.log(`字段不存在: ${field} (可用: ${Object.keys(entries[0] || {}).join(', ')})`)
    const old = entries[idx - 1][field]
    entries[idx - 1][field] = value
    writeRemoteEntries(entries)
    console.log(`  #${idx}.${field}: ${old} → ${value}`)
  },

  'entries:delete'(args) {
    const [input] = args
    if (!input) return console.log('用法: entries:delete <序号> 或 entries:delete phone:<手机号>')
    let entries = readRemoteEntries()

    if (input.startsWith('phone:')) {
      const phone = input.slice(6)
      const count = entries.filter(e => e.phone === phone).length
      entries = entries.filter(e => e.phone !== phone)
      if (!count) return console.log(`  手机号 ${phone} 未找到`)
      writeRemoteEntries(entries)
      console.log(`  已删除 ${count} 条 (phone=${phone})`)
      return
    }

    const idx = parseInt(input)
    if (isNaN(idx) || idx < 1 || idx > entries.length)
      return console.log(`序号无效 (1-${entries.length})`)
    const removed = entries.splice(idx - 1, 1)
    writeRemoteEntries(entries)
    console.log(`  已删除 #${idx}: ${removed[0].name} / ${removed[0].phone}`)
  },

  'entries:export'(args) {
    const entries = readRemoteEntries()
    if (!entries.length) return console.log('entries.jsonl 为空，无需导出')
    const header = 'id,name,phone,address,prizeLevel,time'
    const rows = entries.map(e =>
      [e.id, e.name, e.phone, e.address, e.prizeLevel, e.time]
        .map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')
    )
    const csv = '﻿' + [header, ...rows].join('\n')

    // Determine output path
    const outPath = args[0] || path.join(__dirname, 'entries.csv')
    import('fs').then(fs => {
      fs.writeFileSync(outPath, csv, 'utf-8')
      console.log(`  已导出: ${outPath} (${entries.length} 条)`)
    })
  },

  'entries:reset'() {
    ssh(`> ${REMOTE_FILES.entries}`)
    console.log('  条目数据已清空')
  },

  // ─── Help ───

  'help'() {
    console.log(`
远程数据管理工具 — 直接修改 https://www.jxwh.net.cn 服务器数据

visits.json（访问统计）
  visits:list              列出所有访问数据
  visits:set <日期> <数量>   设置某日访问数
  visits:add <日期> <数量>   增加某日访问数
  visits:delete <日期>       删除某日记录
  visits:reset               重置为空

prize-pool.json（奖品池配置）
  pool:list                  列出所有奖品
  pool:set <id> <字段> <值>   修改字段（如 pool:set first maxCount 5）
  pool:add <id>              新增奖品
  pool:delete <id>           删除奖品
  pool:reset                 恢复默认

entries.jsonl（表单提交）
  entries:list               列出所有条目
  entries:get <序号>          查看单条详情
  entries:add <姓名> <手机> <地址> <奖品>  新增条目
  entries:edit <序号> <字段> <值>  编辑字段
  entries:delete <序号|phone:手机号>     删除条目
  entries:export [路径]       导出为 CSV（本地）
  entries:reset              清空所有数据

用法: node scripts/manage-data.js <command> [参数]
`)
  },
}

function parseArgs(args) {
  return args.map(a => {
    if (a.startsWith('"') && a.endsWith('"')) return a.slice(1, -1)
    return a
  })
}

// ── Main ──

const [cmd, ...args] = process.argv.slice(2)
if (!cmd || !commands[cmd]) {
  commands.help()
  process.exit(cmd && !commands[cmd] ? 1 : 0)
}
commands[cmd](args)
