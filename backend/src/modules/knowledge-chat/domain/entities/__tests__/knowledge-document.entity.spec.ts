import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { KNOWLEDGE_MEMBER_ACCESS_GROUP } from '../../constants/knowledge-access-groups.constant';
import { KnowledgeDocument } from '../knowledge-document.entity';

describe('KnowledgeDocument', () => {
  const nowIso = '2026-12-20T10:00:00.000Z';

  function createUploadedDoc(): KnowledgeDocument {
    return KnowledgeDocument.uploadNew({
      documentId: 'matching-guide',
      title: 'Matching Guide',
      audience: 'member',
      requiredAccessGroup: KNOWLEDGE_MEMBER_ACCESS_GROUP,
      effectiveFrom: null,
      effectiveUntil: null,
      privateSourceKey: 'member/matching-guide/1/guide.pdf',
      operationId: 'op-1',
      targetBuildId: 'build-1',
      adminId: 'admin-1',
      nowIso,
    });
  }

  it('transitions from upload -> ready -> replace -> ready while incrementing revision', () => {
    const uploaded = createUploadedDoc();
    expect(uploaded.isActiveForRetrieval).toBe(false);
    expect(uploaded.toSnapshot().status).toBe('processing');

    const ready = uploaded.completeBuild({
      operationId: 'op-1',
      buildId: 'build-1',
      profileId: 'gemini-emb-768',
      nowIso,
    });
    expect(ready.isActiveForRetrieval).toBe(true);
    expect(ready.toSnapshot().activeBuildId).toBe('build-1');

    const replacing = ready.requestReplacement({
      privateSourceKey: 'member/matching-guide/2/guide.pdf',
      operationId: 'op-2',
      targetBuildId: 'build-2',
      adminId: 'admin-2',
      nowIso,
    });
    expect(replacing.toSnapshot().contentRevision).toBe(2);
    expect(replacing.toSnapshot().activeBuildId).toBe('build-1');

    const replacedReady = replacing.completeBuild({
      operationId: 'op-2',
      buildId: 'build-2',
      profileId: 'gemini-emb-768',
      nowIso,
    });
    expect(replacedReady.toSnapshot().activeBuildId).toBe('build-2');
    expect(replacedReady.toSnapshot().status).toBe('ready');
  });

  it('rejects conflicting replacements when an operation is already pending', () => {
    const uploaded = createUploadedDoc();
    expect(() =>
      uploaded.requestReplacement({
        privateSourceKey: 'member/matching-guide/2/guide.pdf',
        operationId: 'op-2',
        targetBuildId: 'build-2',
        adminId: 'admin-2',
        nowIso,
      }),
    ).toThrow(DomainException);
  });

  it('withdraws active build immediately on delete and prevents late workers from reactivating it', () => {
    const ready = createUploadedDoc().completeBuild({
      operationId: 'op-1',
      buildId: 'build-1',
      profileId: 'gemini-emb-768',
      nowIso,
    });

    const replacing = ready.requestReplacement({
      privateSourceKey: 'member/matching-guide/2/guide.pdf',
      operationId: 'op-2',
      targetBuildId: 'build-2',
      adminId: 'admin-2',
      nowIso,
    });

    const removing = replacing.withdrawForDeletion({
      operationId: 'op-del',
      targetBuildId: 'build-2',
      adminId: 'admin-2',
      nowIso,
    });
    expect(removing.isActiveForRetrieval).toBe(false);
    expect(removing.toSnapshot().activeBuildId).toBeNull();
    expect(removing.toSnapshot().status).toBe('removing');

    const afterLateWorker = removing.completeBuild({
      operationId: 'op-2',
      buildId: 'build-2',
      profileId: 'gemini-emb-768',
      nowIso,
    });
    expect(afterLateWorker.isActiveForRetrieval).toBe(false);
    expect(afterLateWorker.toSnapshot().status).toBe('removing');

    const withdrawn = afterLateWorker.completeDeletionCleanup('op-del', nowIso);
    expect(withdrawn.toSnapshot().status).toBe('withdrawn');
    expect(withdrawn.toSnapshot().pendingOperation).toBeNull();
  });

  it('preserves previous active build if a replacement fails', () => {
    const ready = createUploadedDoc().completeBuild({
      operationId: 'op-1',
      buildId: 'build-1',
      profileId: 'gemini-emb-768',
      nowIso,
    });

    const replacing = ready.requestReplacement({
      privateSourceKey: 'member/matching-guide/2/guide.pdf',
      operationId: 'op-2',
      targetBuildId: 'build-2',
      adminId: 'admin-2',
      nowIso,
    });

    const failed = replacing.markOperationFailed('op-2', nowIso);
    expect(failed.toSnapshot().status).toBe('failed');
    expect(failed.toSnapshot().activeBuildId).toBe('build-1');
    expect(failed.isActiveForRetrieval).toBe(true);
  });
});
