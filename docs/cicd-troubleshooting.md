# CI/CD Validation Troubleshooting Guide

This guide helps resolve common issues with the CI/CD validation pipeline in the Spec-Driven Development Blueprint repository.

## Quick Diagnosis

### Check Validation Status
```bash
# Run the same validation that CI/CD runs
make ci-simulation

# Quick check for common issues
make quick-check

# Check specific validation step
make spell-check    # Most common failure
make link-check     # Second most common
make template-check # For template contributions
```

### Common Error Patterns

| Error Type | Symptoms | Quick Fix |
|------------|----------|-----------|
| Spelling | "Unknown word: SDD" | Add to `.cspell.json` |
| Links | "404 Not Found" | Fix broken links |
| Templates | "Missing _Requirements:" | Add requirement references |
| Node.js | "Module not found" | Check `package.json` dependencies |
| Markdown | "MD001 Heading levels" | Fix heading hierarchy |

## Detailed Troubleshooting

### 1. Spell Check Failures

**Symptoms:**
- CI/CD fails with "Unknown word" errors
- Technical terms flagged as misspelled
- Acronyms and product names not recognized

**Diagnosis:**
```bash
# Check what terms are failing
make spell-check

# See suggestions for new terms
make dictionary-maintenance
```

**Solutions:**

1. **Add terms to dictionary:**
```bash
# Edit .cspell.json to add new terms
# Keep alphabetical order within categories
{
  "words": [
    "API",
    "ChatPRD",
    "GitHub",
    "Kiro",
    "SDD"
  ]
}
```

2. **Validate dictionary structure:**
```bash
make dictionary-validate
```

3. **Common technical terms to add:**
- SDD, Spec-Driven, ChatPRD, Kiro
- AI, LLM, GitHub, Copilot, Claude
- API, OAuth, TOTP, JWT, WCAG
- frontend, backend, fullstack, DevOps

### 2. Link Validation Failures

**Symptoms:**
- "404 Not Found" errors for external links
- "File not found" for internal links
- Node.js compatibility errors with markdown-link-check

**Diagnosis:**
```bash
# Test links manually
make link-check

# Check Node.js version compatibility
node --version
npm list markdown-link-check
```

**Solutions:**

1. **Fix broken external links:**
```bash
# Update URLs to current versions
# Remove or replace dead links
# Use archive.org for historical references
```

2. **Fix internal link paths:**
```bash
# Use relative paths: ../path/to/file.md
# Check file exists at specified path
# Update paths after file moves
```

3. **Node.js compatibility issues:**
```bash
# Update package.json with compatible versions
npm install markdown-link-check@3.11.2
```

4. **Use fallback validation:**
```bash
# If primary link checker fails
make fallback-validation
```

### 3. Template Structure Issues

**Symptoms:**
- "Missing _Requirements: section" warnings
- Template validation failures
- Inconsistent template structure

**Diagnosis:**
```bash
# Check template structure
make template-structure

# Validate specific template
node scripts/validate-template-structure.js resources/templates/api/spec.md
```

**Solutions:**

1. **Add missing requirement references:**
```markdown
# Add to template sections
- _Requirements: 1.1, 1.2, 1.3_
```

2. **Ensure consistent structure:**
```markdown
# All templates should have:
- Clear headings hierarchy
- Requirement traceability
- Example content with placeholders
- Metadata sections
```

3. **Validate against base template:**
```bash
# Compare with base template structure
diff resources/templates/base/spec.md resources/templates/api/spec.md
```

### 4. Markdown Linting Failures

**Symptoms:**
- "MD001: Heading levels should only increment by one level at a time"
- "MD013: Line length exceeded"
- "MD032: Lists should be surrounded by blank lines"

**Diagnosis:**
```bash
# Check markdown formatting
make lint

# Get detailed linting report
npx markdownlint-cli2 "**/*.md" "#node_modules" --config .markdownlint.json
```

**Solutions:**

1. **Fix heading hierarchy:**
```markdown
❌ Bad:
# Main Heading
### Skipped Level

✅ Good:
# Main Heading
## Sub Heading
### Sub-sub Heading
```

2. **Fix line length issues:**
```markdown
❌ Bad: Very long line that exceeds the maximum line length limit and should be broken up

✅ Good: 
Very long line that exceeds the maximum line length limit 
and should be broken up
```

3. **Fix list formatting:**
```markdown
❌ Bad:
Some text
- List item
- Another item
More text

✅ Good:
Some text

- List item
- Another item

More text
```

### 5. Node.js and Dependency Issues

**Symptoms:**
- "Module not found" errors
- Version compatibility warnings
- npm install failures

