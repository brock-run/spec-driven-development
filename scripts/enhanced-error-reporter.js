#!/usr/bin/env node

/**
 * Enhanced Error Reporter for CI/CD Validation Pipeline
 * 
 * This script provides enhanced error reporting with:
 * - Specific file locations and line numbers
 * - Actionable suggestions for common errors
 * - Warning vs error categorization
 * - Structured output for GitHub Actions
 */

const fs = require('fs');
const path = require('path');

class ValidationErrorReporter {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.suggestions = new Map();
    this.initializeSuggestions();
  }

  initializeSuggestions() {
    // Common error patterns and their actionable suggestions
    this.suggestions.set('spell-check', {
      pattern: /Unknown word \(([^)]+)\)/,
      category: 'spelling',
      severity: 'error',
      suggestion: (match, file, line) => ({
        type: 'Spelling Error',
        file: file,
        line: line,
        word: match[1],
        message: `Unknown word: "${match[1]}"`,
        action: `Add "${match[1]}" to .cspell.json words array if it's a technical term, or fix the spelling if it's incorrect`,
        quickFix: `Add to .cspell.json: "${match[1]}"`
      })
    });

    this.suggestions.set('link-validation', {
      pattern: /✖ (.*?) → Status: (\d+)/,
      category: 'links',
      severity: 'error',
      suggestion: (match, file, line) => ({
        type: 'Broken Link',
        file: file,
        line: line,
        url: match[1],
        status: match[2],
        message: `Broken link: ${match[1]} (Status: ${match[2]})`,
        action: this.getLinkFixSuggestion(match[2]),
        quickFix: `Update or remove the link: ${match[1]}`
      })
    });

    this.suggestions.set('node-compatibility', {
      pattern: /EBADENGINE.*required: \{ node: '>=([^']+)'/,
      category: 'compatibility',
      severity: 'error',
      suggestion: (match, file, line) => ({
        type: 'Node.js Compatibility',
        file: file,
        line: line,
        requiredVersion: match[1],
        message: `Node.js version compatibility issue - requires ${match[1]}`,
        action: `Update GitHub Actions workflow to use Node.js ${match[1]} or higher`,
        quickFix: `Change node-version in workflow to '${match[1].split('.')[0]}'`
      })
    });

    this.suggestions.set('markdown-lint', {
      pattern: /MD(\d+)\/([^:]+): (.+)/,
      category: 'markdown',
      severity: 'warning',
      suggestion: (match, file, line) => ({
        type: 'Markdown Linting',
        file: file,
        line: line,
        rule: `MD${match[1]}`,
        ruleName: match[2],
        message: match[3],
        action: this.getMarkdownLintSuggestion(match[1], match[2]),
        quickFix: `Fix ${match[2]} issue in ${file}`
      })
    });

    this.suggestions.set('template-structure', {
      pattern: /Warning: (.+) may be missing (.+)/,
      category: 'templates',
      severity: 'warning',
      suggestion: (match, file, line) => ({
        type: 'Template Structure',
        file: match[1],
        line: line,
        missing: match[2],
        message: `Template missing: ${match[2]}`,
        action: this.getTemplateFixSuggestion(match[2]),
        quickFix: `Add ${match[2]} to ${match[1]}`
      })
    });

    this.suggestions.set('file-naming', {
      pattern: /Warning: (.+) may not follow kebab-case convention/,
      category: 'naming',
      severity: 'warning',
      suggestion: (match, file, line) => ({
        type: 'File Naming Convention',
        file: match[1],
        line: line,
        message: `File name doesn't follow kebab-case convention`,
        action: `Rename file to use kebab-case (lowercase with hyphens)`,
        quickFix: `Rename to: ${this.toKebabCase(path.basename(match[1]))}`
      })
    });
  }

  getLinkFixSuggestion(statusCode) {
    const suggestions = {
      '404': 'Link not found - verify the URL is correct or remove if no longer valid',
      '403': 'Access forbidden - check if authentication is required or URL is accessible',
      '500': 'Server error - try again later or find alternative link',
      '429': 'Rate limited - this is temporary, link may be valid'
    };
    return suggestions[statusCode] || 'Check if the link is valid and accessible';
  }

  getMarkdownLintSuggestion(ruleNumber, ruleName) {
    const suggestions = {
      '001': 'Add a top-level heading (# Title) to the document',
      '003': 'Use consistent heading style (ATX style with #)',
      '007': 'Remove trailing spaces at the end of lines',
      '009': 'Remove trailing spaces in lists',
      '010': 'Use consistent list marker style',
      '012': 'Add blank lines around headings',
      '013': 'Use consistent line length (consider breaking long lines)',
      '018': 'Add space after # in headings',
      '019': 'Remove multiple spaces in headings',
      '022': 'Add blank lines around headings',
      '025': 'Use consistent list punctuation',
      '026': 'Close emphasis markers properly',
      '027': 'Use consistent emphasis style',
      '029': 'Use consistent ordered list numbering',
      '030': 'Add blank lines around code blocks',
      '031': 'Surround fenced code blocks with blank lines',
      '032': 'Use consistent list indentation',
      '033': 'Use consistent list marker style',
      '034': 'Remove bare URLs (use proper link syntax)',
      '035': 'Use consistent horizontal rule style',
      '036': 'Use consistent emphasis marker style',
      '037': 'Remove trailing spaces in emphasis',
      '038': 'Close emphasis markers at word boundaries',
      '039': 'Remove spaces inside link text',
      '040': 'Surround fenced code blocks with blank lines',
      '041': 'Use consistent first line heading level',
      '042': 'Remove empty links',
      '043': 'Use descriptive link text (avoid "click here")',
      '044': 'Use consistent bare URL style',
      '045': 'Use consistent image alt text',
      '046': 'Use consistent code block style',
      '047': 'Use consistent table style',
      '048': 'Use consistent code fence style'
    };
    return suggestions[ruleNumber] || `Fix ${ruleName} issue - check markdownlint documentation`;
  }

  getTemplateFixSuggestion(missing) {
    const suggestions = {
      'placeholders': 'Add placeholder text in brackets like [description] for AI agents to replace',
      'requirement references': 'Add "_Requirements: [reference]_" sections to link back to requirements',
      'Mermaid diagram': 'Add a ```mermaid code block with a flowchart or decision tree',
      'main heading': 'Add a top-level heading (# Title) to the document'
    };
    return suggestions[missing] || `Add the missing ${missing} to the template`;
  }

  toKebabCase(str) {
    return str
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/[\s_]+/g, '-')
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '');
  }

  parseLogFile(logPath, validationType) {
    if (!fs.existsSync(logPath)) {
      console.warn(`Log file not found: ${logPath}`);
      return;
    }

    const content = fs.readFileSync(logPath, 'utf8');
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Extract file information from log lines
      const fileMatch = line.match(/^([^:]+):(\d+):(\d+)\s+(.+)/);
      if (fileMatch) {
        const [, file, lineNum, colNum, message] = fileMatch;
        this.processError(validationType, message, file, parseInt(lineNum), parseInt(colNum));
        return;
      }

      // Handle other error patterns
      for (const [type, config] of this.suggestions) {
        const match = line.match(config.pattern);
        if (match) {
          const suggestion = config.suggestion(match, 'unknown', index + 1);
          if (config.severity === 'error') {
            this.errors.push(suggestion);
          } else {
            this.warnings.push(suggestion);
          }
          break;
        }
      }
    });
  }

  processError(validationType, message, file, line, column) {
    // Determine error category and severity
    let category = 'general';
    let severity = 'error';
    let suggestion = null;

    for (const [type, config] of this.suggestions) {
      const match = message.match(config.pattern);
      if (match) {
        category = config.category;
        severity = config.severity;
        suggestion = config.suggestion(match, file, line);
        break;
      }
    }

    const errorInfo = {
      type: validationType,
      category: category,
      severity: severity,
      file: file,
      line: line,
      column: column,
      message: message,
      suggestion: suggestion
    };

    if (severity === 'error') {
      this.errors.push(errorInfo);
    } else {
      this.warnings.push(errorInfo);
    }
  }

  generateReport() {
    const report = {
      summary: {
        totalErrors: this.errors.length,
        totalWarnings: this.warnings.length,
        categories: this.getCategorySummary()
      },
      errors: this.errors,
      warnings: this.warnings,
      suggestions: this.generateActionableSuggestions()
    };

    return report;
  }

  getCategorySummary() {
    const categories = {};
    
    [...this.errors, ...this.warnings].forEach(item => {
      const cat = item.category || 'general';
      if (!categories[cat]) {
        categories[cat] = { errors: 0, warnings: 0 };
      }
      categories[cat][item.severity === 'error' ? 'errors' : 'warnings']++;
    });

    return categories;
  }

  generateActionableSuggestions() {
    const suggestions = [];
    
    // Group by file for better organization
    const byFile = {};
    [...this.errors, ...this.warnings].forEach(item => {
      if (!byFile[item.file]) {
        byFile[item.file] = [];
      }
      byFile[item.file].push(item);
    });

    Object.entries(byFile).forEach(([file, items]) => {
      const fileSuggestions = {
        file: file,
        issues: items.length,
        actions: items.map(item => ({
          line: item.line,
          type: item.type,
          severity: item.severity,
          message: item.message,
          action: item.suggestion?.action || 'Review and fix the issue',
          quickFix: item.suggestion?.quickFix
        }))
      };
      suggestions.push(fileSuggestions);
    });

    return suggestions;
  }

  outputGitHubSummary() {
    const report = this.generateReport();
    
    console.log('## 🔍 Enhanced Validation Report\n');
    
    // Summary section
    console.log('### 📊 Summary\n');
    console.log(`- **Errors**: ${report.summary.totalErrors}`);
    console.log(`- **Warnings**: ${report.summary.totalWarnings}`);
    console.log(`- **Files Affected**: ${report.suggestions.length}\n`);

    // Category breakdown
    if (Object.keys(report.summary.categories).length > 0) {
      console.log('### 📋 Issues by Category\n');
      Object.entries(report.summary.categories).forEach(([category, counts]) => {
        const emoji = this.getCategoryEmoji(category);
        console.log(`${emoji} **${category}**: ${counts.errors} errors, ${counts.warnings} warnings`);
      });
      console.log('');
    }

    // Critical errors first
    if (report.errors.length > 0) {
      console.log('### ❌ Critical Errors\n');
      report.errors.slice(0, 10).forEach((error, index) => {
        console.log(`${index + 1}. **${error.file}:${error.line}** - ${error.message}`);
        if (error.suggestion?.action) {
          console.log(`   💡 **Action**: ${error.suggestion.action}`);
        }
        if (error.suggestion?.quickFix) {
          console.log(`   🔧 **Quick Fix**: ${error.suggestion.quickFix}`);
        }
        console.log('');
      });
      
      if (report.errors.length > 10) {
        console.log(`... and ${report.errors.length - 10} more errors\n`);
      }
    }

    // Top warnings
    if (report.warnings.length > 0) {
      console.log('### ⚠️ Warnings\n');
      report.warnings.slice(0, 5).forEach((warning, index) => {
        console.log(`${index + 1}. **${warning.file}:${warning.line}** - ${warning.message}`);
        if (warning.suggestion?.action) {
          console.log(`   💡 **Suggestion**: ${warning.suggestion.action}`);
        }
        console.log('');
      });
      
      if (report.warnings.length > 5) {
        console.log(`... and ${report.warnings.length - 5} more warnings\n`);
      }
    }

    // Next steps
    console.log('### 🚀 Next Steps\n');
    if (report.summary.totalErrors > 0) {
      console.log('1. **Fix Critical Errors**: Address the errors listed above before proceeding');
      console.log('2. **Use Quick Fixes**: Many errors have suggested quick fixes');
      console.log('3. **Check File Locations**: Each error includes specific file and line numbers');
    }
    if (report.summary.totalWarnings > 0) {
      console.log('4. **Review Warnings**: Consider addressing warnings to improve quality');
    }
    console.log('5. **Re-run Validation**: Push changes to trigger validation again\n');

    // Common fixes section
    this.outputCommonFixes(report);
  }

  getCategoryEmoji(category) {
    const emojis = {
      'spelling': '📝',
      'links': '🔗',
      'compatibility': '⚙️',
      'markdown': '📄',
      'templates': '📋',
      'naming': '📁',
      'general': '🔍'
    };
    return emojis[category] || '🔍';
  }

  outputCommonFixes(report) {
    const categories = report.summary.categories;
    
    if (Object.keys(categories).length === 0) return;

    console.log('### 🛠️ Common Fixes\n');

    if (categories.spelling) {
      console.log('**Spelling Issues**:');
      console.log('```bash');
      console.log('# Add technical terms to spell check dictionary');
      console.log('# Edit .cspell.json and add words to the "words" array');
      console.log('```\n');
    }

    if (categories.links) {
      console.log('**Link Issues**:');
      console.log('```bash');
      console.log('# Check links manually and update/remove broken ones');
      console.log('# For temporary issues, links may work on retry');
      console.log('```\n');
    }

    if (categories.compatibility) {
      console.log('**Node.js Compatibility**:');
      console.log('```yaml');
      console.log('# Update GitHub Actions workflow');
      console.log('- name: Setup Node.js');
      console.log('  uses: actions/setup-node@v4');
      console.log('  with:');
      console.log('    node-version: \'20\'  # Use compatible version');
      console.log('```\n');
    }

    if (categories.markdown) {
      console.log('**Markdown Linting**:');
      console.log('```bash');
      console.log('# Run markdownlint locally to see specific issues');
      console.log('npx markdownlint-cli2 "**/*.md"');
      console.log('```\n');
    }
  }

  outputJSON() {
    const report = this.generateReport();
    console.log(JSON.stringify(report, null, 2));
  }
}

