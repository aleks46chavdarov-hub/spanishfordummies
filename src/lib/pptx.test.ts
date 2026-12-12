import { describe, expect, it } from 'vitest'
import { readPptx, slidesText } from './pptx'
import { makeZip } from '../test/makeZip'

const NS =
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
const shape = (type: string | null, paras: string[]) =>
  `<p:sp><p:nvSpPr><p:nvPr>${type ? `<p:ph type="${type}"/>` : ''}</p:nvPr></p:nvSpPr><p:txBody>${paras.join('')}</p:txBody></p:sp>`
const para = (text: string, lvl = 0) => `<a:p>${lvl ? `<a:pPr lvl="${lvl}"/>` : ''}<a:r><a:t>${text}</a:t></a:r></a:p>`
const slide = (inner: string, hidden = false) => `<p:sld ${NS}${hidden ? ' show="0"' : ''}><p:cSld><p:spTree>${inner}</p:spTree></p:cSld></p:sld>`

describe('PowerPoint slides', () => {
  it('reads titles and points in the order the slides are shown, skipping hidden ones', async () => {
    const buf = await makeZip(
      {
        'ppt/presentation.xml': `<p:presentation ${NS}><p:sldIdLst><p:sldId id="256" r:id="rId3"/><p:sldId id="257" r:id="rId2"/><p:sldId id="258" r:id="rId4"/></p:sldIdLst></p:presentation>`,
        'ppt/_rels/presentation.xml.rels':
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId2" Type="slide" Target="slides/slide1.xml"/><Relationship Id="rId3" Type="slide" Target="slides/slide2.xml"/>' +
          '<Relationship Id="rId4" Type="slide" Target="slides/slide3.xml"/></Relationships>',
        'ppt/slides/slide1.xml': slide(
          shape('title', [para('Ser y estar')]) +
            shape(null, [para('ser: origen'), para('Soy de Sofía', 1)]) +
            '<p:graphicFrame><a:graphic><a:graphicData><a:tbl><a:tr><a:tc><a:txBody>' +
            para('yo') +
            '</a:txBody></a:tc><a:tc><a:txBody>' +
            para('soy') +
            '</a:txBody></a:tc></a:tr></a:tbl></a:graphicData></a:graphic></p:graphicFrame>',
        ),
        'ppt/slides/slide2.xml': slide(shape('ctrTitle', [para('Lección 4')]) + shape('subTitle', [para('Módulo 2')])),
        'ppt/slides/slide3.xml': slide(shape('title', [para('Oculta')]), true),
      },
      true,
    )
    const slides = await readPptx(buf)
    expect(slides).toEqual([
      { n: 1, title: 'Lección 4', lines: [{ text: 'Módulo 2', level: 0 }] },
      {
        n: 2,
        title: 'Ser y estar',
        lines: [
          { text: 'ser: origen', level: 0 },
          { text: 'Soy de Sofía', level: 1 },
          { text: 'yo | soy', level: 0 },
        ],
      },
    ])
    expect(slidesText(slides)).toBe('Lección 4\nMódulo 2\n\nSer y estar\nser: origen\nSoy de Sofía\nyo | soy')
  })

  it('throws for a file without slides', async () => {
    await expect(readPptx(await makeZip({ 'a.xml': '<a/>' }, false))).rejects.toThrow()
  })
})
