import { DOMParser } from '@xmldom/xmldom';
import AdmZip from 'adm-zip';
import { PDFParse } from 'pdf-parse';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  KNOWLEDGE_LANGCHAIN_CONSTANTS,
  KNOWLEDGE_LANGCHAIN_ERRORS,
} from '../constants/knowledge-langchain-adapters.constant';
import { ExtractedTextSegment } from './interfaces/extracted-text-segment.interface';

export function detectNearestHeading(text: string): string | null {
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith(KNOWLEDGE_LANGCHAIN_CONSTANTS.MARKDOWN_HEADING_PREFIX)) {
      const heading = trimmed.replace(/^#+\s*/, '').trim();
      if (heading) return heading;
    }
  }
  return null;
}

export async function extractPdfSegments(buffer: Buffer): Promise<readonly ExtractedTextSegment[]> {
  const header = buffer
    .subarray(0, KNOWLEDGE_LANGCHAIN_CONSTANTS.PDF_HEADER_MARKER.length)
    .toString(KNOWLEDGE_LANGCHAIN_CONSTANTS.ASCII_ENCODING);
  if (!header.startsWith(KNOWLEDGE_LANGCHAIN_CONSTANTS.PDF_HEADER_MARKER)) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
  }

  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.pages
      .map((page) => ({ text: page.text.trim(), page: page.num }))
      .filter((segment) => segment.text.length > 0);
  } catch {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
  } finally {
    await parser.destroy();
  }
}

export function extractDocxText(buffer: Buffer): string {
  try {
    const zip = new AdmZip(buffer);
    const entry = zip.getEntry(KNOWLEDGE_LANGCHAIN_CONSTANTS.DOCX_XML_ENTRY);
    if (!entry) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
    }

    const xml = entry.getData().toString(KNOWLEDGE_LANGCHAIN_CONSTANTS.TEXT_ENCODING);
    const doc = new DOMParser().parseFromString(xml, KNOWLEDGE_LANGCHAIN_CONSTANTS.XML_MIME_TYPE);
    const paragraphs = doc.getElementsByTagName(KNOWLEDGE_LANGCHAIN_CONSTANTS.DOCX_PARAGRAPH_TAG);
    const lines: string[] = [];

    for (let i = 0; i < paragraphs.length; i += 1) {
      const textNodes = paragraphs.item(i)?.getElementsByTagName(KNOWLEDGE_LANGCHAIN_CONSTANTS.DOCX_TEXT_TAG);
      if (!textNodes) continue;
      let paragraphText = '';
      for (let j = 0; j < textNodes.length; j += 1) {
        paragraphText += textNodes.item(j)?.textContent ?? '';
      }
      const trimmed = paragraphText.trim();
      if (trimmed) lines.push(trimmed);
    }

    return lines.join(KNOWLEDGE_LANGCHAIN_CONSTANTS.PARAGRAPH_SEPARATOR).trim();
  } catch (error: unknown) {
    if (error instanceof DomainException) throw error;
    throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
  }
}
