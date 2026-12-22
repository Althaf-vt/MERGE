import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { ChatOpenAI } from '@langchain/openai';
import AdmZip from 'adm-zip';
import { Connection } from 'mongoose';
import { PDFParse } from 'pdf-parse';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { KNOWLEDGE_CHUNK_BSON_FIELDS } from '../../constants/knowledge-chunk-persistence.constant';
import { AtlasKnowledgeVectorStoreAdapter } from '../atlas-knowledge-vector-store.adapter';
import { LangchainDocumentProcessorAdapter } from '../langchain-document-processor.adapter';
import { LangchainEmbeddingAdapter } from '../langchain-embedding.adapter';
import { LangchainGenerationAdapter } from '../langchain-generation.adapter';

describe('Batch 5 LangChain & Atlas Adapters', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.KNOWLEDGE_S3_BUCKET = 'merge-knowledge-private';
    process.env.GEMINI_API_KEY = 'gemini-test-key';
    process.env.OPENROUTER_API_KEY = 'openrouter-test-key';
    process.env.KNOWLEDGE_GENERATION_MODEL = 'meta-llama/llama-3.3-70b-instruct:free';
    process.env.KNOWLEDGE_EMBEDDING_DIMENSION = '768';
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = originalEnv;
  });

  it('splits Markdown documents with nearest heading section metadata and rejects unsupported MIME types', async () => {
    const processor = new LangchainDocumentProcessorAdapter();
    const chunks = await processor.splitDocument({
      documentId: 'matching-guide',
      title: 'Matching Guide',
      mimeType: 'text/markdown',
      buffer: Buffer.from('# Discovery Preferences\n\nYou can filter by location and role.', 'utf-8'),
    });

    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[0]?.section).toBe('Discovery Preferences');

    await expect(
      processor.splitDocument({
        documentId: 'bad-doc',
        title: 'Bad',
        mimeType: 'application/octet-stream',
        buffer: Buffer.from('binary'),
      }),
    ).rejects.toBeInstanceOf(DomainException);
  });

  it('extracts DOCX paragraphs using AdmZip and PDF pages using PDFParse', async () => {
    const processor = new LangchainDocumentProcessorAdapter();
    const zip = new AdmZip();
    zip.addFile(
      'word/document.xml',
      Buffer.from(
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Appeal instructions for members.</w:t></w:r></w:p></w:body></w:document>',
        'utf-8',
      ),
    );

    const docxChunks = await processor.splitDocument({
      documentId: 'appeal-docx',
      title: 'Appeal Guide',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: zip.toBuffer(),
    });
    expect(docxChunks[0]?.text).toBe('Appeal instructions for members.');
    expect(docxChunks[0]?.page).toBeNull();

    jest.spyOn(PDFParse.prototype, 'getText').mockResolvedValueOnce({
      pages: [{ num: 2, text: 'Billing refund policy on page two.' }],
      text: 'Billing refund policy on page two.',
      total: 2,
      getPageText: jest.fn(),
    });
    jest.spyOn(PDFParse.prototype, 'destroy').mockResolvedValueOnce();

    const pdfChunks = await processor.splitDocument({
      documentId: 'billing-pdf',
      title: 'Billing Guide',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n%%EOF', 'ascii'),
    });
    expect(pdfChunks[0]?.text).toBe('Billing refund policy on page two.');
    expect(pdfChunks[0]?.page).toBe(2);
  });

  it('embeds queries via native Gemini client and fails closed on dimension mismatch', async () => {
    const adapter = new LangchainEmbeddingAdapter();
    const validVector = Array.from({ length: 768 }, (_, i) => i * 0.001);
    const spy = jest.spyOn(GoogleGenerativeAIEmbeddings.prototype, 'embedQuery').mockResolvedValueOnce(validVector);

    const vector = await adapter.embedQuery('How does matching work?');
    expect(vector).toHaveLength(768);
    expect(spy).toHaveBeenCalledWith('How does matching work?');

    jest.spyOn(GoogleGenerativeAIEmbeddings.prototype, 'embedQuery').mockResolvedValueOnce([0.1, 0.2]);
    await expect(adapter.embedQuery('mismatch')).rejects.toBeInstanceOf(DomainException);
  });

  it('builds Atlas $vectorSearch prefilters for audience, access_group, build_id, and profile_id', async () => {
    const toArrayMock = jest.fn().mockResolvedValue([]);
    const aggregateMock = jest.fn().mockReturnValue({ toArray: toArrayMock });
    const collectionMock = jest.fn().mockReturnValue({ aggregate: aggregateMock });
    const fakeConnection = { collection: collectionMock } as unknown as Connection;

    const adapter = new AtlasKnowledgeVectorStoreAdapter(fakeConnection);
    const pipeline = adapter.buildVectorSearchPipeline([0.1, 0.2], {
      audience: 'admin',
      allowedAccessGroups: ['report-operators'],
      activeBuildIds: ['build-2'],
      profileId: 'gemini-gemini-embedding-001-d768',
      limit: 5,
    });

    const vectorSearchStage = pipeline[0]?.['$vectorSearch'] as {
      index: string;
      filter: Record<string, unknown>;
    };
    expect(vectorSearchStage.index).toBe('kb_admin_chunks');
    expect(vectorSearchStage.filter).toEqual({
      [KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE]: 'admin',
      [KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP]: { $in: ['report-operators'] },
      [KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID]: { $in: ['build-2'] },
      [KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID]: 'gemini-gemini-embedding-001-d768',
    });

    const emptyResult = await adapter.searchChunks([0.1, 0.2], {
      audience: 'admin',
      allowedAccessGroups: [],
      activeBuildIds: ['build-2'],
      profileId: 'gemini-gemini-embedding-001-d768',
      limit: 5,
    });
    expect(emptyResult).toEqual([]);
    expect(collectionMock).not.toHaveBeenCalled();
  });

  it('fails closed on retired or non-free generation model without calling provider', async () => {
    process.env.KNOWLEDGE_GENERATION_MODEL = 'openai/gpt-4o';
    const invokeSpy = jest.spyOn(ChatOpenAI.prototype, 'invoke');
    const adapter = new LangchainGenerationAdapter();

    await expect(
      adapter.generateAnswer({
        systemPrompt: 'Answer only from excerpts.',
        userPrompt: 'How do I appeal?',
        maxOutputTokens: 300,
      }),
    ).rejects.toBeInstanceOf(DomainException);
    expect(invokeSpy).not.toHaveBeenCalled();
  });
});
