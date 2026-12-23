import { HydratedDocument } from 'mongoose';
import { KnowledgeChatThreadSchemaClass } from '../knowledge-chat-thread.schema';

export type KnowledgeChatThreadDocument = HydratedDocument<KnowledgeChatThreadSchemaClass>;
