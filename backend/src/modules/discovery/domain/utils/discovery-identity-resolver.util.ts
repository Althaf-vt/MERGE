import { CanonicalGenderFilter } from '../interfaces/discovery.types';

const GENDER_IDENTITY_ALIASES: ReadonlyMap<string, readonly string[]> = new Map([
    ['women', ['Cisgender Woman', 'Transgender Woman', 'Woman', 'Trans Woman', 'Women']],
    ['woman', ['Cisgender Woman', 'Transgender Woman', 'Woman', 'Trans Woman', 'Women']],
    ['men', ['Cisgender Man', 'Transgender Man', 'Man', 'Trans Man', 'Men']],
    ['man', ['Cisgender Man', 'Transgender Man', 'Man', 'Trans Man', 'Men']],
    ['cisgender woman', ['Cisgender Woman']],
    ['cis woman', ['Cisgender Woman']],
    ['cisgender man', ['Cisgender Man']],
    ['cis man', ['Cisgender Man']],
    ['trans man', ['Transgender Man', 'Trans Man']],
    ['transgender man', ['Transgender Man', 'Trans Man']],
    ['trans woman', ['Transgender Woman', 'Trans Woman']],
    ['transgender woman', ['Transgender Woman', 'Trans Woman']],
    ['non-binary', ['Non-Binary', 'Nonbinary']],
    ['nonbinary', ['Non-Binary', 'Nonbinary']],
    ['genderfluid', ['Genderfluid']],
    ['genderqueer', ['Genderqueer']],
    ['agender', ['Agender']],
    ['two-spirit', ['Two-Spirit']],
    ['demiguy', ['Demiguy']],
    ['demigirl', ['Demigirl']],
    ['questioning', ['Questioning']],
]);

const SEXUAL_ORIENTATION_ALIASES: ReadonlyMap<string, readonly string[]> = new Map([
    ['straight', ['Straight']],
    ['gay', ['Gay']],
    ['lesbian', ['Lesbian']],
    ['bisexual', ['Bisexual']],
    ['pansexual', ['Pansexual']],
    ['asexual', ['Asexual']],
    ['queer', ['Queer']],
    ['questioning', ['Questioning']],
]);

// Resolves inclusive preference labels into canonical `profile.genderIdentity`
// and `profile.sexualOrientation` match sets for discovery queries.
export class DiscoveryIdentityResolver {
    public static resolve(preferredGenders?: readonly string[]): CanonicalGenderFilter | undefined {
        if (!preferredGenders || preferredGenders.length === 0) {
            return undefined;
        }

        const genderIdentities = new Set<string>();
        const sexualOrientations = new Set<string>();

        for (const rawValue of preferredGenders) {
            const trimmed = rawValue.trim();
            if (!trimmed) {
                continue;
            }

            const normalized = trimmed.toLowerCase();
            const mappedIdentities = GENDER_IDENTITY_ALIASES.get(normalized);
            const mappedOrientations = SEXUAL_ORIENTATION_ALIASES.get(normalized);

            if (mappedIdentities) {
                for (const identity of mappedIdentities) {
                    genderIdentities.add(identity);
                }
            }

            if (mappedOrientations) {
                for (const orientation of mappedOrientations) {
                    sexualOrientations.add(orientation);
                }
            }

            if (!mappedIdentities && !mappedOrientations) {
                genderIdentities.add(trimmed);
            }
        }

        if (genderIdentities.size === 0 && sexualOrientations.size === 0) {
            return undefined;
        }

        return {
            genderIdentities: Array.from(genderIdentities),
            sexualOrientations: Array.from(sexualOrientations),
        };
    }
}
