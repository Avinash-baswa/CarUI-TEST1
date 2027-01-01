/**
 * Minimal, dependency-free ZIP archive builder (store method, CRC-32 verified)
 * for downloading the complete Android Studio starter project directly in the browser.
 */

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value, true);
}

function writeUint32(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value >>> 0, true);
}

export interface ZipEntry {
  path: string;
  content: string;
}

export function buildZipBlob(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const localParts: BlobPart[] = [];
  const centralParts: BlobPart[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path);
    const dataBytes = encoder.encode(entry.content);
    const checksum = crc32(dataBytes);

    const localBuffer = new ArrayBuffer(30 + nameBytes.length);
    const localHeader = new Uint8Array(localBuffer);
    const localView = new DataView(localBuffer);
    writeUint32(localView, 0, 0x04034b50); // Local file header signature
    writeUint16(localView, 4, 20); // Version needed
    writeUint16(localView, 6, 0x0800); // UTF-8 filename flag
    writeUint16(localView, 8, 0); // Store (no compression)
    writeUint16(localView, 10, 0); // Mod time
    writeUint16(localView, 12, 0); // Mod date
    writeUint32(localView, 14, checksum);
    writeUint32(localView, 18, dataBytes.length);
    writeUint32(localView, 22, dataBytes.length);
    writeUint16(localView, 26, nameBytes.length);
    writeUint16(localView, 28, 0);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, new Uint8Array(dataBytes));

    const centralBuffer = new ArrayBuffer(46 + nameBytes.length);
    const centralHeader = new Uint8Array(centralBuffer);
    const centralView = new DataView(centralBuffer);
    writeUint32(centralView, 0, 0x02014b50); // Central directory signature
    writeUint16(centralView, 4, 20); // Version made by
    writeUint16(centralView, 6, 20); // Version needed
    writeUint16(centralView, 8, 0x0800); // UTF-8 flag
    writeUint16(centralView, 10, 0); // Store
    writeUint16(centralView, 12, 0);
    writeUint16(centralView, 14, 0);
    writeUint32(centralView, 16, checksum);
    writeUint32(centralView, 20, dataBytes.length);
    writeUint32(centralView, 24, dataBytes.length);
    writeUint16(centralView, 28, nameBytes.length);
    writeUint16(centralView, 30, 0);
    writeUint16(centralView, 32, 0);
    writeUint16(centralView, 34, 0);
    writeUint16(centralView, 36, 0);
    writeUint32(centralView, 38, 0);
    writeUint32(centralView, 42, offset);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += (part as Uint8Array).byteLength;
  }

  const endBuffer = new ArrayBuffer(22);
  const endRecord = new Uint8Array(endBuffer);
  const endView = new DataView(endBuffer);
  writeUint32(endView, 0, 0x06054b50);
  writeUint16(endView, 4, 0);
  writeUint16(endView, 6, 0);
  writeUint16(endView, 8, entries.length);
  writeUint16(endView, 10, entries.length);
  writeUint32(endView, 12, centralSize);
  writeUint32(endView, 16, offset);
  writeUint16(endView, 20, 0);

  return new Blob([...localParts, ...centralParts, endRecord], {
    type: 'application/zip',
  });
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
