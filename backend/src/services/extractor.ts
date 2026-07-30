import fs from 'fs';

/**
 * Extract plain text from a file based on its MIME type.
 * Supports: text/plain (.txt), application/pdf (.pdf),
 *           application/vnd.openxmlformats-officedocument.wordprocessingml.document (.docx)
 */
export async function extractText(filePath: string, mimeType: string): Promise<string> {
  try {
    switch (mimeType) {
      case 'text/plain':
        return extractFromTxt(filePath);

      case 'application/pdf':
        return await extractFromPdf(filePath);

      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        return await extractFromDocx(filePath);

      default:
        console.warn(`Unsupported MIME type for extraction: ${mimeType}`);
        return '';
    }
  } catch (err) {
    console.error(`Text extraction failed for ${filePath} (${mimeType}):`, err);
    return '';
  }
}

async function extractFromTxt(filePath: string): Promise<string> {
  return fs.readFileSync(filePath, 'utf-8');
}

async function extractFromPdf(filePath: string): Promise<string> {
  // pdf-parse v2 uses a class-based API: new PDFParse({ data }).getText()
  const { PDFParse } = await import('pdf-parse');

  const dataBuffer = fs.readFileSync(filePath);
  const pdf = new PDFParse({ data: dataBuffer });
  const result = await pdf.getText();

  return result.text || '';
}

async function extractFromDocx(filePath: string): Promise<string> {
  const mammoth = await import('mammoth');

  const result = await mammoth.extractRawText({ path: filePath });

  return result.value || '';
}
