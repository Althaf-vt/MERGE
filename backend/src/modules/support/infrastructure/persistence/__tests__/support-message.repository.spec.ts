import { Model, Types } from 'mongoose';
import { AttachmentScanStatus } from '../../../domain/enums/support.enums';
import { SupportMessageRepository } from '../repositories/support-message.repository';
import { SupportMessageDocument } from '../schemas/support-message.schema';

describe('SupportMessageRepository (attachment scan status)', () => {
  const createRepository = () => {
    const updateOneExec = jest.fn();
    const updateOne = jest.fn(() => ({ exec: updateOneExec }));

    const findExec = jest.fn();
    const findLean = jest.fn(() => ({ exec: findExec }));
    const findLimit = jest.fn(() => ({ lean: findLean }));
    const findSort = jest.fn(() => ({ limit: findLimit }));
    const find = jest.fn(() => ({ sort: findSort }));

    const model = {
      updateOne,
      find,
    } as unknown as Model<SupportMessageDocument>;

    return {
      repository: new SupportMessageRepository(model),
      updateOne,
      updateOneExec,
      find,
      findSort,
      findLimit,
      findLean,
      findExec,
    };
  };

  it('returns false without querying when messageId is not a valid ObjectId', async () => {
    const { repository, updateOne } = createRepository();

    const updated = await repository.updateAttachmentScanStatus(
      'invalid-id',
      'support/tkt-1/file.png',
      AttachmentScanStatus.CLEAN,
    );

    expect(updated).toBe(false);
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('returns false without querying when s3Key is blank', async () => {
    const { repository, updateOne } = createRepository();

    const updated = await repository.updateAttachmentScanStatus(
      new Types.ObjectId().toHexString(),
      '   ',
      AttachmentScanStatus.CLEAN,
    );

    expect(updated).toBe(false);
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('performs an atomic positional update on a PENDING attachment matching messageId and s3Key', async () => {
    const { repository, updateOne, updateOneExec } = createRepository();
    const messageId = new Types.ObjectId().toHexString();
    const s3Key = 'support/tkt-1/photo.png';
    updateOneExec.mockResolvedValueOnce({ modifiedCount: 1 });

    const updated = await repository.updateAttachmentScanStatus(messageId, s3Key, AttachmentScanStatus.CLEAN);

    expect(updated).toBe(true);
    expect(updateOne).toHaveBeenCalledWith(
      {
        _id: new Types.ObjectId(messageId),
        attachments: {
          $elemMatch: {
            s3Key,
            scanStatus: AttachmentScanStatus.PENDING,
          },
        },
      },
      {
        $set: {
          'attachments.$.scanStatus': AttachmentScanStatus.CLEAN,
        },
      },
    );
  });

  it('returns false when no matching PENDING attachment was modified', async () => {
    const { repository, updateOneExec } = createRepository();
    updateOneExec.mockResolvedValueOnce({ modifiedCount: 0 });

    const updated = await repository.updateAttachmentScanStatus(
      new Types.ObjectId().toHexString(),
      'support/tkt-1/photo.png',
      AttachmentScanStatus.QUARANTINED,
    );

    expect(updated).toBe(false);
  });

  it('returns empty array without querying when findPendingAttachmentScans limit is non-positive', async () => {
    const { repository, find } = createRepository();

    const rows = await repository.findPendingAttachmentScans(new Date(), 0);

    expect(rows).toEqual([]);
    expect(find).not.toHaveBeenCalled();
  });

  it('queries oldest pending attachments up to cutoffDate and maps records', async () => {
    const { repository, find, findSort, findLimit, findExec } = createRepository();
    const cutoff = new Date('2026-12-13T10:00:00.000Z');
    const id1 = new Types.ObjectId();
    const createdAt = new Date('2026-12-13T09:50:00.000Z');

    findExec.mockResolvedValueOnce([{ _id: id1, ticketId: 'tkt-123', createdAt }]);

    const rows = await repository.findPendingAttachmentScans(cutoff, 25);

    expect(find).toHaveBeenCalledWith(
      {
        'attachments.scanStatus': AttachmentScanStatus.PENDING,
        createdAt: { $lte: cutoff },
      },
      { _id: 1, ticketId: 1, createdAt: 1 },
    );
    expect(findSort).toHaveBeenCalledWith({ createdAt: 1 });
    expect(findLimit).toHaveBeenCalledWith(25);
    expect(rows).toEqual([
      {
        messageId: id1.toHexString(),
        ticketId: 'tkt-123',
        createdAt,
      },
    ]);
  });
});
