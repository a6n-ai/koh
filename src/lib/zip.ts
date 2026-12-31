// A zip that only stores: PNG is compressed already.
const TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc32 = (data: Uint8Array) => (data.reduce((c, byte) => TABLE[(c ^ byte) & 255] ^ (c >>> 8), ~0) ^ ~0) >>> 0;

// Little-endian records: [bytes, value] pairs.
function record(...fields: [2 | 4, number][]): Uint8Array<ArrayBuffer> {
  const out = new DataView(new ArrayBuffer(fields.reduce((n, [size]) => n + size, 0)));
  let at = 0;
  for (const [size, value] of fields) {
    if (size === 2) out.setUint16(at, value, true);
    else out.setUint32(at, value, true);
    at += size;
  }
  return new Uint8Array(out.buffer);
}

// ASCII names, under 65536 files and 4 GB.
export function zip(files: [string, Uint8Array][]): Blob {
  const body: Uint8Array[] = [];
  const index: Uint8Array[] = [];
  let offset = 0;
  for (const [name, data] of files) {
    const label = new TextEncoder().encode(name);
    // Version, flags, method, time, date (1 January 1980), checksum, sizes, name and extra lengths.
    const shared: [2 | 4, number][] = [[2, 20], [2, 0], [2, 0], [2, 0], [2, 33], [4, crc32(data)], [4, data.length], [4, data.length], [2, label.length], [2, 0]];
    const header = record([4, 0x04034b50], ...shared);
    body.push(header, label, data);
    index.push(record([4, 0x02014b50], [2, 20], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]), label);
    offset += header.length + label.length + data.length;
  }
  const size = index.reduce((n, part) => n + part.length, 0);
  const end = record([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]);
  return new Blob([...body, ...index, end] as BlobPart[], { type: "application/zip" });
}
