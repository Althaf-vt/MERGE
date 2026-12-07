import js from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
    globalIgnores(['dist']),
    {
        files: ['**/*.{ts,tsx}'],
        extends: [
            js.configs.recommended,
            tseslint.configs.recommended,
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
            eslintPluginPrettierRecommended,
        ],
        languageOptions: {
            globals: globals.browser,
        },
        rules: {
            'no-restricted-syntax': [
                'error',
                {
                    selector: 'CatchClause[param][param.typeAnnotation=undefined]',
                    message: 'Explicitly annotate catch parameters as `: unknown` (e.g. `catch (err: unknown)`).',
                },
            ],
            'prettier/prettier': ['error', { endOfLine: 'auto' }],
        },
    },
]);
