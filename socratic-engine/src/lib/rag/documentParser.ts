export interface ParsedDocument {
  text: string;
  metadata: {
    filename: string;
    source: string;
  };
}

export async function parsePdfBuffer(buffer: Buffer, filename: string): Promise<ParsedDocument> {
  try {
    // Dynamic require to bypass Turbopack static ESM export issues
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse/lib/pdf-parse.js');
    const data = await pdfParse(buffer);
    return {
      text: data.text,
      metadata: {
        filename,
        source: 'pdf',
      },
    };
  } catch (error) {
    console.error('Error parsing PDF:', error);
    throw new Error('Failed to parse PDF document.');
  }
}

export async function parseTextBuffer(buffer: Buffer, filename: string): Promise<ParsedDocument> {
  return {
    text: buffer.toString('utf-8'),
    metadata: {
      filename,
      source: 'text',
    },
  };
}

export async function parseDocument(file: File): Promise<ParsedDocument> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const type = file.type;
  
  if (type === 'application/pdf' || file.name.endsWith('.pdf')) {
    return parsePdfBuffer(buffer, file.name);
  } else if (type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
    return parseTextBuffer(buffer, file.name);
  } else {
    throw new Error(`Unsupported file type: ${type}`);
  }
}
