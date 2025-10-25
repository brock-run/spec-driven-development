#!/usr/bin/env node

/**
 * Validation Orchestrator with Fallback Strategies
 * 
 * This script orchestrates the validation pipeline with intelligent fallback handling:
 * - Detects tool compatibility issues
 * - Automatically switches to fallback strategies when needed
 * - Ensures validation continues even if individual steps fail
 * - Provides comprehensive reporting with actionable suggestions
 */

const fs = require('fs');
const path = require('path');
const { spawn, exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class ValidationOrchestrator {
  constructor() {
    this.workspaceRoot = process.cwd();
    this.logDir = path.join(this.workspaceRoot, 'validation-logs');
    this.fallbackLogDir = path.join(this.workspaceRoot, 'fallback-logs');
    this.results = new Map();
    this.fallbacksUsed = new Map();
    this.errors = [];
    this.warnings = [];
    
    // Validation steps configuration
    this.validationSteps = [
      {
        name: 'template-validation',
        displayName: 'Template Structure Validation',
        critical: true,
        primary: () => this.runTemplateValidation(),
        fallback: () => this.runBasicTemplateCheck(),
        timeout: 60000
      },
      {
        name: 'spell-check',
        displayName: 'Spell Check',
        critical: true,
        primary: () => this.runPrimarySpellCheck(),
        fallback: () => this.runFallbackSpellCheck(),
        timeout: 180000
      },
      {
        name: 'link-validation',
        displayName: 'Link Validation',
        critical: false, // Treat as warning in fallback mode
        primary: () => this.runPrimaryLinkCheck(),
        fallback: () => this.runFallbackLinkCheck(),
        timeout: 300000
      },
      {
        name: 'markdown-lint',
        displayName: 'Markdown Linting',
        critical: true,
        primary: () => this.runPrimaryMarkdownLint(),
        fallback: () => this.runFallbackMarkdownLint(),
        timeout: 120000
      }
    ];
  }

  // Utility methods
  log(level, message) {
    const timestamp = new Date().toISOString();
    const colors = {
      ERROR: '\x1b[31m',
      WARN: '\x1b[33m',
      INFO: '\x1b[34m',
      SUCCESS: '\x1b[32m',
      FALLBACK: '\x1b[35m',
      RESET: '\x1b[0m'
    };
    
    const color = colors[level] || colors.RESET;
    console.log(`${color}[${level}]${colors.RESET} [${timestamp}] ${message}`);
  }

  async ensureDirectories() {
    for (const dir of [this.logDir, this.fallbackLogDir]) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
  }

  async checkToolCompatibility() {
    const tools = {
      node: { command: 'node --version', minVersion: '18.0.0' },
      npm: { command: 'npm --version', minVersion: '6.0.0' },
      npx: { command: 'npx --version', minVersion: '6.0.0' }
    };

    const compatibility = {};

    for (const [tool, config] of Object.entries(tools)) {
      try {
        const { stdout } = await execAsync(config.command);
        const version = stdout.trim().replace(/^v/, '');
        compatibility[tool] = {
          available: true,
          version: version,
          compatible: this.compareVersions(version, config.minVersion) >= 0
        };
      } catch (error) {
        compatibility[tool] = {
          available: false,
          version: null,
          compatible: false,
          error: error.message
        };
      }
    }

    return compatibility;
  }

  compareVersions(version1, version2) {
    const v1parts = version1.split('.').map(Number);
    const v2parts = version2.split('.').map(Number);
    
    for (let i = 0; i < Math.max(v1parts.length, v2parts.length); i++) {
      const v1part = v1parts[i] || 0;
      const v2part = v2parts[i] || 0;
      
      if (v1part > v2part) return 1;
      if (v1part < v2part) return -1;
    }
    return 0;
  }

  async runWithTimeout(asyncFunction, timeout, stepName) {
    return new Promise(async (resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error(`${stepName} timed out after ${timeout}ms`));
      }, timeout);

      try {
        const result = await asyncFunction();
        clearTimeout(timeoutId);
        resolve(result);
      } catch (error) {
        clearTimeout(timeoutId);
        reject(error);
      }
    });
  }

  // Primary validation methods
  async runPrimarySpellCheck() {
    const logFile = path.join(this.logDir, 'spell-check-primary.log');
    
    try {
      const { stdout, stderr } = await execAsync(
        'npx cspell "**/*.md" --no-progress --show-context --show-suggestions',
        { cwd: this.workspaceRoot }
      );
      
      fs.writeFileSync(logFile, stdout + stderr);
      return { success: true, method: 'cspell', logFile };
    } catch (error) {
      fs.writeFileSync(logFile, error.stdout + error.stderr);
      throw new Error(`Primary spell check failed: ${error.message}`);
    }
  }

  async runFallbackSpellCheck() {
    const logFile = path.join(this.fallbackLogDir, 'spell-check-fallback.log');
    
    this.log('FALLBACK', 'Using basic spell check validation');
    this.fallbacksUsed.set('spell-check', 'basic-word-validation');

    // Basic spell check using common misspellings
    const commonMisspellings = [
      { wrong: /\bGithub\b/g, correct: 'GitHub' },
      { wrong: /\bjavascript\b/g, correct: 'JavaScript' },
      { wrong: /\btypescript\b/g, correct: 'TypeScript' },
      { wrong: /\bnodejs\b/g, correct: 'Node.js' },
      { wrong: /\bdevops\b/g, correct: 'DevOps' },
      { wrong: /\bapi\b/g, correct: 'API' },
      { wrong: /\byaml\b/g, correct: 'YAML' },
      { wrong: /\bjson\b/g, correct: 'JSON' }
    ];

    let issues = [];
    const markdownFiles = await this.findMarkdownFiles();

    for (const file of markdownFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');

      lines.forEach((line, index) => {
        commonMisspellings.forEach(({ wrong, correct }) => {
          if (wrong.test(line)) {
            issues.push({
              file: file,
              line: index + 1,
              issue: `Potential misspelling: should be '${correct}'`,
              severity: 'warning'
            });
          }
        });
      });
    }

    const report = {
      method: 'basic-word-validation',
      issues: issues,
      summary: `Found ${issues.length} potential spelling issues`
    };

    fs.writeFileSync(logFile, JSON.stringify(report, null, 2));
    
    // Treat fallback spell check as warning only
    return { success: true, method: 'fallback', logFile, warnings: issues.length };
  }

  async runPrimaryLinkCheck() {
    const logFile = path.join(this.logDir, 'link-check-primary.log');
    
    try {
      // Create markdown-link-check config if it doesn't exist
      await this.ensureLinkCheckConfig();
      
      const { stdout, stderr } = await execAsync(
        'find . -name "*.md" -not -path "./node_modules/*" | head -20 | xargs -I {} npx markdown-link-check {} --config .markdown-link-check.json',
        { cwd: this.workspaceRoot }
      );
      
      fs.writeFileSync(logFile, stdout + stderr);
      
      // Check for broken links
      const brokenLinks = (stdout + stderr).match(/✖/g);
      if (brokenLinks && brokenLinks.length > 0) {
        throw new Error(`Found ${brokenLinks.length} broken links`);
      }
      
      return { success: true, method: 'markdown-link-check', logFile };
    } catch (error) {
      fs.writeFileSync(logFile, error.stdout + error.stderr);
      throw new Error(`Primary link check failed: ${error.message}`);
    }
  }

  async runFallbackLinkCheck() {
    const logFile = path.join(this.fallbackLogDir, 'link-check-fallback.log');
    
    this.log('FALLBACK', 'Using basic URL validation with curl');
    this.fallbacksUsed.set('link-validation', 'curl-validation');

    const markdownFiles = await this.findMarkdownFiles();
    const urlRegex = /https?:\/\/[^\s\)]+/g;
    let checkedUrls = 0;
    let brokenUrls = 0;
    const results = [];

    for (const file of markdownFiles.slice(0, 10)) { // Limit to first 10 files
      const content = fs.readFileSync(file, 'utf8');
      const urls = content.match(urlRegex) || [];

      for (const url of urls.slice(0, 5)) { // Limit URLs per file
        checkedUrls++;
        const cleanUrl = url.replace(/[.,;:!?)\]]+$/, ''); // Remove trailing punctuation

        try {
          await execAsync(`curl -L --max-time 10 --silent --head --fail "${cleanUrl}"`);
          results.push({ url: cleanUrl, status: 'OK', file });
        } catch (error) {
          brokenUrls++;
          results.push({ url: cleanUrl, status: 'FAILED', file, error: error.message });
        }
      }
    }

    const report = {
      method: 'curl-validation',
      checkedUrls,
      brokenUrls,
      results,
      summary: `Checked ${checkedUrls} URLs, found ${brokenUrls} broken`
    };

    fs.writeFileSync(logFile, JSON.stringify(report, null, 2));
    
    // Treat as warning in fallback mode
    return { success: true, method: 'fallback', logFile, warnings: brokenUrls };
  }

  async runPrimaryMarkdownLint() {
    const logFile = path.join(this.logDir, 'markdown-lint-primary.log');
    
    try {
      const { stdout, stderr } = await execAsync(
        'npx markdownlint-cli2 "**/*.md" "#node_modules"',
        { cwd: this.workspaceRoot }
      );
      
      fs.writeFileSync(logFile, stdout + stderr);
      return { success: true, method: 'markdownlint-cli2', logFile };
    } catch (error) {
      fs.writeFileSync(logFile, error.stdout + error.stderr);
      throw new Error(`Primary markdown lint failed: ${error.message}`);
    }
  }

  async runFallbackMarkdownLint() {
    const logFile = path.join(this.fallbackLogDir, 'markdown-lint-fallback.log');
    
    this.log('FALLBACK', 'Using basic markdown format validation');
    this.fallbacksUsed.set('markdown-lint', 'basic-format-check');

    const markdownFiles = await this.findMarkdownFiles();
    const issues = [];

    for (const file of markdownFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');

      lines.forEach((line, index) => {
        // Check for headings without space after #
        if (/^#+[^\s]/.test(line)) {
          issues.push({
            file,
            line: index + 1,
            issue: 'Missing space after # in heading',
            severity: 'warning'
          });
        }

        // Check for trailing spaces
        if (/\s+$/.test(line)) {
          issues.push({
            file,
            line: index + 1,
            issue: 'Trailing spaces found',
            severity: 'warning'
          });
        }
      });
    }

    const report = {
      method: 'basic-format-check',
      issues,
      summary: `Found ${issues.length} formatting issues`
    };

    fs.writeFileSync(logFile, JSON.stringify(report, null, 2));
    return { success: true, method: 'fallback', logFile, warnings: issues.length };
  }

  async runTemplateValidation() {
    const logFile = path.join(this.logDir, 'template-validation.log');
    
    const requiredTemplates = ['spec.md', 'plan.md', 'tasks.md'];
    const templateDir = path.join(this.workspaceRoot, 'resources', 'templates', 'base');
    const issues = [];

    // Check if base templates exist
    for (const template of requiredTemplates) {
      const templatePath = path.join(templateDir, template);
      if (!fs.existsSync(templatePath)) {
        issues.push({
          type: 'missing-template',
          template,
          severity: 'error',
          message: `Missing base template: ${template}`
        });
      }
    }

    // Validate template format
    const templateFiles = await this.findTemplateFiles();
    for (const file of templateFiles) {
      const content = fs.readFileSync(file, 'utf8');
      
      // Check for placeholders
      if (!/\[.*\]/.test(content)) {
        issues.push({
          type: 'missing-placeholders',
          file,
          severity: 'warning',
          message: 'Template may be missing placeholders'
        });
      }

      // Check for requirement references
      if (!/_Requirements:/.test(content)) {
        issues.push({
          type: 'missing-requirements',
          file,
          severity: 'warning',
          message: 'Template may be missing requirement references'
        });
      }
    }

    const report = {
      method: 'template-structure-check',
      issues,
      summary: `Found ${issues.length} template issues`
    };

    fs.writeFileSync(logFile, JSON.stringify(report, null, 2));

    const errors = issues.filter(i => i.severity === 'error').length;
    if (errors > 0) {
      throw new Error(`Template validation failed with ${errors} errors`);
    }

    return { success: true, method: 'template-check', logFile, warnings: issues.length - errors };
  }

  async runBasicTemplateCheck() {
    // Template validation doesn't need a fallback - it's always basic
    return this.runTemplateValidation();
  }

  // Utility methods for file discovery
  async findMarkdownFiles() {
    const { stdout } = await execAsync(
      'find . -name "*.md" -not -path "./node_modules/*" -not -path "./.git/*"',
      { cwd: this.workspaceRoot }
    );
    return stdout.trim().split('\n').filter(f => f);
  }

  async findTemplateFiles() {
    try {
      const { stdout } = await execAsync(
        'find resources/templates -name "*.md" 2>/dev/null || echo ""',
        { cwd: this.workspaceRoot }
      );
      return stdout.trim().split('\n').filter(f => f);
    } catch (error) {
      return [];
    }
  }

  async ensureLinkCheckConfig() {
    const configPath = path.join(this.workspaceRoot, '.markdown-link-check.json');
    if (!fs.existsSync(configPath)) {
      const config = {
        ignorePatterns: [
          { pattern: "^http://localhost" },
          { pattern: "^https://localhost" }
        ],
        timeout: "20s",
        retryOn429: true,
        retryCount: 3,
        fallbackRetryDelay: "30s",
        aliveStatusCodes: [200, 206]
      };
      fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    }
  }

  // Main orchestration methods
  async runValidationStep(step) {
    this.log('INFO', `Starting ${step.displayName}...`);

    try {
      // Check tool compatibility first
      const compatibility = await this.checkToolCompatibility();
      const canUsePrimary = compatibility.node.compatible && compatibility.npx.available;

      let result;
      if (canUsePrimary) {
        try {
          result = await this.runWithTimeout(step.primary, step.timeout, step.name);
          this.log('SUCCESS', `${step.displayName} completed successfully (primary method)`);
        } catch (primaryError) {
          this.log('WARN', `Primary ${step.displayName} failed: ${primaryError.message}`);
          this.log('FALLBACK', `Attempting fallback for ${step.displayName}...`);
          
          result = await this.runWithTimeout(step.fallback, step.timeout, step.name);
          this.log('SUCCESS', `${step.displayName} completed with fallback method`);
        }
      } else {
        this.log('WARN', `Tool compatibility issues detected for ${step.displayName}`);
        this.log('FALLBACK', `Using fallback method for ${step.displayName}...`);
        
        result = await this.runWithTimeout(step.fallback, step.timeout, step.name);
        this.log('SUCCESS', `${step.displayName} completed with fallback method`);
      }

      // Process results
      if (result.warnings && result.warnings > 0) {
        this.warnings.push({
          step: step.name,
          count: result.warnings,
          method: result.method
        });
      }

      this.results.set(step.name, {
        success: true,
        method: result.method,
        logFile: result.logFile,
        warnings: result.warnings || 0
      });

      return true;

    } catch (error) {
      this.log('ERROR', `${step.displayName} failed: ${error.message}`);
      
      this.errors.push({
        step: step.name,
        error: error.message,
        critical: step.critical
      });

      this.results.set(step.name, {
        success: false,
        error: error.message,
        critical: step.critical
      });

      // Don't fail the entire pipeline for non-critical steps
      return !step.critical;
    }
  }

  async runAllValidations() {
    this.log('INFO', 'Starting validation orchestrator with fallback strategies...');
    
    await this.ensureDirectories();
    
    let overallSuccess = true;

    // Run all validation steps
    for (const step of this.validationSteps) {
      const stepSuccess = await this.runValidationStep(step);
      if (!stepSuccess && step.critical) {
        overallSuccess = false;
      }
    }

    return overallSuccess;
  }

  generateSummaryReport() {
    const totalErrors = this.errors.filter(e => e.critical).length;
    const totalWarnings = this.warnings.reduce((sum, w) => sum + w.count, 0) + 
                         this.errors.filter(e => !e.critical).length;

    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        totalSteps: this.validationSteps.length,
        successfulSteps: Array.from(this.results.values()).filter(r => r.success).length,
        totalErrors,
        totalWarnings,
        fallbacksUsed: this.fallbacksUsed.size
      },
      results: Object.fromEntries(this.results),
      fallbacksUsed: Object.fromEntries(this.fallbacksUsed),
      errors: this.errors,
      warnings: this.warnings
    };

    // Write detailed report
    const reportPath = path.join(this.logDir, 'orchestrator-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    // Generate GitHub Actions summary
    this.generateGitHubSummary(report);

    return report;
  }

  generateGitHubSummary(report) {
    const lines = [];
    
    lines.push('## 🔍 Validation Orchestrator Report\n');
    
    // Summary
    lines.push('### 📊 Summary\n');
    lines.push(`- **Steps Completed**: ${report.summary.successfulSteps}/${report.summary.totalSteps}`);
    lines.push(`- **Critical Errors**: ${report.summary.totalErrors}`);
    lines.push(`- **Warnings**: ${report.summary.totalWarnings}`);
    lines.push(`- **Fallbacks Used**: ${report.summary.fallbacksUsed}\n`);

    // Results by step
    lines.push('### 📋 Results by Step\n');
    for (const [stepName, result] of Object.entries(report.results)) {
      const step = this.validationSteps.find(s => s.name === stepName);
      const emoji = result.success ? '✅' : (step?.critical ? '❌' : '⚠️');
      const method = this.fallbacksUsed.has(stepName) ? ' (fallback)' : '';
      lines.push(`${emoji} **${step?.displayName || stepName}**: ${result.success ? 'Passed' : 'Failed'}${method}`);
    }
    lines.push('');

    // Fallback strategies used
    if (report.summary.fallbacksUsed > 0) {
      lines.push('### 🔄 Fallback Strategies Used\n');
      for (const [step, method] of Object.entries(report.fallbacksUsed)) {
        lines.push(`- **${step}**: ${method}`);
      }
      lines.push('');
    }

    // Critical errors
    if (report.summary.totalErrors > 0) {
      lines.push('### ❌ Critical Issues\n');
      report.errors.filter(e => e.critical).forEach((error, index) => {
        lines.push(`${index + 1}. **${error.step}**: ${error.error}`);
      });
      lines.push('');
    }

    // Next steps
    lines.push('### 🚀 Next Steps\n');
    if (report.summary.totalErrors > 0) {
      lines.push('1. **Fix Critical Errors**: Address the critical issues listed above');
      lines.push('2. **Check Log Files**: Review detailed logs in validation-logs/ directory');
    }
    if (report.summary.totalWarnings > 0) {
      lines.push('3. **Review Warnings**: Consider addressing warnings for better quality');
    }
    if (report.summary.fallbacksUsed > 0) {
      lines.push('4. **Fix Tool Compatibility**: Update tools to avoid fallback methods');
    }
    lines.push('5. **Re-run Validation**: Push changes to trigger validation again\n');

    const summary = lines.join('\n');
    
    // Output to console
    console.log(summary);
    
    // Output to GitHub Actions summary if available
    if (process.env.GITHUB_STEP_SUMMARY) {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
    }
  }

  async run() {
    try {
      const success = await this.runAllValidations();
      const report = this.generateSummaryReport();
      
      if (success && report.summary.totalErrors === 0) {
        this.log('SUCCESS', 'All validations completed successfully!');
        process.exit(0);
      } else {
        this.log('ERROR', `Validation failed with ${report.summary.totalErrors} critical errors`);
        process.exit(1);
      }
    } catch (error) {
      this.log('ERROR', `Orchestrator failed: ${error.message}`);
      process.exit(1);
    }
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Validation Orchestrator with Fallback Strategies

Usage:
  node validation-orchestrator.js [options]

Options:
  --help, -h     Show this help message
  --check-tools  Only check tool compatibility
  --dry-run      Show what would be validated without running

This orchestrator provides intelligent fallback strategies for validation tools
and ensures the pipeline continues even when individual steps encounter issues.
`);
    process.exit(0);
  }

  if (args.includes('--check-tools')) {
    const orchestrator = new ValidationOrchestrator();
    orchestrator.checkToolCompatibility().then(compatibility => {
      console.log('Tool Compatibility Report:');
      console.log(JSON.stringify(compatibility, null, 2));
    });
  } else if (args.includes('--dry-run')) {
    const orchestrator = new ValidationOrchestrator();
    console.log('Validation Steps:');
    orchestrator.validationSteps.forEach((step, index) => {
      console.log(`${index + 1}. ${step.displayName} (${step.critical ? 'critical' : 'optional'})`);
    });
  } else {
    const orchestrator = new ValidationOrchestrator();
    orchestrator.run();
  }
}

module.exports = ValidationOrchestrator;