**Diagnosis:**
```bash
# Check Node.js version
node --version

# Check package.json exists
ls -la package.json

# Check installed packages
npm list
```

**Solutions:**

1. **Create missing package.json:**
```json
{
  "name": "sdd-blueprint-validation",
  "version": "1.0.0",
  "devDependencies": {
    "markdown-link-check": "^3.11.2",
    "markdownlint-cli2": "^0.10.0",
    "cspell": "^7.3.8"
  }
}
```

2. **Install dependencies:**
```bash
npm install
```

3. **Use compatible versions:**
```bash
# For Node.js 18 compatibility
npm install markdown-link-check@3.11.2
```

### 6. Decision Tree Validation Issues

**Symptoms:**
- Bash syntax errors in decision tree validation
- Mermaid diagram detection failures
- Quote escaping issues

**Diagnosis:**
```bash
# Check decision tree validation
make decision-trees

# Test Mermaid detection manually
grep -r "```mermaid" resources/decision-trees/
```

**Solutions:**

1. **Fix bash syntax:**
```bash
# Ensure proper quote escaping
# Use double quotes for variables
# Test scripts locally before committing
```

2. **Validate Mermaid syntax:**
```markdown
# Ensure Mermaid blocks are properly formatted
```mermaid
graph TD
    A[Start] --> B[Decision]
    B --> C[Action]
```

## Advanced Troubleshooting

### Fallback Validation Strategies

When primary validation tools fail:

```bash
# Use fallback validation system
make fallback-validation

# Check fallback logs
cat fallback-logs/validation_results.txt
```

### Error Reporting and Debugging

```bash
# Get detailed error reports
make error-reporting

# Generate validation summary
make validation-summary

# Check debug logs
ls -la docs/debug/logs_*/
```

### CI/CD Pipeline Debugging

1. **Check GitHub Actions logs:**
   - Go to Actions tab in GitHub
   - Click on failed workflow
   - Expand failed step for details

2. **Reproduce locally:**
```bash
# Run exact same validation as CI/CD
make ci-simulation
```

3. **Check validation configuration:**
```bash
# Verify configuration files exist
ls -la .cspell.json
ls -la .markdownlint.json
ls -la .markdown-link-check.json
```

## Prevention Strategies

### Pre-commit Validation

Set up local validation to catch issues early:

```bash
# Add to .git/hooks/pre-commit
#!/bin/bash
make quick-check
if [ $? -ne 0 ]; then
    echo "Validation failed. Please fix issues before committing."
    exit 1
fi
```

### Development Workflow

1. **Before making changes:**
```bash
make setup-dev
```

2. **During development:**
```bash
make quick-check
```

3. **Before committing:**
```bash
make validate
```

4. **Before creating PR:**
```bash
make ci-simulation
```

### Maintenance Tasks

Regular maintenance to prevent issues:

```bash
# Weekly: Update dictionary with new terms
make dictionary-maintenance

# Monthly: Check for broken external links
make link-check

# Quarterly: Update validation tool versions
npm update
```

## Getting Help

### Self-Service Resources

1. **Check existing documentation:**
   - [Makefile Targets](makefile-targets.md)
   - [Dictionary Maintenance Guide](dictionary-maintenance-guide.md)
   - [Enhanced Error Reporting](enhanced-error-reporting.md)
   - [Fallback Validation System](fallback-validation-system.md)

2. **Run diagnostic commands:**
```bash
make help           # See all available commands
make version        # Check tool versions
make quick-check    # Quick validation
```

### Community Support

1. **GitHub Issues**: Report bugs or request features
2. **GitHub Discussions**: Ask questions and share solutions
3. **Pull Requests**: Contribute fixes and improvements

### Escalation Path

If issues persist after trying these solutions:

1. **Document the problem** with full error messages
2. **Include environment details** (OS, Node.js version, etc.)
3. **Provide reproduction steps**
4. **Open a GitHub issue** with the "ci-cd" label

## Contributing to This Guide

Found a solution not covered here? Please contribute:

1. **Document the problem** clearly with symptoms
2. **Provide step-by-step solution**
3. **Include example commands and outputs**
4. **Test the solution in different environments**
5. **Submit a pull request** to update this guide

## Quick Reference Commands

```bash
# Emergency fixes
make quick-check        # Fast validation
make spell-check       # Fix spelling issues
make template-check    # Fix template issues
make fallback-validation # When primary tools fail

# Comprehensive validation
make validate          # Full validation suite
make ci-simulation     # Simulate CI/CD pipeline

# Maintenance
make dictionary-maintenance  # Update spell check dictionary
make error-reporting        # Test error reporting
make validation-summary     # Generate summary report

# Help and information
make help              # Show all commands
make version           # Show tool versions
```