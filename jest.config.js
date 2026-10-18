module.exports = {
  testEnvironment: 'jsdom',
  moduleDirectories: ['<rootDir>/FRONTEND/node_modules', 'node_modules'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.cjs'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/FRONTEND/src/$1',
    '^test-utils$': '<rootDir>/FRONTEND/src/test-utils.jsx',
  },
}