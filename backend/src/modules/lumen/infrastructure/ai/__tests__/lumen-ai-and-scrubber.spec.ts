import { EnvConfig } from '../../../../../shared/infrastructure/config/env.config';
import { LUMEN_POLICY } from '../../../domain/constants/lumen.constants';
import { LumenPromptScrubber } from '../../../domain/utils/lumen-prompt-scrubber.util';
import { GeminiLumenAiService } from '../gemini-lumen-ai.service';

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
});
