import {
  ClassificationSource,
  SubmissionChannel,
  SupportTopic,
  TicketCategory,
} from '../../../domain/enums/support.enums';
import {
  TicketClassificationPrediction,
  TicketClassifierRequest,
} from '../../../domain/interfaces/support-classification.types';
import { GeminiDecisionTicketClassifierAdapter } from '../gemini-decision-ticket-classifier.adapter';
import { GeminiStructuredJsonFallbackClassifierAdapter } from '../gemini-structured-json-fallback-classifier.adapter';
import { ResilientTicketClassifierAdapter } from '../resilient-ticket-classifier.adapter';

const mockDecisionsCreate = jest.fn();
const mockGenerateContent = jest.fn();

jest.mock('@google/genai', () => {
  const actual = jest.requireActual<typeof import('@google/genai')>('@google/genai');
  return {
    ...actual,
    GoogleGenAI: jest.fn().mockImplementation(() => ({
      decisions: { create: mockDecisionsCreate },
      models: { generateContent: mockGenerateContent },
    })),
  };
});

function makeRequest(): TicketClassifierRequest {
  return {
    ticketId: 'ticket-1',
    ticketCode: 'MRG-TKT-20261209-3001',
    sanitizedSubject: 'Payment failed',
    sanitizedDescription: 'My card was charged but subscription did not activate.',
    submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
    hintCategory: TicketCategory.BILLING_PAYMENTS,
  };
}

function makePrediction(overrides: Partial<TicketClassificationPrediction> = {}): TicketClassificationPrediction {
  return {
    topic: SupportTopic.BILLING_SUBSCRIPTION_NOT_ACTIVE,
    confidence: 0.9,
    safetyScore: 0.05,
    urgentScore: 0.8,
    severityScore: 2,
    source: ClassificationSource.PRIMARY_AI,
    model: 'gemini-decision-1',
    ...overrides,
  };
}

describe('Support AI Classifier Adapters', () => {
  const originalApiKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    mockDecisionsCreate.mockReset();
    mockGenerateContent.mockReset();
  });

  afterAll(() => {
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
  });

  describe('ResilientTicketClassifierAdapter', () => {
    let primaryClassifyMock: jest.Mock<Promise<TicketClassificationPrediction | null>, [TicketClassifierRequest]>;
    let fallbackClassifyMock: jest.Mock<Promise<TicketClassificationPrediction | null>, [TicketClassifierRequest]>;
    let resilient: ResilientTicketClassifierAdapter;

    beforeEach(() => {
      primaryClassifyMock = jest.fn<Promise<TicketClassificationPrediction | null>, [TicketClassifierRequest]>();
      fallbackClassifyMock = jest.fn<Promise<TicketClassificationPrediction | null>, [TicketClassifierRequest]>();
      resilient = new ResilientTicketClassifierAdapter(
        { classify: primaryClassifyMock },
        { classify: fallbackClassifyMock },
      );
    });

    it('returns primary immediately when confidence or safety meets threshold', async () => {
      const highConf = makePrediction({ confidence: 0.88 });
      primaryClassifyMock.mockResolvedValue(highConf);

      await expect(resilient.classify(makeRequest())).resolves.toEqual(highConf);
      expect(fallbackClassifyMock).not.toHaveBeenCalled();

      const safetyTrigger = makePrediction({ confidence: 0.4, safetyScore: 0.8 });
      primaryClassifyMock.mockResolvedValue(safetyTrigger);

      await expect(resilient.classify(makeRequest())).resolves.toEqual(safetyTrigger);
      expect(fallbackClassifyMock).not.toHaveBeenCalled();
    });

    it('falls back when primary fails or has low confidence', async () => {
      const lowPrimary = makePrediction({ confidence: 0.45 });
      const strongFallback = makePrediction({
        confidence: 0.86,
        source: ClassificationSource.FALLBACK_AI,
        model: 'gemini-3.8-flash',
      });
      primaryClassifyMock.mockResolvedValue(lowPrimary);
      fallbackClassifyMock.mockResolvedValue(strongFallback);

      await expect(resilient.classify(makeRequest())).resolves.toEqual(strongFallback);

      primaryClassifyMock.mockRejectedValue(new Error('404 model unavailable'));
      await expect(resilient.classify(makeRequest())).resolves.toEqual(strongFallback);
    });

    it('returns null when both primary and fallback fail', async () => {
      primaryClassifyMock.mockResolvedValue(null);
      fallbackClassifyMock.mockRejectedValue(new Error('500 internal error'));

      await expect(resilient.classify(makeRequest())).resolves.toBeNull();
    });
  });

  describe('GeminiDecisionTicketClassifierAdapter', () => {
    it('parses valid Decision 1 choice, noul, and score answers', async () => {
      mockDecisionsCreate.mockResolvedValue({
        answers: {
          topic: {
            type: 'choice',
            choice: SupportTopic.BILLING_SUBSCRIPTION_NOT_ACTIVE,
            confidence: 0.93,
            probabilities: {},
          },
          is_safety_risk: { type: 'noul', noul: 0.02, confidence: 0.98 },
          is_urgent: { type: 'noul', noul: 0.84, confidence: 0.84 },
          severity: { type: 'score', score: 2.1, confidence: 0.78, legend: {}, probabilities: {} },
        },
      });

      const adapter = new GeminiDecisionTicketClassifierAdapter();
      const result = await adapter.classify(makeRequest());

      expect(mockDecisionsCreate).toHaveBeenCalledWith(
        expect.objectContaining({ api_version: 'v1beta', model: 'models/gemini-decision-1' }),
        expect.any(Object),
      );
      expect(result).toEqual({
        topic: SupportTopic.BILLING_SUBSCRIPTION_NOT_ACTIVE,
        confidence: 0.93,
        safetyScore: 0.02,
        urgentScore: 0.84,
        severityScore: 2.1,
        source: ClassificationSource.PRIMARY_AI,
        model: 'gemini-decision-1',
      });
    });

    it('returns null when Decision 1 returns an unrecognized topic', async () => {
      mockDecisionsCreate.mockResolvedValue({
        answers: {
          topic: { type: 'choice', choice: 'INVALID:TOPIC', confidence: 0.9, probabilities: {} },
        },
      });

      const adapter = new GeminiDecisionTicketClassifierAdapter();
      await expect(adapter.classify(makeRequest())).resolves.toBeNull();
    });
  });

  describe('GeminiStructuredJsonFallbackClassifierAdapter', () => {
    it('parses valid structured JSON and rejects malformed output safely', async () => {
      const adapter = new GeminiStructuredJsonFallbackClassifierAdapter();

      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({
          topic: SupportTopic.BILLING_PAYMENT_FAILED,
          confidence: 0.85,
          safetyScore: 0.01,
          urgentScore: 0.9,
          severityScore: 2,
        }),
      });

      await expect(adapter.classify(makeRequest())).resolves.toMatchObject({
        topic: SupportTopic.BILLING_PAYMENT_FAILED,
        confidence: 0.85,
        source: ClassificationSource.FALLBACK_AI,
      });

      mockGenerateContent.mockResolvedValue({ text: '{bad json' });
      await expect(adapter.classify(makeRequest())).resolves.toBeNull();
    });
  });
});
