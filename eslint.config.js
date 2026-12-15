// @ts-check

import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
import { defineConfig } from 'eslint/config';

export default defineConfig(
  // global ignores
  {
    ignores: [
      '**/.wireit/**',
      '**/.ai/**',
      '**/node_modules',
      '**/dist',
      '**/out-tsc',
      '**/.angular',
      '**/coverage/',
      '**/playwright-report/',
      '**/test-results/',
      '**/*.gen.ts',
      '**/*.gen.tsx',
      '**/.react-router/**',
      '**/*.gen',
      'projects/portal/common/tags/**',
      'projects/portal/demos/tags/**',
      'projects/portal/portal-app/api-docs.ts',
      'eslint.config.js',
      'scripts/**',
      'projects/portal/portal-app/scripts/**',
      'projects/components/core/scripts/**',
      'projects/react/*/scripts/**',
      'projects/angular/components/schematics/component-migration/**/test-cases/**',
      // review-only examples, intentionally outside any tsconfig
      'doc/datepicker-api/examples/**'
    ]
  },
  eslintConfigPrettier,
  {
    files: ['**/*.{mjs,js,ts,tsx,mts}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      globals: {
        ...globals.browser
      },
      parserOptions: {
        projectService: {
          allowDefaultProject: [
            'projects/portal/common/markedRenderer.js',
            'projects/tokens/vite.config.js',
            'projects/styles/scripts/build-css.js',
            'projects/components/styles/scripts/build-validation-css.js',
            'projects/angular/components/scripts/generate-icons.js',
            'projects/angular/a2ui/scripts/generate-standalone-catalog.mjs'
          ]
        },
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-enum-comparison': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          enableAutofixRemoval: {
            imports: true
          },
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true
        }
      ],
      '@typescript-eslint/unbound-method': 'off',
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@agnos-ui/base-po',
              message: 'Use BasePO from @design-factory/page-objects.'
            },
            {
              name: '@agnos-ui/page-objects',
              message: 'Use @design-factory/page-objects.'
            }
          ]
        }
      ],
      'prefer-const': ['error', { destructuring: 'all' }]
    }
  },
  {
    files: [
      'projects/angular/e2e-app/src/**/legacy[.-]*.ts',
      'projects/components/e2e/src/specs/**/legacy[.-]*.ts',
      'projects/components/e2e/src/specs/**/*.legacy.spec.ts'
    ],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@design-factory/angular', '@design-factory/angular/**'],
              message: 'Legacy E2E fixtures and specs must not import @design-factory/angular.'
            }
          ]
        }
      ]
    }
  },
  {
    files: [
      'projects/design-factory/advanced-input/**/*.ts',
      'projects/design-factory/alert/**/*.ts',
      'projects/design-factory/card/**/*.ts',
      'projects/design-factory/datepicker/**/*.ts',
      'projects/design-factory/icon/**/*.ts',
      'projects/design-factory/popover/**/*.ts',
      'projects/design-factory/progressindicator/**/*.ts',
      'projects/design-factory/slider/**/*.ts',
      'projects/design-factory/toast/**/*.ts',
      'projects/design-factory/tooltip/**/*.ts',
      'projects/portal/demos/src/old-slider/**/*.ts',
      'projects/design-factory/media/**/*.ts',
      'projects/portal/demos/src/*-deprecated/**/*.ts',
      'projects/portal/demos/src/mediaqueries-deprecated/**/*.ts'
    ],
    rules: {
      '@typescript-eslint/no-deprecated': 'off'
    }
  },
  {
    files: ['**/scripts/**/*.{mjs,js,ts,mts}'],
    languageOptions: {
      globals: {
        ...globals.node
      }
    }
  },
  {
    files: ['**/*.spec.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-floating-promises': 'off'
    }
  },
  {
    files: ['projects/angular/components/src/**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.type='MemberExpression'][callee.property.name='detectChanges']",
          message: 'Calling detectChanges() is not possible in zoneless tests.'
        }
      ]
    }
  },
  {
    files: [
      'projects/portal/portal-app/**/*.ts',
      'projects/design-factory/**/*.ts',
      'projects/angular/components/src/**/*.ts',
      'projects/portal/common/**/*.ts',
      'projects/portal/demos/src/**/*.ts',
      'projects/angular/e2e-app/src/**/*.ts'
    ],
    ignores: ['**/*.spec.ts', 'projects/design-factory/slider/**', 'projects/design-factory/dist/**'],
    extends: [...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/prefer-host-metadata-property': 'error',
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/prefer-output-emitter-ref': 'error',
      '@angular-eslint/prefer-output-readonly': 'error',
      '@angular-eslint/prefer-signals': 'error'
    }
  },
  {
    files: ['projects/portal/portal-app/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: ['app', 'df-demo', 'df-lib-e2e'],
          style: 'kebab-case'
        }
      ]
    }
  },
  {
    files: ['projects/design-factory/**/*.ts', 'projects/angular/components/src/**/*.ts'],
    ignores: ['**/*.spec.ts', 'projects/design-factory/slider/**', 'projects/design-factory/dist/**'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: ['df', 'ngb'],
          style: 'camelCase'
        }
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'df',
          style: 'kebab-case'
        }
      ]
    }
  },
  {
    files: ['projects/angular/components/src/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[raw=/fa-/], TemplateElement[value.raw=/fa-/]',
          message: 'Font Awesome fa-* usage is not allowed in DF Angular components.'
        }
      ]
    }
  },
  {
    files: ['projects/portal/common/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: ['dfPortalCommon'],
          style: 'camelCase'
        }
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: ['df-portal-common', 'df-md'],
          style: 'kebab-case'
        }
      ],
      '@angular-eslint/no-input-rename': 'off'
    }
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/elements-content': [
        'error',
        {
          allowList: ['aria-label', 'aria-labelledby', 'innerHtml', 'innerHTML', 'innerText', 'outerHTML', 'title']
        }
      ],
      '@angular-eslint/template/prefer-self-closing-tags': 'error'
    }
  },
  {
    files: ['projects/angular/components/src/**/*.html'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: ':matches(Text, TextAttribute)[value=/fa-/], ASTWithSource[source=/fa-/], *[name=/fa-/]',
          message: 'Font Awesome fa-* usage is not allowed in DF Angular components.'
        }
      ]
    }
  },
  {
    files: ['projects/portal/portal-app/index.html'],
    rules: {
      '@angular-eslint/template/prefer-self-closing-tags': 'off'
    }
  },
  {
    files: [
      'projects/angular/e2e-app/src/**/*.{html,ts}',
      'projects/portal/demos/src/modal/**/*.{html,ts}',
      'projects/portal/demos/src/patterns/cookies/**/*.{html,ts}'
    ],
    rules: {
      '@angular-eslint/template/no-autofocus': 'off'
    }
  },
  {
    files: ['projects/components/core/src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-empty-object-type': [
        'error',
        {
          allowInterfaces: 'with-single-extends'
        }
      ]
    }
  }
);
