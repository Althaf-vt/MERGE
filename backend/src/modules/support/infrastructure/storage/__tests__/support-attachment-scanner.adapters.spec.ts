import * as net from 'net';
import { IPrivateS3StorageService } from '../../../../../shared/domain/interfaces/private-s3-storage.interface';
import { AttachmentScanStatus } from '../../../domain/enums/support.enums';
import { ClamAvSupportAttachmentScannerAdapter } from '../clamav-support-attachment-scanner.adapter';
import { ConfigurableSupportAttachmentScannerAdapter } from '../configurable-support-attachment-scanner.adapter';
import { MagicBytesSupportAttachmentScannerAdapter } from '../magic-bytes-support-attachment-scanner.adapter';

describe('Support attachment scanner adapters', () => {
  const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  const EXECUTABLE_HEADER = Buffer.from('MZ\x90\x00', 'ascii');

  function makeS3Mock(buffer: Buffer): IPrivateS3StorageService {
    return {
      uploadPrivateFile: jest.fn(),
      getPrivateFileBuffer: jest.fn().mockResolvedValue(buffer),
      getPresignedUrl: jest.fn(),
      deletePrivateFile: jest.fn(),
    };
  }

  describe('MagicBytesSupportAttachmentScannerAdapter', () => {
    it('returns CLEAN when S3 object magic bytes match declared allowed mimeType', async () => {
      const adapter = new MagicBytesSupportAttachmentScannerAdapter(makeS3Mock(PNG_HEADER));

      const verdict = await adapter.scan({
        s3Key: 'support-attachments/tkt-1/img.png',
        mimeType: 'image/png',
        ticketId: 'tkt-1',
      });

      expect(verdict).toBe(AttachmentScanStatus.CLEAN);
    });

    it('returns QUARANTINED when S3 object magic bytes do not match declared mimeType', async () => {
      const adapter = new MagicBytesSupportAttachmentScannerAdapter(makeS3Mock(EXECUTABLE_HEADER));

      const verdict = await adapter.scan({
        s3Key: 'support-attachments/tkt-1/fake.png',
        mimeType: 'image/png',
        ticketId: 'tkt-1',
      });

      expect(verdict).toBe(AttachmentScanStatus.QUARANTINED);
    });
  });

  describe('ClamAvSupportAttachmentScannerAdapter', () => {
    const originalEnv = { ...process.env };

    afterEach(() => {
      process.env = { ...originalEnv };
    });

    function startMockClamd(responseText: string): Promise<{ port: number; close: () => Promise<void> }> {
      return new Promise((resolve) => {
        const server = net.createServer((socket) => {
          const received: Buffer[] = [];
          socket.on('data', (chunk) => {
            received.push(chunk);
            const joined = Buffer.concat(received);
            if (joined.subarray(joined.length - 4).equals(Buffer.alloc(4, 0))) {
              socket.end(responseText);
            }
          });
        });

        server.listen(0, '127.0.0.1', () => {
          const addr = server.address() as net.AddressInfo;
          resolve({
            port: addr.port,
            close: () =>
              new Promise((resClose) => {
                server.close(() => resClose());
              }),
          });
        });
      });
    }

    it('returns CLEAN when clamd responds with stream: OK', async () => {
      const clamd = await startMockClamd('stream: OK\0');
      process.env.SUPPORT_CLAMAV_HOST = '127.0.0.1';
      process.env.SUPPORT_CLAMAV_PORT = String(clamd.port);

      try {
        const adapter = new ClamAvSupportAttachmentScannerAdapter(makeS3Mock(PNG_HEADER));
        const verdict = await adapter.scan({
          s3Key: 'support-attachments/tkt-1/img.png',
          mimeType: 'image/png',
          ticketId: 'tkt-1',
        });

        expect(verdict).toBe(AttachmentScanStatus.CLEAN);
      } finally {
        await clamd.close();
      }
    });

    it('returns QUARANTINED when clamd responds with FOUND', async () => {
      const clamd = await startMockClamd('stream: Eicar-Signature FOUND\0');
      process.env.SUPPORT_CLAMAV_HOST = '127.0.0.1';
      process.env.SUPPORT_CLAMAV_PORT = String(clamd.port);

      try {
        const adapter = new ClamAvSupportAttachmentScannerAdapter(makeS3Mock(PNG_HEADER));
        const verdict = await adapter.scan({
          s3Key: 'support-attachments/tkt-1/eicar.png',
          mimeType: 'image/png',
          ticketId: 'tkt-1',
        });

        expect(verdict).toBe(AttachmentScanStatus.QUARANTINED);
      } finally {
        await clamd.close();
      }
    });
  });

  describe('ConfigurableSupportAttachmentScannerAdapter', () => {
    const originalEnv = { ...process.env };

    afterEach(() => {
      process.env = { ...originalEnv };
    });

    it('routes to magic_bytes or clamav adapter based on SUPPORT_ATTACHMENT_SCAN_MODE', async () => {
      const magicBytesScan = jest.fn().mockResolvedValue(AttachmentScanStatus.CLEAN);
      const clamAvScan = jest.fn().mockResolvedValue(AttachmentScanStatus.QUARANTINED);

      const adapter = new ConfigurableSupportAttachmentScannerAdapter(
        { scan: magicBytesScan } as unknown as MagicBytesSupportAttachmentScannerAdapter,
        { scan: clamAvScan } as unknown as ClamAvSupportAttachmentScannerAdapter,
      );

      const input = { s3Key: 'k', mimeType: 'image/png', ticketId: 't1' };

      process.env.SUPPORT_ATTACHMENT_SCAN_MODE = 'magic_bytes';
      await expect(adapter.scan(input)).resolves.toBe(AttachmentScanStatus.CLEAN);
      expect(magicBytesScan).toHaveBeenCalledTimes(1);
      expect(clamAvScan).not.toHaveBeenCalled();

      process.env.SUPPORT_ATTACHMENT_SCAN_MODE = 'clamav';
      await expect(adapter.scan(input)).resolves.toBe(AttachmentScanStatus.QUARANTINED);
      expect(clamAvScan).toHaveBeenCalledTimes(1);
    });
  });
});
