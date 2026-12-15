import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import { EnvConfig } from '../../../../../shared/infrastructure/config/env.config';
import { LUMEN_POLICY } from '../../../domain/constants/lumen.constants';
import { LumenPromptScrubber } from '../../../domain/utils/lumen-prompt-scrubber.util';
import { LUMEN_AI_ADAPTER_CONFIG } from '../../constants/lumen-ai.constants';
import { GeminiLumenAiService } from '../gemini-lumen-ai.service';
import { OpenRouterLumenAiService } from '../openrouter-lumen-ai.service';

const mockGeminiGenerateContent = jest.fn();
const mockOpenAiCreate = jest.fn();

jest.mock('@google/genai', () => {
  const actual = jest.requireActual<typeof import('@google/genai')>('@google/genai');
  return {
    ...actual,
    GoogleGenAI: jest.fn().mockImplementation(() => ({
      models: {
        generateContent: mockGeminiGenerateContent,
      },
    })),
  };
});

jest.mock('openai', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: mockOpenAiCreate,
      },
    },
  })),
}));

describe('LumenPromptScrubber & GeminiLumenAiService', () => {
  it('strips medicalRecord, KYC, DOB, GPS, email, and phone from scrubbed profiles', () => {
    const scrubbed = LumenPromptScrubber.scrubProfile({
      displayName: '  Aarav ',
      age: 29,
      city: 'Bengaluru',
      country: 'India',
      bio: 'Love hiking and coffee.',
      occupation: 'Designer',
      interests: ['Hiking', 'Coffee', '  '],
      selectedTraits: ['Empathetic', 'Curious'],
      relationshipGoal: 'LONG_TERM',
      medicalRecord: { hiv: 'negative' },
      kycDocumentNumber: 'ABCDE1234F',
      legalName: 'Aarav Sharma',
      dob: '1997-01-01',
      email: 'aarav@example.com',
      phoneNumber: '+919876543210',
      gpsCoordinates: [12.9716, 77.5946],
    });

    expect(scrubbed).toEqual({
      displayName: 'Aarav',
      age: 29,
      city: 'Bengaluru',
      country: 'India',
      bio: 'Love hiking and coffee.',
      occupation: 'Designer',
      interests: ['Hiking', 'Coffee'],
      selectedTraits: ['Empathetic', 'Curious'],
      relationshipGoal: 'LONG_TERM',
    });
    expect(Object.keys(scrubbed)).not.toContain('medicalRecord');
    expect(Object.keys(scrubbed)).not.toContain('email');
    expect(Object.keys(scrubbed)).not.toContain('gpsCoordinates');
  });

  it('builds deterministic highlights and fallback insights with and without draft generation', () => {
    const viewer = LumenPromptScrubber.scrubProfile({
      displayName: 'Meera',
      age: 28,
      city: 'Bengaluru',
      country: 'India',
      bio: null,
      occupation: null,
      interests: ['Hiking', 'Jazz'],
      selectedTraits: ['Empathetic'],
      relationshipGoal: 'LONG_TERM',
    });
    const candidate = LumenPromptScrubber.scrubProfile({
      displayName: 'Aarav',
      age: 29,
      city: 'Bengaluru',
      country: 'India',
      bio: null,
      occupation: null,
      interests: ['Hiking', 'Cooking'],
      selectedTraits: ['Empathetic'],
      relationshipGoal: 'LONG_TERM',
    });

    const highlights = LumenPromptScrubber.computeDeterministicHighlights(viewer, candidate);
    expect(highlights.length).toBeGreaterThanOrEqual(3);

    const withDraft = LumenPromptScrubber.buildDeterministicFallback({
      viewer,
      candidate,
      matchScore: 89,
      deterministicHighlights: highlights,
      draftGenerationEnabled: true,
    });
    expect(withDraft.aiFallbackUsed).toBe(true);
    expect(withDraft.modelUsed).toBe(LUMEN_POLICY.FALLBACK_MODEL_LABEL);
    expect(withDraft.draftMessage).toContain('Aarav');
    expect(withDraft.draftMessage?.toLowerCase()).not.toContain('lumen');
    expect(withDraft.draftMessage).not.toContain('_');

    const withoutDraft = LumenPromptScrubber.buildDeterministicFallback({
      viewer,
      candidate,
      matchScore: 89,
      deterministicHighlights: highlights,
      draftGenerationEnabled: false,
    });
    expect(withoutDraft.draftMessage).toBeNull();
  });

  it('falls back to deterministic insights when GEMINI_API_KEY is not configured', async () => {
    const spy = jest.spyOn(EnvConfig.gemini, 'apiKey', 'get').mockReturnValue(undefined);
    try {
      const service = new GeminiLumenAiService();
      const viewer = LumenPromptScrubber.scrubProfile({
        displayName: 'Meera',
        age: 28,
        city: 'Mumbai',
        country: 'India',
        bio: null,
        occupation: null,
        interests: ['Cinema'],
        selectedTraits: ['Kind'],
        relationshipGoal: 'LONG_TERM',
      });
      const candidate = LumenPromptScrubber.scrubProfile({
        displayName: 'Kabir',
        age: 30,
        city: 'Mumbai',
        country: 'India',
        bio: null,
        occupation: null,
        interests: ['Cinema'],
        selectedTraits: ['Kind'],
        relationshipGoal: 'LONG_TERM',
      });

      const result = await service.generateInsights({
        viewer,
        candidate,
        matchScore: 85,
        deterministicHighlights: ['Shared interests: Cinema'],
        draftGenerationEnabled: true,
      });

      expect(result.aiFallbackUsed).toBe(true);
      expect(result.modelUsed).toBe(LUMEN_POLICY.FALLBACK_MODEL_LABEL);
      expect(result.draftMessage).toContain('Kabir');
    } finally {
      spy.mockRestore();
    }
  });

  it('clamps GeminiLumenAiService deadline to MIN_DEADLINE_MS and uses dedicated lumen* config', async () => {
    const apiKeySpy = jest.spyOn(EnvConfig.gemini, 'apiKey', 'get').mockReturnValue('test-gemini-key');
    const modelSpy = jest.spyOn(EnvConfig.gemini, 'lumenModel', 'get').mockReturnValue('gemini-lumen-test');
    const timeoutSpy = jest.spyOn(EnvConfig.gemini, 'lumenTimeoutMs', 'get').mockReturnValue(8000);
    const tempSpy = jest.spyOn(EnvConfig.gemini, 'lumenTemperature', 'get').mockReturnValue(0.65);

    mockGeminiGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        assessment: 'Great mutual fit on creativity and travel.',
        compatibilityHighlights: ['Shared love of cinema'],
        selectionReasons: ['Aligned life pace'],
        alignmentAreas: ['Long-term partnership'],
        draftMessage: 'Hey Kabir! What film has stuck with you lately?',
      }),
    });

    try {
      const service = new GeminiLumenAiService();
      const viewer = LumenPromptScrubber.scrubProfile({
        displayName: 'Meera',
        age: 28,
        city: 'Mumbai',
        country: 'India',
        bio: null,
        occupation: null,
        interests: ['Cinema'],
        selectedTraits: ['Kind'],
        relationshipGoal: 'LONG_TERM_RELATIONSHIP',
      });
      const candidate = LumenPromptScrubber.scrubProfile({
        displayName: 'Kabir',
        age: 30,
        city: 'Mumbai',
        country: 'India',
        bio: null,
        occupation: null,
        interests: ['Cinema'],
        selectedTraits: ['Kind'],
        relationshipGoal: 'LONG_TERM_RELATIONSHIP',
      });

      const result = await service.generateInsights({
        viewer,
        candidate,
        matchScore: 88,
        deterministicHighlights: ['Shared interests: Cinema'],
        draftGenerationEnabled: true,
      });

      expect(GoogleGenAI).toHaveBeenCalledWith({ apiKey: 'test-gemini-key' });
      expect(mockGeminiGenerateContent).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gemini-lumen-test',
          config: expect.objectContaining({
            temperature: 0.65,
            httpOptions: { timeout: LUMEN_AI_ADAPTER_CONFIG.MIN_DEADLINE_MS },
          }),
        }),
      );
      expect(result.aiFallbackUsed).toBe(false);
      expect(result.modelUsed).toBe('gemini-lumen-test');
      expect(result.draftMessage).toBe('Hey Kabir! What film has stuck with you lately?');
    } finally {
      apiKeySpy.mockRestore();
      modelSpy.mockRestore();
      timeoutSpy.mockRestore();
      tempSpy.mockRestore();
      mockGeminiGenerateContent.mockReset();
    }
  });

  it('falls back to deterministic insights when OPENROUTER_API_KEY is not configured', async () => {
    const spy = jest.spyOn(EnvConfig.ai, 'apiKey', 'get').mockReturnValue(undefined);
    try {
      const service = new OpenRouterLumenAiService();
      const viewer = LumenPromptScrubber.scrubProfile({
        displayName: 'Meera',
        age: 28,
        city: 'Kochi',
        country: 'India',
        bio: null,
        occupation: null,
        interests: ['Reading'],
        selectedTraits: ['Curious'],
        relationshipGoal: 'LONG_TERM_RELATIONSHIP',
      });
      const candidate = LumenPromptScrubber.scrubProfile({
        displayName: 'Diya',
        age: 25,
        city: 'Kochi',
        country: 'India',
        bio: null,
        occupation: null,
        interests: ['Reading'],
        selectedTraits: ['Curious'],
        relationshipGoal: 'LONG_TERM_RELATIONSHIP',
      });

      const result = await service.generateInsights({
        viewer,
        candidate,
        matchScore: 82,
        deterministicHighlights: ['Shared interests: Reading'],
        draftGenerationEnabled: true,
      });

      expect(result.aiFallbackUsed).toBe(true);
      expect(result.modelUsed).toBe(LUMEN_POLICY.FALLBACK_MODEL_LABEL);
      expect(result.draftMessage).toContain('Diya');
    } finally {
      spy.mockRestore();
    }
  });

  it('normalizes OpenRouterLumenAiService JSON response when OPENROUTER_API_KEY is configured', async () => {
    const apiKeySpy = jest.spyOn(EnvConfig.ai, 'apiKey', 'get').mockReturnValue('test-openrouter-key');
    const modelSpy = jest.spyOn(EnvConfig.ai, 'lumenModel', 'get').mockReturnValue('openrouter/test-model');
    const tempSpy = jest.spyOn(EnvConfig.ai, 'lumenTemperature', 'get').mockReturnValue(0.7);
    const timeoutSpy = jest.spyOn(EnvConfig.ai, 'lumenTimeoutMs', 'get').mockReturnValue(15000);

    mockOpenAiCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              assessment: 'Thoughtful match grounded in shared curiosity and reading.',
              compatibilityHighlights: ['Both enjoy reading'],
              selectionReasons: ['Strong personality vector fit'],
              alignmentAreas: ['Shared curiosity'],
              draftMessage: 'Hey Diya! What book are you reading right now?',
            }),
          },
        },
      ],
    });

    try {
      const service = new OpenRouterLumenAiService();
      const viewer = LumenPromptScrubber.scrubProfile({
        displayName: 'Steve',
        age: 20,
        city: 'Malappuram',
        country: 'India',
        bio: null,
        occupation: 'Engineer',
        interests: ['Reading'],
        selectedTraits: ['Minimalist'],
        relationshipGoal: 'LONG_TERM_RELATIONSHIP',
      });
      const candidate = LumenPromptScrubber.scrubProfile({
        displayName: 'Diya',
        age: 25,
        city: 'Kozhikode',
        country: 'India',
        bio: null,
        occupation: 'Designer',
        interests: ['Reading'],
        selectedTraits: ['Minimalist'],
        relationshipGoal: 'LONG_TERM_RELATIONSHIP',
      });

      const result = await service.generateInsights({
        viewer,
        candidate,
        matchScore: 76,
        deterministicHighlights: ['Shared interests: Reading'],
        draftGenerationEnabled: true,
      });

      expect(OpenAI).toHaveBeenCalledWith(
        expect.objectContaining({
          apiKey: 'test-openrouter-key',
          timeout: 15000,
        }),
      );
      expect(mockOpenAiCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'openrouter/test-model',
          temperature: 0.7,
          response_format: { type: LUMEN_AI_ADAPTER_CONFIG.OPENROUTER_RESPONSE_FORMAT_TYPE },
        }),
        expect.objectContaining({}),
      );
      expect(result.aiFallbackUsed).toBe(false);
      expect(result.modelUsed).toBe('openrouter/test-model');
      expect(result.draftMessage).toBe('Hey Diya! What book are you reading right now?');
    } finally {
      apiKeySpy.mockRestore();
      modelSpy.mockRestore();
      tempSpy.mockRestore();
      timeoutSpy.mockRestore();
      mockOpenAiCreate.mockReset();
    }
  });
});
