import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
// @ts-expect-error plain JS module shared with the CMS page
import { config } from '../../cms/config.mjs'
// @ts-expect-error plain JS module shared with the CMS page
import { normalize } from '../../cms/normalize.mjs'

interface Field {
  name: string
  widget?: string
  required?: boolean
  root?: boolean
  multiple?: boolean
  fields?: Field[]
  options?: (string | { value: string })[]
  pattern?: [string, string]
  file?: string
  value_field?: string
}
interface FileEntry { name: string; file: string; fields: Field[] }

const entries: FileEntry[] = config.collections.flatMap((c: { files: FileEntry[] }) => c.files)
  .filter((e: FileEntry) => existsSync(resolve(process.cwd(), e.file))) // the gated source is local only

const read = (e: FileEntry) => JSON.parse(readFileSync(resolve(process.cwd(), e.file), 'utf8'))
// A root list is stored as the file's array, under the field's name in the CMS.
const asData = (e: FileEntry): Record<string, unknown> => {
  const data = read(e)
  return e.fields[0]?.root ? { [e.fields[0].name]: data } : data
}

// `tema.*.id` in the referenced file: the values a relation field accepts.
function relationValues(field: Field): Set<string> {
  const target = entries.find(e => e.name === field.file)!
  const [list, key] = field.value_field!.split('.*.')
  return new Set((asData(target)[list] as Record<string, string>[]).map(item => item[key]))
}

function checkObject(obj: Record<string, unknown>, fields: Field[], path: string, errors: string[]) {
  const names = fields.map(f => f.name)
  const keys = Object.keys(obj)
  for (const k of keys.filter(k => !names.includes(k))) errors.push(`${path}.${k}: no CMS field`)
  const order = keys.filter(k => names.includes(k))
  if (order.join() !== names.filter(n => order.includes(n)).join()) errors.push(`${path}: key order ${order} differs from the fields`)
  for (const f of fields) {
    if (!(f.name in obj)) {
      if (f.required !== false && f.widget !== 'hidden' && f.widget !== 'boolean') errors.push(`${path}.${f.name}: required, missing`)
      continue
    }
    checkValue(obj[f.name], f, `${path}.${f.name}`, errors)
  }
}

function checkValue(value: unknown, f: Field, path: string, errors: string[]) {
  if (f.widget === 'list' && f.fields) {
    (value as Record<string, unknown>[]).forEach((item, i) => checkObject(item, f.fields!, `${path}[${i}]`, errors))
  } else if (f.widget === 'object') {
    checkObject(value as Record<string, unknown>, f.fields!, path, errors)
  } else if (f.widget === 'select' || f.widget === 'relation') {
    const allowed = f.widget === 'select'
      ? new Set(f.options!.map(o => (typeof o === 'string' ? o : o.value)))
      : relationValues(f)
    for (const v of f.multiple ? (value as string[]) : [value as string]) {
      if (!allowed.has(v)) errors.push(`${path}: «${v}» is not an option`)
    }
  } else if (f.pattern && !new RegExp(f.pattern[0]).test(value as string)) {
    errors.push(`${path}: «${value}» does not match ${f.pattern[0]}`)
  }
}

describe('cms/config.mjs', () => {
  it.each(entries.map(e => [e.file, e] as const))('has a field for every key in %s, in key order, and accepts every value', (_, e) => {
    const errors: string[] = []
    checkObject(asData(e), e.fields, e.name, errors)
    expect(errors.slice(0, 20)).toEqual([])
  })
})

// The CMS runs normalize() on every save; content written outside the CMS must already be in that form.
describe('content markup', () => {
  it.each(entries.map(e => [e.file, e] as const))('%s holds only the markup the app renders', (_, e) => {
    const data = read(e)
    expect(normalize(data)).toEqual(data)
  })
})
