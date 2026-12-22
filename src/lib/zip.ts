const END = 0x06054b50;
const ENTRY = 0x02014b50;
const END_SIZE = 22;
const MAX_COMMENT = 65535;
const DEFLATE = 8;
/** Sizes past 4 GB are stored elsewhere in the file, which this does not read. */
const TOO_BIG = 0xffffffff;

async function view(file: Blob, from: number, to: number): Promise<DataView> {
  return new DataView(await file.slice(from, to).arrayBuffer());
}

/** Opens one file inside a zip without loading the whole zip. Returns null when nothing has a wanted name. */
export async function openInZip(file: Blob, wanted: (name: string) => boolean): Promise<ReadableStream<Uint8Array<ArrayBuffer>> | null> {
  const tail = await view(file, Math.max(0, file.size - END_SIZE - MAX_COMMENT), file.size);
  let end = tail.byteLength - END_SIZE;
  while (end >= 0 && tail.getUint32(end, true) !== END) end--;
  if (end < 0) throw new Error("That file is not a zip.");
  const size = tail.getUint32(end + 12, true);
  const start = tail.getUint32(end + 16, true);
  if (start === TOO_BIG) throw new Error("That export is too large to read here.");

  const list = await view(file, start, start + size);
  const text = new TextDecoder();
  for (let at = 0; at + 46 <= list.byteLength && list.getUint32(at, true) === ENTRY; ) {
    const nameLength = list.getUint16(at + 28, true);
    const name = text.decode(new Uint8Array(list.buffer, at + 46, nameLength));
    if (wanted(name)) {
      const packed = list.getUint32(at + 20, true);
      const offset = list.getUint32(at + 42, true);
      if (packed === TOO_BIG || offset === TOO_BIG) throw new Error("That export is too large to read here.");
      const header = await view(file, offset, offset + 30);
      const data = offset + 30 + header.getUint16(26, true) + header.getUint16(28, true);
      const body = file.slice(data, data + packed).stream() as ReadableStream<Uint8Array<ArrayBuffer>>;
      return list.getUint16(at + 10, true) === DEFLATE ? body.pipeThrough(new DecompressionStream("deflate-raw")) : body;
    }
    at += 46 + nameLength + list.getUint16(at + 30, true) + list.getUint16(at + 32, true);
  }
  return null;
}
