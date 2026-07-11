module.exports = {
  rootDir: __dirname,
  testEnvironment: 'node',
  testMatch: ['<rootDir>/firestore-rules/**/*.test.js'],
  testTimeout: 15000,
  setupFiles: ['<rootDir>/firestore-rules/jest.setup.js'],
};
