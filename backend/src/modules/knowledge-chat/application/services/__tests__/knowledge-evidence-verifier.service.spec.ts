import { KnowledgeDocument } from '../../../domain/entities/knowledge-document.entity';
import { RetrievedKnowledgePassage } from '../../../domain/interfaces/knowledge-chat.types';
import { KnowledgeDocumentProps } from '../../../domain/interfaces/knowledge-document.types';
import { KnowledgeEvidenceVerifierService } from '../knowledge-evidence-verifier.service';

function makeDoc(overrides: Partial<KnowledgeDocumentProps> = {}): KnowledgeDocument {
  return KnowledgeDocument.reconstitute({
    documentId: 'doc-1',
    title: 'Billing Guide',
    audience: 'member',
    requiredAccessGroup: 'member-public',
    effectiveFrom: null,
    effectiveUntil: null,
    privateSourceKey: 'knowledge/source/doc-1.pdf',
    contentRevision: 2,
    activeBuildId: 'build-2',
    activeProfileId: 'gemini-gemini-embedding-001-d768',
    pendingOperation: null,
    status: 'ready',
    updatedAt: '2026-12-20T00:00:00.000Z',
    updatedByAdminId: 'admin-1',
    ...overrides,
  });
}

function makePassage(overrides: Partial<RetrievedKnowledgePassage> = {}): RetrievedKnowledgePassage {
  return {
    chunkId: 'chunk-1',
    documentId: 'doc-1',
    revision: 2,
    buildId: 'build-2',
    profileId: 'gemini-gemini-embedding-001-d768',
    audience: 'member',
    accessGroup: 'member-public',
    text: 'Unused monthly credits expire at the end of the billing cycle.',
    score: 0.85,
    title: 'Billing Guide',
    section: 'Credits',
    page: null,
    effectiveFrom: null,
    effectiveUntil: null,
    ...overrides,
  };
}

describe('KnowledgeEvidenceVerifierService', () => {
  const service = new KnowledgeEvidenceVerifierService();
  const now = new Date('2026-12-22T12:00:00.000Z');
  const expectedProfile = 'gemini-gemini-embedding-001-d768';

  it('filters out stale builds, incompatible same-dimension profiles, unauthorized groups, expired docs, and duplicates', () => {
    const docs = [
      makeDoc({ documentId: 'doc-1', activeBuildId: 'build-2' }),
      makeDoc({ documentId: 'doc-wrong-profile', activeBuildId: 'build-wp', activeProfileId: 'other:768' }),
      makeDoc({ documentId: 'doc-expired', activeBuildId: 'build-1', effectiveUntil: '2026-12-01T00:00:00.000Z' }),
      makeDoc({
        documentId: 'doc-admin',
        audience: 'admin',
        requiredAccessGroup: 'reports-view',
        activeBuildId: 'build-a',
      }),
      makeDoc({ documentId: 'doc-removing', status: 'removing', activeBuildId: 'build-r' }),
    ];

    const passages: RetrievedKnowledgePassage[] = [
      makePassage({ chunkId: 'c-valid', documentId: 'doc-1', buildId: 'build-2' }),
      makePassage({ chunkId: 'c-valid', documentId: 'doc-1', buildId: 'build-2' }),
      makePassage({ chunkId: 'c-stale', documentId: 'doc-1', buildId: 'build-1' }),
      makePassage({
        chunkId: 'c-wrong-profile',
        documentId: 'doc-wrong-profile',
        buildId: 'build-wp',
        profileId: 'other:768',
      }),
      makePassage({ chunkId: 'c-expired', documentId: 'doc-expired', buildId: 'build-1' }),
      makePassage({
        chunkId: 'c-admin',
        documentId: 'doc-admin',
        buildId: 'build-a',
        audience: 'admin',
        accessGroup: 'reports-view',
      }),
      makePassage({ chunkId: 'c-removing', documentId: 'doc-removing', buildId: 'build-r' }),
      makePassage({ chunkId: 'c-low', documentId: 'doc-1', buildId: 'build-2', score: 0.001 }),
    ];

    const eligible = service.filterEligiblePassages(
      passages,
      docs,
      ['member'],
      ['member-public'],
      expectedProfile,
      now,
    );

    expect(eligible).toHaveLength(1);
    expect(eligible[0]?.chunkId).toBe('c-valid');
  });

  it('verifies grounded claims, strips internal citation markers, and rejects unknown sources, HTML, or secrets', () => {
    const excerpts = service.toNumberedExcerpts([
      makePassage({ chunkId: 'c-1', documentId: 'doc-1' }),
      makePassage({ chunkId: 'c-2', documentId: 'doc-2' }),
    ]);

    const rawJson = JSON.stringify({
      claims: [
        { claim: 'Credits expire monthly [S1].', sourceIds: ['S1'] },
        { claim: 'Unsupported claim from nowhere.', sourceIds: ['S99'] },
        { claim: '<script>alert(1)</script>', sourceIds: ['S1'] },
        { claim: 'Use sk-abcdefghijklmnopqrstuvwxyz123456', sourceIds: ['S2'] },
      ],
    });

    const verified = service.verifyAndFormatDraft(`\`\`\`json\n${rawJson}\n\`\`\``, excerpts);

    expect(verified).not.toBeNull();
    expect(verified?.answer).toBe('Credits expire monthly .');
    expect(verified?.usedDocumentIds).toEqual(['doc-1']);
  });

  it('returns null when no claims pass grounding verification', () => {
    const excerpts = service.toNumberedExcerpts([makePassage()]);
    const result = service.verifyAndFormatDraft(
      JSON.stringify({ claims: [{ claim: 'Hallucinated.', sourceIds: ['S5'] }] }),
      excerpts,
    );
    expect(result).toBeNull();
  });

  it('extracts JSON wrapped in <think> tags or prose and normalizes sourceIds', () => {
    const excerpts = service.toNumberedExcerpts([makePassage({ chunkId: 'c-1', documentId: 'doc-1' })]);
    const wrapped = `<think>Reasoning here</think>Sure! {"claims":[{"claim":"Credits expire monthly.","sourceIds":["1","[S1]"]}]} Hope that helps!`;

    const verified = service.verifyAndFormatDraft(wrapped, excerpts);
    expect(verified).not.toBeNull();
    expect(verified?.answer).toBe('Credits expire monthly.');
    expect(verified?.usedDocumentIds).toEqual(['doc-1']);
  });

  it('supports conversational and unanswered modes while sanitizing HTML and secrets', () => {
    const conversational = service.verifyAndFormatDraft(
      JSON.stringify({ mode: 'conversational', reply: 'Hi there! Happy to help with MERGE.' }),
      [],
    );
    expect(conversational).toEqual({
      answer: 'Hi there! Happy to help with MERGE.',
      usedDocumentIds: [],
    });

    const unanswered = service.verifyAndFormatDraft(
      JSON.stringify({ mode: 'unanswered', reply: 'I could not find that policy yet, please contact Support.' }),
      [],
    );
    expect(unanswered).toEqual({
      answer: 'I could not find that policy yet, please contact Support.',
      usedDocumentIds: [],
    });

    const unsafeReply = service.verifyAndFormatDraft(
      JSON.stringify({ mode: 'conversational', reply: '<script>alert(1)</script>' }),
      [],
    );
    expect(unsafeReply).toBeNull();
  });
});
