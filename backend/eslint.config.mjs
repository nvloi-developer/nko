// Lint + clean-architecture boundaries: domain/application must not import frameworks or Prisma.
import tseslint from 'typescript-eslint';

const FRAMEWORK_IMPORTS = ['@nestjs/*', '@prisma/client', 'prisma', 'express', 'exceljs', '@supabase/*', 'jose'];

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'coverage/**'] },
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...FRAMEWORK_IMPORTS, '**/application/**', '**/infrastructure/**', '**/presentation/**'] }],
    },
  },
  {
    files: ['src/**/application/**/*.ts'],
    ignores: ['src/**/application/**/*.spec.ts'],
    rules: {
      // @nestjs/common (Injectable/Inject) and @nestjs-cls/transactional (@Transactional) are allowed as DI/UoW markers only.
      'no-restricted-imports': ['error', { patterns: ['@prisma/client', 'prisma', 'express', 'exceljs', '@supabase/*', 'jose', '**/infrastructure/**', '**/presentation/**'] }],
    },
  },
);
