import { describe, expect, it } from 'vitest'
import { DocxError, readDocx, type DocBlock, type DocParagraph, type DocRun, type DocTable } from './docx'
import { makeZip } from '../test/makeZip'

const W =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
  'xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" ' +
  'xmlns:v="urn:schemas-microsoft-com:vml"'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

const p = (inner: string, pPr = '') => `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${inner}</w:p>`
const r = (text: string, rPr = '') => `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ''}<w:t xml:space="preserve">${text}</w:t></w:r>`
const num = (id: number, lvl: number) => `<w:numPr><w:ilvl w:val="${lvl}"/><w:numId w:val="${id}"/></w:numPr>`

function docxFiles(body: string, mainPath = 'word/document.xml') {
  return {
    '[Content_Types].xml': '<Types/>',
    '_rels/.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="${mainPath}"/></Relationships>`,
    'word/_rels/document.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/>
      <Relationship Id="rId2" Type="${REL}/numbering" Target="numbering.xml"/>
      <Relationship Id="rId3" Type="${REL}/image" Target="media/image1.png"/>
      <Relationship Id="rId4" Type="${REL}/hyperlink" Target="https://www.rae.es/" TargetMode="External"/>
      <Relationship Id="rId5" Type="${REL}/hyperlink" Target="javascript:alert(1)" TargetMode="External"/>
      <Relationship Id="rId6" Type="${REL}/image" Target="media/image2.emf"/>
    </Relationships>`,
    'word/styles.xml': `<w:styles ${W}>
      <w:docDefaults><w:rPrDefault><w:rPr><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>
      <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:sz w:val="24"/></w:rPr></w:style>
      <w:style w:type="paragraph" w:styleId="1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="2F5496"/><w:sz w:val="32"/></w:rPr></w:style>
      <w:style w:type="paragraph" w:styleId="Trap"><w:name w:val="Trap"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:color w:val="C00000"/></w:rPr></w:style>
      <w:style w:type="character" w:styleId="Strong"><w:name w:val="Strong"/><w:rPr><w:b/></w:rPr></w:style>
      <w:style w:type="table" w:styleId="GridTable4"><w:name w:val="Grid Table 4 Accent 1"/><w:rPr><w:color w:val="1F2A44"/></w:rPr>
        <w:tblStylePr w:type="firstRow"><w:rPr><w:b/><w:color w:val="FFFFFF"/></w:rPr><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="4472C4"/></w:tcPr></w:tblStylePr>
        <w:tblStylePr w:type="firstCol"><w:rPr><w:b/></w:rPr></w:tblStylePr>
        <w:tblStylePr w:type="band1Horz"><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="D9E2F3"/></w:tcPr></w:tblStylePr>
      </w:style>
      <w:style w:type="table" w:styleId="MyGrid"><w:name w:val="My grid"/><w:basedOn w:val="GridTable4"/>
        <w:tblStylePr w:type="band1Horz"><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="E2EFD9"/></w:tcPr></w:tblStylePr>
      </w:style>
    </w:styles>`,
    'word/numbering.xml': `<w:numbering ${W}>
      <w:abstractNum w:abstractNumId="0">
        <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl>
        <w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="o"/><w:rPr><w:rFonts w:ascii="Courier New"/></w:rPr></w:lvl>
      </w:abstractNum>
      <w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:numFmt w:val="lowerLetter"/><w:lvlText w:val="%1)"/></w:lvl></w:abstractNum>
      <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
      <w:num w:numId="2"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="3"/></w:lvlOverride></w:num>
    </w:numbering>`,
    'word/media/image1.png': new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    'word/media/image2.emf': new Uint8Array([1, 0, 0, 0]),
    [mainPath]: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}<w:sectPr/></w:body></w:document>`,
  }
}

