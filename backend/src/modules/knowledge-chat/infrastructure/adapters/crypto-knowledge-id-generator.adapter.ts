import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { IKnowledgeIdGeneratorPort } from '../../application/interfaces/knowledge-id-generator.interface';

@Injectable()
export class CryptoKnowledgeIdGeneratorAdapter implements IKnowledgeIdGeneratorPort {
  generateId(): string {
    return randomUUID();
  }
}
