/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Zero Circular Dependencies across all modules (Master Prompt §2.2)',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-prisma-outside-repositories',
      severity: 'error',
      comment: 'Only src/repositories/** is allowed to import @prisma/client',
      from: {
        path: '^src/',
        pathNot: '^src/repositories/',
      },
      to: {
        path: '@prisma/client',
      },
    },
    {
      name: 'no-repositories-in-ui-or-app',
      severity: 'error',
      comment: 'UI and App routes must call Services, never Repositories directly',
      from: {
        path: '^src/(ui|app)/',
      },
      to: {
        path: '^src/repositories/',
      },
    },
    {
      name: 'no-services-in-ui',
      severity: 'error',
      comment: 'UI components must remain free of backend business services',
      from: {
        path: '^src/ui/',
      },
      to: {
        path: '^src/services/',
      },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json',
    },
  },
};
