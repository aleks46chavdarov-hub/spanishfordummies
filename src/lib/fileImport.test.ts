import { describe, expect, it } from 'vitest'
import { parseList } from './parseList'
import { parseCsv, readWordFile, readXlsx, tableToLines } from './fileImport'
import { makeZip } from '../test/makeZip'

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
