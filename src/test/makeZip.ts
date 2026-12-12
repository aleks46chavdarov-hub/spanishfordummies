/** A minimal zip writer (stored or deflated), enough to make test .xlsx, .docx and .pptx files. */
export async function makeZip(files: Record<string, string | Uint8Array>, deflate: boolean): Promise<ArrayBuffer> {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  for (const [name, content] of Object.entries(files)) {
    const raw = typeof content === 'string' ? enc.encode(content) : content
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
