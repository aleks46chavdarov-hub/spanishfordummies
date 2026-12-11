import { describe, expect, it } from 'vitest'
import { parseList } from './parseList'
import { parseCsv, readWordFile, readXlsx, tableToLines } from './fileImport'

/** A minimal zip writer (stored or deflated), enough to make test .xlsx files. */
async function makeZip(files: Record<string, string>, deflate: boolean): Promise<ArrayBuffer> {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  for (const [name, content] of Object.entries(files)) {
    const raw = enc.encode(content)
    const data = deflate
      ? new Uint8Array(
          await new Response(
            new ReadableStream({
              start(c) {
                c.enqueue(raw)
                c.close()
              },
            }).pipeThrough(new CompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>),
          ).arrayBuffer(),
        )
      : raw
    const n = enc.encode(name)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(8, deflate ? 8 : 0, true)
    local.setUint32(18, data.length, true)
    local.setUint32(22, raw.length, true)
    local.setUint16(26, n.length, true)
    const head = new DataView(new ArrayBuffer(46))
    head.setUint32(0, 0x02014b50, true)
    head.setUint16(10, deflate ? 8 : 0, true)
    head.setUint32(20, data.length, true)
    head.setUint32(24, raw.length, true)
    head.setUint16(28, n.length, true)
    head.setUint32(42, offset, true)
    parts.push(new Uint8Array(local.buffer), n, data)
    central.push(new Uint8Array(head.buffer), n)
    offset += 30 + n.length + data.length
  }
  const size = central.reduce((s, p) => s + p.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(10, Object.keys(files).length, true)
  end.setUint32(12, size, true)
  end.setUint32(16, offset, true)
  const all = [...parts, ...central, new Uint8Array(end.buffer)]
  const out = new Uint8Array(all.reduce((s, p) => s + p.length, 0))
  let p = 0
  for (const a of all) {
    out.set(a, p)
    p += a.length
  }
  return out.buffer
}

const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
const xlsxFiles = {
  '[Content_Types].xml': '<Types/>',
  'xl/sharedStrings.xml': `<sst ${NS}><si><t>Español</t></si><si><t>Български</t></si><si><t>la casa</t></si><si><t>къща</t></si><si><r><t>el </t></r><r><t>perro</t></r></si><si><t>куче</t></si></sst>`,
  'xl/worksheets/sheet1.xml': `<worksheet ${NS}><sheetData>
    <row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row>
    <row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2" t="s"><v>3</v></c></row>
    <row r="3"><c r="A3" t="s"><v>4</v></c><c r="C3" t="s"><v>5</v></c></row>
    <row r="4"><c r="A4" t="inlineStr"><is><t>vivir</t></is></c><c r="B4"><v>12</v></c><c r="C4" t="inlineStr"><is><t>живея</t></is></c></row>
  </sheetData></worksheet>`,
}

describe('file import', () => {
  it('reads CSV with ; or , and quotes', () => {
    expect(parseCsv('﻿español;búlgaro\r\nla casa;къща\r\n"el médico; la médica";"лекар"\r\n')).toEqual([
      ['español', 'búlgaro'],
      ['la casa', 'къща'],
      ['el médico; la médica', 'лекар'],
    ])
    expect(parseCsv('a,"b, ""c""",d\n\n')).toEqual([['a', 'b, "c"', 'd']])
    expect(parseCsv('casa\tкъща\thouse')).toEqual([['casa', 'къща', 'house']])
  })

  it('maps header columns, or leaves the languages to the list parser', () => {
    const withHeader = tableToLines([
      ['English', 'Spanish', 'Notes', 'Bulgarian'],
      ['house', 'la casa', 'lesson 1', 'къща'],
      ['', 'el perro', '', 'куче'],
    ])
    expect(withHeader).toEqual({ text: 'la casa | къща | house\nel perro | куче', header: ['Spanish', 'Bulgarian', 'English'] })
    expect(tableToLines([['къща', 'la casa'], ['vivir', '', 'живея']])).toEqual({ text: 'къща | la casa\nvivir | живея' })
    expect(parseList(withHeader.text).map((i) => [i.spanish, i.bg, i.en])).toEqual([
      ['casa', 'къща', 'house'],
      ['perro', 'куче', undefined],
    ])
  })

  for (const deflate of [false, true]) {
    it(`reads an Excel file (${deflate ? 'compressed' : 'stored'})`, async () => {
      const rows = await readXlsx(await makeZip(xlsxFiles, deflate))
      expect(rows).toEqual([
        ['Español', '', 'Български'],
        ['la casa', '', 'къща'],
        ['el perro', '', 'куче'],
        ['vivir', '12', 'живея'],
      ])
    })
  }

  it('turns a file into lines with a note', async () => {
    const xlsx = new File([await makeZip(xlsxFiles, true)], 'Lección 3.xlsx')
    expect(await readWordFile(xlsx)).toEqual({
      text: 'la casa | къща\nel perro | куче\nvivir | живея',
      note: 'Read 3 lines from Lección 3.xlsx (columns: Español, Български).',
    })
    const txt = new File(['la casa - къща\n\nvivir: живея\n'], 'words.txt')
    expect(await readWordFile(txt)).toMatchObject({ text: 'la casa - къща\nvivir: живея' })
    await expect(readWordFile(new File(['x'], 'old.xls'))).rejects.toThrow(/CSV/)
    await expect(readWordFile(new File(['not a zip'], 'broken.xlsx'))).rejects.toThrow(/export it as CSV/)
  })
})