const read = async (body: string) => readDocx(await makeZip(docxFiles(body), true))
const paras = (blocks: DocBlock[]) => blocks.filter((b): b is DocParagraph => b.t === 'p')
const textOf = (b: DocParagraph) => b.inlines.map((i) => ('text' in i ? i.text : '')).join('')

describe('Word documents', () => {
  it('reads headings (also from translated style names) and the look of the text', async () => {
    const doc = await read(
      p(r('El verbo SER'), '<w:pStyle w:val="1"/>') +
        p(r('Yo ') + r('soy', '<w:b/><w:color w:val="C00000"/>') + r(' de ') + r('Bulgaria', '<w:i/><w:highlight w:val="yellow"/>') + r('.')) +
        p(r('No digas: soy cansado'), '<w:pStyle w:val="Trap"/>') +
        p(r('Es ') + r('fuerte', '<w:rStyle w:val="Strong"/>')) +
        p(r('Los números', '<w:b/><w:sz w:val="36"/>')),
    )
    const [h, sentence, trap, strong, big] = paras(doc.blocks)
    expect(h).toMatchObject({ heading: 1, inlines: [{ text: 'El verbo SER' }] })
    expect(h.inlines[0]).not.toHaveProperty('color') // headings get the app's own look
    expect(sentence.inlines).toEqual([
      { text: 'Yo ' },
      { text: 'soy', b: true, color: '#c00000' },
      { text: ' de ' },
      { text: 'Bulgaria', i: true, bg: '#ffff00' },
      { text: '.' },
    ])
    expect(trap.inlines).toEqual([{ text: 'No digas: soy cansado', b: true, color: '#c00000' }])
    expect(strong.inlines[1]).toEqual({ text: 'fuerte', b: true })
    // Big text on its own line counts as a heading.
    expect(big).toMatchObject({ heading: 2, inlines: [{ text: 'Los números', b: true }] })
    expect(doc.outline).toEqual([
      { level: 1, text: 'El verbo SER', index: 0 },
      { level: 2, text: 'Los números', index: 4 },
    ])
  })

  it('keeps safe links only', async () => {
    const doc = await read(p(`<w:hyperlink r:id="rId4">${r('RAE')}</w:hyperlink>${r(' y ')}<w:hyperlink r:id="rId5">${r('otro')}</w:hyperlink>`))
    expect(paras(doc.blocks)[0].inlines).toEqual([{ text: 'RAE', href: 'https://www.rae.es/' }, { text: ' y otro' }])
  })

  it('numbers lists like Word does', async () => {
    const doc = await read(
      p(r('Primero'), num(1, 0)) + p(r('Detalle'), num(1, 1)) + p(r('Segundo'), num(1, 0)) + p(r('Tercera'), num(2, 0)) + p(r('Sin lista'), num(0, 0)),
    )
    expect(paras(doc.blocks).map((b) => b.list)).toEqual([
      { level: 0, marker: '1.', ordered: true },
      { level: 1, marker: '◦', ordered: false },
      { level: 0, marker: '2.', ordered: true },
      { level: 0, marker: 'c)', ordered: true },
      undefined,
    ])
    expect(doc.text).toContain('1. Primero')
  })

  it('reads tables with merged cells, header rows and shading', async () => {
    const tc = (inner: string, tcPr = '') => `<w:tc>${tcPr ? `<w:tcPr>${tcPr}</w:tcPr>` : ''}${inner}</w:tc>`
    const doc = await read(
      '<w:tbl>' +
        `<w:tr><w:trPr><w:tblHeader/></w:trPr>${tc(p(r('Persona')))}${tc(p(r('Formas')), '<w:gridSpan w:val="2"/><w:shd w:val="clear" w:fill="D9E2F3"/>')}</w:tr>` +
        `<w:tr>${tc(p(r('yo')), '<w:vMerge w:val="restart"/>')}${tc(p(r('soy')))}${tc(p(r('estoy')))}</w:tr>` +
        `<w:tr>${tc('<w:p/>', '<w:vMerge/>')}${tc(p(r('era')))}${tc(p(r('estaba')))}</w:tr>` +
        '</w:tbl>',
    )
    const table = doc.blocks[0] as DocTable
    const cell = (row: number, i: number) => {
      const c = table.rows[row].cells[i]
      return { text: paras(c.blocks).map(textOf).join(''), colSpan: c.colSpan, rowSpan: c.rowSpan, bg: c.bg }
    }
    expect(table.rows[0].header).toBe(true)
    expect(cell(0, 1)).toEqual({ text: 'Formas', colSpan: 2, rowSpan: undefined, bg: '#d9e2f3' })
    expect(cell(1, 0)).toMatchObject({ text: 'yo', rowSpan: 2 })
    expect(table.rows[2].cells.map((_, i) => cell(2, i).text)).toEqual(['era', 'estaba'])
    expect(doc.text).toContain('Persona | Formas') // table rows read like a word list
  })

  it('draws tables with their Word design: header row, first column, banded rows', async () => {
    const tc = (text: string, tcPr = '') => `<w:tc>${tcPr ? `<w:tcPr>${tcPr}</w:tcPr>` : ''}${p(r(text))}</w:tc>`
    const rows = [['Persona', 'ser'], ['yo', 'soy'], ['tú', 'eres'], ['él', 'es']]
    const tbl = (tblPr: string, shadeYo = false) =>
      `<w:tbl><w:tblPr>${tblPr}</w:tblPr>` +
      rows.map((row, i) => `<w:tr>${row.map((t, j) => tc(t, shadeYo && i === 2 && j === 0 ? '<w:shd w:val="clear" w:fill="FFF2CC"/>' : '')).join('')}</w:tr>`).join('') +
      '</w:tbl>'
    const doc = await read(
      tbl('<w:tblStyle w:val="GridTable4"/><w:tblLook w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/>', true) +
        p(r('—')) +
        tbl('<w:tblStyle w:val="MyGrid"/><w:tblLook w:val="0420"/>'),
    )
    const [a, b] = doc.blocks.filter((x): x is DocTable => x.t === 'table')
    const run = (t: DocTable, row: number, col: number) => paras(t.rows[row].cells[col].blocks)[0].inlines[0] as DocRun
    const bgs = (t: DocTable) => t.rows.map((row) => row.cells.map((c) => c.bg ?? '-').join(' '))

    expect(a.rows[0].header).toBe(true)
    expect(bgs(a)).toEqual(['#4472c4 #4472c4', '#d9e2f3 #d9e2f3', '#fff2cc -', '#d9e2f3 #d9e2f3'])
    expect(run(a, 0, 1)).toMatchObject({ text: 'ser', b: true, color: '#ffffff' })
    expect(run(a, 1, 0)).toMatchObject({ text: 'yo', b: true }) // first column
    expect(run(a, 1, 1).b).toBeFalsy()
    expect(run(a, 1, 1).color).toBe('#1f2a44') // the whole table's text colour

    // Based on another design, "Header row" and "Banded rows" only (written as a number)
    expect(b.rows[0].header).toBe(true)
    expect(bgs(b)).toEqual(['#4472c4 #4472c4', '#e2efd9 #e2efd9', '- -', '#e2efd9 #e2efd9'])
    expect(run(b, 1, 0).b).toBeFalsy()
  })

  it('tells a header row by its looks when the file does not say', async () => {
    const tc = (text: string, rPr = '', tcPr = '') => `<w:tc>${tcPr ? `<w:tcPr>${tcPr}</w:tcPr>` : ''}${p(r(text, rPr))}</w:tc>`
    const table = (...rows: string[][]) => `<w:tbl>${rows.map((cells) => `<w:tr>${cells.join('')}</w:tr>`).join('')}</w:tbl>`
    const shade = '<w:shd w:val="clear" w:fill="FBE3D6"/>'
    const doc = await read(
      table([tc('Español', '<w:b/>'), tc('Български', '<w:b/>')], [tc('la casa'), tc('къща')]) +
        table([tc('Español', '', shade), tc('Български', '', shade)], [tc('el perro'), tc('куче')]) +
        table([tc('yo', '<w:b/>'), tc('soy', '<w:b/>')], [tc('tú', '<w:b/>'), tc('eres', '<w:b/>')]) +
        table([tc('Una sola columna', '<w:b/>')], [tc('casa')]),
    )
    expect(doc.blocks.filter((x): x is DocTable => x.t === 'table').map((t) => !!t.rows[0].header)).toEqual([true, true, false, false])
  })

  it('shows pictures and text boxes once, skips hidden, deleted and field-code text', async () => {
    const drawing =
      '<w:r><w:drawing><wp:inline><wp:extent cx="1905000" cy="952500"/><wp:docPr id="1" name="Picture 1" descr="Mapa de España"/>' +
      '<a:graphic><a:graphicData><a:blip r:embed="rId3"/></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>' +
      '<w:r><w:drawing><wp:inline><wp:extent cx="100" cy="100"/><wp:docPr id="3" name="Old"/><a:graphic><a:graphicData><a:blip r:embed="rId6"/></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'
    const box = (text: string) => `<w:txbxContent>${p(r(text))}</w:txbxContent>`
    const textBox =
      `<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing><wp:anchor><wp:extent cx="100" cy="100"/><wp:docPr id="2" name="Text Box 2"/>` +
      `<a:graphic><a:graphicData><wps:wsp><wps:txbx>${box('¡Ojo! ser ≠ estar')}</wps:txbx></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></mc:Choice>` +
      `<mc:Fallback><w:pict><v:shape><v:textbox>${box('¡Ojo! ser ≠ estar')}</v:textbox></v:shape></w:pict></mc:Fallback></mc:AlternateContent></w:r>`
    const field =
      r('Página ') +
      '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>' +
      '<w:r><w:fldChar w:fldCharType="separate"/></w:r>' +
      r('7') +
      '<w:r><w:fldChar w:fldCharType="end"/></w:r>'
    const doc = await read(
      p(drawing) +
        p(textBox) +
        p(field) +
        '<w:p/><w:p/><w:p/>' +
        p(r('visible ') + r('oculto', '<w:vanish/>') + '<w:del><w:r><w:delText>borrado</w:delText></w:r></w:del><w:ins><w:r><w:t>nuevo</w:t></w:r></w:ins>') +
        '<w:p/>',
    )
    expect(doc.blocks.map((b) => b.t)).toEqual(['p', 'box', 'p', 'p', 'p'])
    expect(paras(doc.blocks)[0].inlines).toEqual([{ img: 'word/media/image1.png', alt: 'Mapa de España', width: 200 }])
    expect(doc.images.size).toBe(1)
    expect(doc.images.get('word/media/image1.png')?.type).toBe('image/png')
    expect(doc.text.match(/¡Ojo!/g)).toHaveLength(1)
    expect(textOf(paras(doc.blocks)[1])).toBe('Página 7')
    expect(textOf(paras(doc.blocks)[2])).toBe('') // several empty lines became one
    expect(textOf(paras(doc.blocks)[3])).toBe('visible nuevo')
  })

  it('finds the document even when it has another name', async () => {
    const files = docxFiles(p(r('Hola')), 'word/document2.xml')
    const doc = await readDocx(await makeZip(files, false))
    expect(doc.text).toBe('Hola')
  })

  it('says so when a file is not a Word document', async () => {
    await expect(readDocx(new TextEncoder().encode('hola').buffer as ArrayBuffer)).rejects.toBeInstanceOf(DocxError)
    await expect(readDocx(await makeZip({ 'a.txt': 'hola' }, false))).rejects.toBeInstanceOf(DocxError)
  })
})
