#!/usr/bin/env node

/**
 * Test script for enhanced error reporting
 * Creates sample error logs and tests the error reporter
 */

const fs = require('fs');
const path = require('path');
const ValidationErrorReporter = require('./enhanced-error-reporter.js');

// Create test log files with sample errors
function createTestLogs() {
  const testDir = path.join(__dirname, '..', 'test-logs');
  
  // Ensure test directory exists
  if (!fs.existsSync(testDir)) {
    fs.mkdirSync(testDir, { recursive: true });
  }

  // Sample spell check log
  const spellCheckLog = `
audiences/experienced-developers.md:222:6     - Unknown word (Microspec)  -- #### Microspec Architecture
audiences/specialists.md:564:20    - Unknown word (WCAG)       -- **Accessibility:** WCAG 2.1 AA compliant
CODE_OF_CONDUCT.md:29:5      - Unknown word (Gatekeeping) -- - **Gatekeeping** or creating barriers
docs/research/github-spec-kit.md:14:132    - Unknown word (Andrej)     -- coding".3 Coined by Andrej Karpathy, this approach
how-to/tool-integration-workflows.md:165:9     - Unknown word (VARCHAR)    -- email VARCHAR(255) UNIQUE NOT NULL
README.md:96:24     - Unknown word (Quickstarts) -- 🎯 **Role-Specific Quickstarts**
CSpell: Files checked: 65, Issues found: 6 in 6 files.
`;

  // Sample link validation log
  const linkCheckLog = `
FILE: README.md
✓ https://github.com/actions/runner-images/blob/ubuntu24/20250929.60/images/ubuntu/Ubuntu2404-Readme.md
✖ https://example.com/broken-link → Status: 404
✖ https://api.example.com/timeout → Status: timeout
✓ https://docs.github.com/en/actions

FILE: docs/research/github-spec-kit.md
✓ https://github.com/microsoft/vscode
✖ https://broken-site.example.com → Status: 500
`;

  // Sample markdown lint log
  const markdownLintLog = `
README.md:15:1 MD022/blanks-around-headings Headings should be surrounded by blank lines
docs/template-migration-guide.md:45:80 MD013/line-length Line length exceeds maximum
how-to/getting-started.md:12:1 MD018/no-missing-space-atx No space after hash on atx style heading
`;

  // Sample Node.js compatibility log
  const compatibilityLog = `
npm warn EBADENGINE Unsupported engine {
npm warn EBADENGINE   package: 'undici@7.16.0',
npm warn EBADENGINE   required: { node: '>=20.18.1' },
npm warn EBADENGINE   current: { node: 'v18.20.8', npm: '10.8.2' }
npm warn EBADENGINE }
ReferenceError: File is not defined
    at Object.<anonymous> (/opt/hostedtoolcache/node/18.20.8/x64/lib/node_modules/markdown-link-check/node_modules/undici/lib/web/webidl/index.js:531:48)
`;

  // Write test log files
  fs.writeFileSync(path.join(testDir, 'spell-check.log'), spellCheckLog);
  fs.writeFileSync(path.join(testDir, 'link-check.log'), linkCheckLog);
  fs.writeFileSync(path.join(testDir, 'markdown-lint.log'), markdownLintLog);
  fs.writeFileSync(path.join(testDir, 'compatibility.log'), compatibilityLog);

  return testDir;
}

// Test the error reporter
function testErrorReporter() {
  console.log('🧪 Testing Enhanced Error Reporter\n');

  const testDir = createTestLogs();
  const reporter = new ValidationErrorReporter();

  // Process test logs
  const logFiles = [
    'spell-check.log',
    'link-check.log', 
    'markdown-lint.log',
    'compatibility.log'
  ];

  logFiles.forEach(logFile => {
    const logPath = path.join(testDir, logFile);
    const validationType = path.basename(logFile, '.log');
    
    console.log(`📄 Processing ${logFile}...`);
    reporter.parseLogFile(logPath, validationType);
  });

  // Generate and display report
  console.log('\n📊 Generated Report:\n');
  console.log('='.repeat(50));
  
  // Test GitHub format
  reporter.outputGitHubSummary();
  
  console.log('\n' + '='.repeat(50));
  console.log('\n📋 JSON Report:\n');
  
  // Test JSON format
  const report = reporter.generateReport();
  console.log(JSON.stringify(report, null, 2));

  // Cleanup
  fs.rmSync(testDir, { recursive: true, force: true });
  
  console.log('\n✅ Test completed successfully!');
}

// Run tests if called directly
if (require.main === module) {
  testErrorReporter();
}

module.exports = { createTestLogs, testErrorReporter };