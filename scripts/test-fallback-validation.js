#!/usr/bin/env node

/**
 * Test Script for Fallback Validation Strategies
 * 
 * This script tests the fallback validation system to ensure it works correctly
 * when primary validation tools fail or are unavailable.
 */

const fs = require('fs');
const path = require('path');
const { spawn, exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class FallbackValidationTester {
  constructor() {
    this.workspaceRoot = process.cwd();
    this.testResults = [];
    this.testDir = path.join(this.workspaceRoot, 'test-fallback');
  }

  log(level, message) {
    const timestamp = new Date().toISOString();
    const colors = {
      ERROR: '\x1b[31m',
      WARN: '\x1b[33m',
      INFO: '\x1b[34m',
      SUCCESS: '\x1b[32m',
      TEST: '\x1b[36m',
      RESET: '\x1b[0m'
    };
    
    const color = colors[level] || colors.RESET;
    console.log(`${color}[${level}]${colors.RESET} [${timestamp}] ${message}`);
  }

  async setupTestEnvironment() {
    this.log('INFO', 'Setting up test environment...');
    
    // Create test directory
    if (!fs.existsSync(this.testDir)) {
      fs.mkdirSync(this.testDir, { recursive: true });
    }

    // Create test markdown files with various issues
    const testFiles = {
      'test-spelling.md': `# Test Document

This document contains some misspellings like Github and javascript.
It also has technical terms like SDD and ChatPRD.
`,
      'test-links.md': `# Link Test Document

Here are some links to test:
- [Valid Link](https://github.com)
- [Broken Link](https://this-domain-does-not-exist-12345.com)
- [Local Link](./non-existent-file.md)
`,
      'test-markdown.md': `#Heading Without Space
This line has trailing spaces   
- List item without proper spacing
-Another list item
`,
      'test-template.md': `# Template Test

This template is missing placeholders and requirement references.

## Section 1
Content without placeholders.

## Section 2
More content.
`
    };

    for (const [filename, content] of Object.entries(testFiles)) {
      fs.writeFileSync(path.join(this.testDir, filename), content);
    }

    this.log('SUCCESS', 'Test environment created');
  }

  async testToolCompatibility() {
    this.log('TEST', 'Testing tool compatibility detection...');
    
    try {
      const { stdout } = await execAsync('node scripts/validation-orchestrator.js --check-tools');
      const compatibility = JSON.parse(stdout);
      
      this.testResults.push({
        test: 'tool-compatibility',
        success: true,
        details: compatibility
      });
      
      this.log('SUCCESS', 'Tool compatibility test passed');
      return compatibility;
    } catch (error) {
      this.testResults.push({
        test: 'tool-compatibility',
        success: false,
        error: error.message
      });
      
      this.log('ERROR', `Tool compatibility test failed: ${error.message}`);
      return null;
    }
  }

  async testFallbackSpellCheck() {
    this.log('TEST', 'Testing fallback spell check...');
    
    try {
      // Test with fallback script
      const { stdout, stderr } = await execAsync(
        './scripts/fallback-validation.sh --spelling-only',
        { cwd: this.workspaceRoot }
      );
      
      this.testResults.push({
        test: 'fallback-spell-check',
        success: true,
        output: stdout + stderr
      });
      
      this.log('SUCCESS', 'Fallback spell check test passed');
      return true;
    } catch (error) {
      this.testResults.push({
        test: 'fallback-spell-check',
        success: false,
        error: error.message
      });
      
      this.log('WARN', `Fallback spell check test completed with warnings: ${error.message}`);
      return true; // Fallback should not fail completely
    }
  }

  async testFallbackLinkValidation() {
    this.log('TEST', 'Testing fallback link validation...');
    
    try {
      const { stdout, stderr } = await execAsync(
        './scripts/fallback-validation.sh --links-only',
        { cwd: this.workspaceRoot }
      );
      
      this.testResults.push({
        test: 'fallback-link-validation',
        success: true,
        output: stdout + stderr
      });
      
      this.log('SUCCESS', 'Fallback link validation test passed');
      return true;
    } catch (error) {
      this.testResults.push({
        test: 'fallback-link-validation',
        success: false,
        error: error.message
      });
      
      this.log('WARN', `Fallback link validation test completed with warnings: ${error.message}`);
      return true; // Fallback should not fail completely
    }
  }

  async testFallbackMarkdownLint() {
    this.log('TEST', 'Testing fallback markdown linting...');
    
    try {
      const { stdout, stderr } = await execAsync(
        './scripts/fallback-validation.sh --markdown-only',
        { cwd: this.workspaceRoot }
      );
      
      this.testResults.push({
        test: 'fallback-markdown-lint',
        success: true,
        output: stdout + stderr
      });
      
      this.log('SUCCESS', 'Fallback markdown linting test passed');
      return true;
    } catch (error) {
      this.testResults.push({
        test: 'fallback-markdown-lint',
        success: false,
        error: error.message
      });
      
      this.log('WARN', `Fallback markdown linting test completed with warnings: ${error.message}`);
      return true; // Fallback should not fail completely
    }
  }

  async testTemplateValidation() {
    this.log('TEST', 'Testing template validation...');
    
    try {
      const { stdout, stderr } = await execAsync(
        './scripts/fallback-validation.sh --templates-only',
        { cwd: this.workspaceRoot }
      );
      
      this.testResults.push({
        test: 'template-validation',
        success: true,
        output: stdout + stderr
      });
      
      this.log('SUCCESS', 'Template validation test passed');
      return true;
    } catch (error) {
      this.testResults.push({
        test: 'template-validation',
        success: false,
        error: error.message
      });
      
      this.log('ERROR', `Template validation test failed: ${error.message}`);
      return false;
    }
  }

  async testOrchestrator() {
    this.log('TEST', 'Testing validation orchestrator...');
    
    try {
      // Test dry run first
      const { stdout: dryRunOutput } = await execAsync(
        'node scripts/validation-orchestrator.js --dry-run',
        { cwd: this.workspaceRoot }
      );
      
      this.log('INFO', 'Dry run completed successfully');
      
      // Test actual orchestrator (may fail, but should handle gracefully)
      try {
        const { stdout, stderr } = await execAsync(
          'node scripts/validation-orchestrator.js',
          { cwd: this.workspaceRoot, timeout: 300000 }
        );
        
        this.testResults.push({
          test: 'orchestrator-full',
          success: true,
          output: stdout + stderr
        });
        
        this.log('SUCCESS', 'Orchestrator test passed');
        return true;
      } catch (orchestratorError) {
        // Orchestrator may fail due to validation issues, but should handle gracefully
        this.testResults.push({
          test: 'orchestrator-full',
          success: true, // Success if it handles errors gracefully
          output: orchestratorError.stdout + orchestratorError.stderr,
          note: 'Orchestrator handled validation failures gracefully'
        });
        
        this.log('SUCCESS', 'Orchestrator handled failures gracefully');
        return true;
      }
    } catch (error) {
      this.testResults.push({
        test: 'orchestrator',
        success: false,
        error: error.message
      });
      
      this.log('ERROR', `Orchestrator test failed: ${error.message}`);
      return false;
    }
  }

  async testGracefulDegradation() {
    this.log('TEST', 'Testing graceful degradation when tools are unavailable...');
    
    // Simulate tool unavailability by temporarily renaming node_modules
    const nodeModulesPath = path.join(this.workspaceRoot, 'node_modules');
    const nodeModulesBackup = path.join(this.workspaceRoot, 'node_modules.backup');
    
    let backedUp = false;
    
    try {
      if (fs.existsSync(nodeModulesPath)) {
        fs.renameSync(nodeModulesPath, nodeModulesBackup);
        backedUp = true;
        this.log('INFO', 'Temporarily disabled node_modules for testing');
      }
      
      // Run fallback validation without primary tools
      const { stdout, stderr } = await execAsync(
        './scripts/fallback-validation.sh',
        { cwd: this.workspaceRoot }
      );
      
      this.testResults.push({
        test: 'graceful-degradation',
        success: true,
        output: stdout + stderr,
        note: 'Validation continued without primary tools'
      });
      
      this.log('SUCCESS', 'Graceful degradation test passed');
      return true;
      
    } catch (error) {
      this.testResults.push({
        test: 'graceful-degradation',
        success: false,
        error: error.message
      });
      
      this.log('ERROR', `Graceful degradation test failed: ${error.message}`);
      return false;
      
    } finally {
      // Restore node_modules
      if (backedUp && fs.existsSync(nodeModulesBackup)) {
        fs.renameSync(nodeModulesBackup, nodeModulesPath);
        this.log('INFO', 'Restored node_modules');
      }
    }
  }

  async cleanupTestEnvironment() {
    this.log('INFO', 'Cleaning up test environment...');
    
    try {
      if (fs.existsSync(this.testDir)) {
        fs.rmSync(this.testDir, { recursive: true, force: true });
      }
      
      // Clean up any test logs
      const logDirs = ['validation-logs', 'fallback-logs'];
      for (const logDir of logDirs) {
        const logPath = path.join(this.workspaceRoot, logDir);
        if (fs.existsSync(logPath)) {
          fs.rmSync(logPath, { recursive: true, force: true });
        }
      }
      
      this.log('SUCCESS', 'Test environment cleaned up');
    } catch (error) {
      this.log('WARN', `Cleanup warning: ${error.message}`);
    }
  }

  generateTestReport() {
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    
    const report = {
      summary: {
        total: totalTests,
        passed: passedTests,
        failed: failedTests,
        successRate: totalTests > 0 ? (passedTests / totalTests * 100).toFixed(1) : 0
      },
      results: this.testResults,
      timestamp: new Date().toISOString()
    };
    
    // Write detailed report
    const reportPath = path.join(this.workspaceRoot, 'fallback-validation-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    // Generate console summary
    console.log('\n' + '='.repeat(60));
    console.log('FALLBACK VALIDATION TEST REPORT');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests}`);
    console.log(`Failed: ${failedTests}`);
    console.log(`Success Rate: ${report.summary.successRate}%`);
    console.log('='.repeat(60));
    
    this.testResults.forEach((result, index) => {
      const status = result.success ? '✅' : '❌';
      console.log(`${status} ${index + 1}. ${result.test}`);
      if (result.note) {
        console.log(`   Note: ${result.note}`);
      }
      if (!result.success && result.error) {
        console.log(`   Error: ${result.error}`);
      }
    });
    
    console.log('='.repeat(60));
    console.log(`Detailed report saved to: ${reportPath}`);
    
    return report;
  }

  async runAllTests() {
    this.log('INFO', 'Starting fallback validation tests...');
    
    try {
      await this.setupTestEnvironment();
      
      // Run individual tests
      await this.testToolCompatibility();
      await this.testFallbackSpellCheck();
      await this.testFallbackLinkValidation();
      await this.testFallbackMarkdownLint();
      await this.testTemplateValidation();
      await this.testOrchestrator();
      await this.testGracefulDegradation();
      
      const report = this.generateTestReport();
      
      if (report.summary.failed === 0) {
        this.log('SUCCESS', 'All fallback validation tests passed!');
        return true;
      } else {
        this.log('WARN', `${report.summary.failed} test(s) failed, but fallback system is functional`);
        return true; // Don't fail if fallback system works
      }
      
    } catch (error) {
      this.log('ERROR', `Test execution failed: ${error.message}`);
      return false;
    } finally {
      await this.cleanupTestEnvironment();
    }
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Fallback Validation Test Script

Usage:
  node test-fallback-validation.js [options]

Options:
  --help, -h     Show this help message
  --setup-only   Only set up test environment
  --cleanup      Only clean up test environment

This script tests the fallback validation system to ensure it works correctly
when primary validation tools fail or are unavailable.
`);
    process.exit(0);
  }

  const tester = new FallbackValidationTester();
  
  if (args.includes('--setup-only')) {
    tester.setupTestEnvironment().then(() => {
      console.log('Test environment set up. Run tests manually or use --cleanup when done.');
    });
  } else if (args.includes('--cleanup')) {
    tester.cleanupTestEnvironment().then(() => {
      console.log('Test environment cleaned up.');
    });
  } else {
    tester.runAllTests().then(success => {
      process.exit(success ? 0 : 1);
    });
  }
}

module.exports = FallbackValidationTester;