// CLI interface
function main() {
  const args = process.argv.slice(2);
  const reporter = new ValidationErrorReporter();

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Enhanced Error Reporter for CI/CD Validation

Usage:
  node enhanced-error-reporter.js [options] [log-files...]

Options:
  --format=github    Output GitHub Actions summary format (default)
  --format=json      Output structured JSON
  --help, -h         Show this help message

Examples:
  # Process spell check log
  node enhanced-error-reporter.js spell-check.log

  # Process multiple logs with JSON output
  node enhanced-error-reporter.js --format=json *.log

  # GitHub Actions integration
  node enhanced-error-reporter.js --format=github validation-*.log
`);
    return;
  }

  const format = args.find(arg => arg.startsWith('--format='))?.split('=')[1] || 'github';
  const logFiles = args.filter(arg => !arg.startsWith('--') && fs.existsSync(arg));

  // Process log files
  logFiles.forEach(logFile => {
    const validationType = path.basename(logFile, '.log').replace(/^\d+_/, '');
    reporter.parseLogFile(logFile, validationType);
  });

  // Output report
  if (format === 'json') {
    reporter.outputJSON();
  } else {
    reporter.outputGitHubSummary();
  }
}

if (require.main === module) {
  main();
}

module.exports = ValidationErrorReporter;