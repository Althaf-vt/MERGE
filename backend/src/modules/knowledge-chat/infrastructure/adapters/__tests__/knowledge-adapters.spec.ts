import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { ChatOpenAI } from '@langchain/openai';
import { QdrantClient } from '@qdrant/js-client-rest';
import AdmZip from 'adm-zip';
import { PDFParse } from 'pdf-parse';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { RetrievedKnowledgePassage } from '../../../domain/interfaces/knowledge-chat.types';
import { KNOWLEDGE_CHUNK_BSON_FIELDS } from '../../constants/knowledge-chunk-persistence.constant';
import { KnowledgeDocumentProcessorAdapter } from '../knowledge-document-processor.adapter';
import { KnowledgeEmbeddingAdapter } from '../knowledge-embedding.adapter';
import { KnowledgeGenerationAdapter } from '../knowledge-generation.adapter';
import { KnowledgeRerankerAdapter } from '../knowledge-reranker.adapter';
import { QdrantKnowledgeVectorStoreAdapter } from '../qdrant-knowledge-vector-store.adapter';

describe('Knowledge Chat Infrastructure Adapters', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.KNOWLEDGE_S3_BUCKET = 'merge-knowledge-private';
    process.env.QDRANT_URL = 'https://qdrant.example.com:6333';
    process.env.GEMINI_API_KEY = 'gemini-test-key';
    process.env.OPENROUTER_API_KEY = 'openrouter-test-key';
    process.env.KNOWLEDGE_GENERATION_MODEL = 'meta-llama/llama-3.3-70b-instruct:free';
    process.env.KNOWLEDGE_EMBEDDING_DIMENSION = '768';
    delete process.env.KNOWLEDGE_RERANKER_ENABLED;
    delete process.env.VOYAGE_API_KEY;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = originalEnv;
  });

  it('splits Markdown documents with nearest heading section metadata and rejects unsupported MIME types', async () => {
    const processor = new KnowledgeDocumentProcessorAdapter();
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
    const processor = new KnowledgeDocumentProcessorAdapter();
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
    const adapter = new KnowledgeEmbeddingAdapter();
    const validVector = Array.from({ length: 768 }, (_, i) => i * 0.001);
    const spy = jest.spyOn(GoogleGenerativeAIEmbeddings.prototype, 'embedQuery').mockResolvedValueOnce(validVector);

    const vector = await adapter.embedQuery('How does matching work?');
    expect(vector).toHaveLength(768);
    const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
    expect(norm).toBeCloseTo(1, 5);
    expect(spy).toHaveBeenCalledWith('How does matching work?');
    const clientInstance = spy.mock.instances[0] as unknown as { outputDimensionality?: number };
    expect(clientInstance.outputDimensionality).toBe(768);

    jest.spyOn(GoogleGenerativeAIEmbeddings.prototype, 'embedQuery').mockResolvedValueOnce([0.1, 0.2]);
    await expect(adapter.embedQuery('mismatch')).rejects.toBeInstanceOf(DomainException);
  });

  it('builds Qdrant hybrid dense+sparse RRF query with identical payload prefilters and short-circuits empty groups', async () => {
    const querySpy = jest.spyOn(QdrantClient.prototype, 'query');
    const adapter = new QdrantKnowledgeVectorStoreAdapter();

    const request = adapter.buildHybridQueryRequest([0.1, 0.2], {
      audience: 'admin',
      allowedAccessGroups: ['report-operators'],
      activeBuildIds: ['build-2'],
      profileId: 'gemini-gemini-embedding-001-d768',
      limit: 5,
      queryText: 'How do I escalate a Lumen report?',
    });

    expect(request.query).toEqual({ fusion: 'rrf' });
    expect(request.prefetch).toHaveLength(2);
    expect(request.prefetch[0]?.using).toBe('dense');
    expect(request.prefetch[1]?.using).toBe('bm25');
    expect(request.prefetch[0]?.filter).toEqual({
      must: [
        { key: KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE, match: { value: 'admin' } },
        { key: KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP, match: { any: ['report-operators'] } },
        { key: KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID, match: { any: ['build-2'] } },
        { key: KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID, match: { value: 'gemini-gemini-embedding-001-d768' } },
      ],
    });
    expect(request.prefetch[1]?.filter).toEqual(request.prefetch[0]?.filter);

    const emptyResult = await adapter.searchChunks([0.1, 0.2], {
      audience: 'admin',
      allowedAccessGroups: [],
      activeBuildIds: ['build-2'],
      profileId: 'gemini-gemini-embedding-001-d768',
      limit: 5,
      queryText: 'Lumen',
    });
    expect(emptyResult).toEqual([]);
    expect(querySpy).not.toHaveBeenCalled();
  });

  it('reranks passages when enabled and falls back gracefully when disabled', async () => {
    const passages: RetrievedKnowledgePassage[] = [
      {
        chunkId: 'c1',
        documentId: 'd1',
        revision: 1,
        buildId: 'b1',
        profileId: 'p1',
        audience: 'member',
        accessGroup: 'member-general',
        text: 'General info',
        score: 0.7,
        title: 'Guide',
        section: null,
        page: null,
        effectiveFrom: null,
        effectiveUntil: null,
      },
      {
        chunkId: 'c2',
        documentId: 'd1',
        revision: 1,
        buildId: 'b1',
        profileId: 'p1',
        audience: 'member',
        accessGroup: 'member-general',
        text: 'Exact Lumen daily schedule',
        score: 0.6,
        title: 'Guide',
        section: null,
        page: null,
        effectiveFrom: null,
        effectiveUntil: null,
      },
    ];

    const reranker = new KnowledgeRerankerAdapter();
    const fallback = await reranker.rerank('Lumen schedule', passages, 1);
    expect(fallback).toHaveLength(1);
    expect(fallback[0]?.chunkId).toBe('c1');

    process.env.KNOWLEDGE_RERANKER_ENABLED = 'true';
    process.env.VOYAGE_API_KEY = 'voyage-test-key';
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ data: [{ index: 1, relevance_score: 0.98 }] }),
    } as Response);

    const reranked = await reranker.rerank('Lumen schedule', passages, 1);
    expect(reranked[0]?.chunkId).toBe('c2');
    expect(reranked[0]?.score).toBe(0.98);
  });

  it('fails closed on retired or non-free generation model without calling provider', async () => {
    process.env.KNOWLEDGE_GENERATION_MODEL = 'openai/gpt-4o';
    const invokeSpy = jest.spyOn(ChatOpenAI.prototype, 'invoke');
    const adapter = new KnowledgeGenerationAdapter();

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
