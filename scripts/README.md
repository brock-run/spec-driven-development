# Scripts Directory

This directory contains automation scripts for maintaining the Spec-Driven Development Blueprint repository. All scripts are designed to work together as part of a comprehensive validation and maintenance pipeline.

## Quick Start with Makefile

For convenience, all scripts can be run using Makefile targets:

```bash
# Show all available commands
make help

# Run comprehensive validation
make validate

# Quick development checks
make quick-check

# Simulate CI/CD pipeline locally
make ci-simulation
```

See [Makefile Targets Documentation](../docs/makefile-targets.md) for complete command reference.

## Script Categories

### Validation Scripts
- `validate-template-structure.js` - Template structure validation
- `validation-orchestrator.js` - Coordinates validation pipeline
- `validation-summary.sh` - Generates validation summaries
- `fallback-validation.sh` - Fallback validation strategies

### Dictionary and Content Maintenance
- `dictionary-maintenance.py` - Automated dictionary management
- `validate-dictionary.sh` - Dictionary structure validation
- `enhanced-error-reporter.js` - Advanced error reporting

### Testing and Quality Assurance
- `run-all-tests.py` - Comprehensive test runner
- `test-error-reporting.js` - Error reporting tests
- `test-fallback-validation.js` - Fallback validation tests
- `validate-examples.py` - Example content validation
- `validate-community-setup.py` - Community setup validation

### Analytics and Feedback
- `analytics-setup.py` - Analytics configuration
- `feedback-analysis.py` - Community feedback analysis

### Template and Content Generation
- `generate-template.py` - Template generation tool
- `validate-template-metadata.py` - Template metadata validation

## Dictionary Maintenance Scripts

### `dictionary-maintenance.py`

Automated tool for maintaining the spell check dictionary (`.cspell.json`).

**Features:**
- Suggests new technical terms based on content analysis
- Validates dictionary structure and prevents duplicates
- Maintains alphabetical ordering
- Creates backups before making changes

**Usage:**
```bash
# Suggest new terms
python scripts/dictionary-maintenance.py --suggest

# Validate dictionary structure
python scripts/dictionary-maintenance.py --validate

# Add specific terms
python scripts/dictionary-maintenance.py --add "NewTerm" "AnotherTerm"

# Custom frequency threshold
python scripts/dictionary-maintenance.py --suggest --min-frequency 3
```

### `validate-dictionary.sh`

CI/CD pipeline script for dictionary validation.

**Usage:**
```bash
# Run validation (used in CI/CD)
scripts/validate-dictionary.sh
```

**Features:**
- Validates dictionary structure
- Reports potential new terms
- Provides actionable feedback
- Exits with appropriate status codes for CI/CD

## Detailed Script Documentation

### Validation Pipeline Scripts

#### `validation-orchestrator.js`
**Purpose:** Coordinates multiple validation steps in the CI/CD pipeline.

**Usage:**
```bash
node scripts/validation-orchestrator.js
# Or via Makefile
make fallback-validation
```

**Features:**
- Manages validation step dependencies
- Handles parallel execution where possible
- Provides comprehensive status reporting
- Implements retry logic for transient failures

#### `validate-template-structure.js`
**Purpose:** Validates template structure and consistency across all templates.

**Usage:**
```bash
node scripts/validate-template-structure.js [template-path]
# Or via Makefile
make template-structure
```

**Features:**
- Checks required sections in templates
- Validates requirement references format
- Ensures consistent structure across template types
- Reports missing or malformed sections

**Validation Rules:**
- All templates must have clear heading hierarchy
- Requirement references must use `_Requirements: X.X_` format
- Templates must include example content with placeholders
- Metadata sections must be properly formatted

#### `enhanced-error-reporter.js`
**Purpose:** Provides detailed, actionable error reporting for validation failures.

**Usage:**
```bash
node scripts/enhanced-error-reporter.js
# Or via Makefile
make error-reporting
```

**Features:**
- Structured error output with file locations
- Actionable suggestions for fixing issues
- Severity categorization (error, warning, info)
- Integration with CI/CD for formatted output

**Output Format:**
```json
{
  "validation": "spell-check",
  "status": "failed",
  "errors": [
    {
      "file": "docs/guide.md",
      "line": 15,
      "message": "Unknown word: 'SDD'",
      "suggestion": "Add 'SDD' to .cspell.json dictionary",
      "severity": "error"
    }
  ]
}
```

#### `fallback-validation.sh`
**Purpose:** Implements fallback validation strategies when primary tools fail.

**Usage:**
```bash
scripts/fallback-validation.sh
# Or via Makefile
make fallback-validation
```

**Features:**
- Alternative validation methods for tool failures
- Compatibility handling for different environments
- Graceful degradation of validation quality
- Comprehensive logging of fallback usage

**Fallback Strategies:**
- Alternative link checking methods
- Basic spell checking without advanced features
- Simple template structure validation
- Manual validation prompts when automation fails

#### `validation-summary.sh`
**Purpose:** Generates comprehensive validation summaries and reports.

**Usage:**
```bash
scripts/validation-summary.sh
# Or via Makefile
make validation-summary
```

**Features:**
- Aggregates results from all validation steps
- Generates human-readable summary reports
- Creates actionable task lists for fixing issues
- Provides validation metrics and trends

### Testing and Quality Assurance Scripts

#### `run-all-tests.py`
**Purpose:** Comprehensive test runner for all validation components.

**Usage:**
```bash
python scripts/run-all-tests.py [--verbose] [--category=validation]
# Or via Makefile
make run-all-tests
```

**Features:**
- Runs all automated tests in proper order
- Provides detailed test results and coverage
- Supports selective test execution by category
- Generates comprehensive test reports

**Test Categories:**
- Validation script functionality
- Error reporting accuracy
- Fallback mechanism reliability
- Integration with CI/CD pipeline

#### `test-error-reporting.js`
**Purpose:** Tests the error reporting functionality and output formats.

**Usage:**
```bash
node scripts/test-error-reporting.js
# Or via Makefile
make error-reporting
```

**Features:**
- Validates error message formatting
- Tests error categorization logic
- Ensures actionable suggestions are provided
- Verifies integration with CI/CD systems

#### `test-fallback-validation.js`
**Purpose:** Tests fallback validation mechanisms and reliability.

**Usage:**
```bash
node scripts/test-fallback-validation.js
# Or via Makefile
make fallback-validation
```

**Features:**
- Simulates primary tool failures
- Tests fallback activation logic
- Validates fallback result quality
- Ensures graceful degradation

#### `validate-examples.py`
**Purpose:** Ensures all example content is up-to-date and functional.

**Usage:**
```bash
python scripts/validate-examples.py [--fix-issues]
# Or via Makefile
make validate-examples
```

**Features:**
- Validates example template completeness
- Checks example content for accuracy
- Ensures examples follow current standards
- Can automatically fix common issues

#### `validate-community-setup.py`
**Purpose:** Validates community setup and contribution workflows.

**Usage:**
```bash
python scripts/validate-community-setup.py
# Or via Makefile
make validate-community
```

**Features:**
- Checks contribution guidelines completeness
- Validates issue and PR templates
- Ensures proper community documentation
- Tests community workflow functionality

#### `validate-template-metadata.py`
**Purpose:** Validates template metadata and consistency.

**Usage:**
```bash
python scripts/validate-template-metadata.py
# Or via Makefile
make validate-template-metadata
```

**Features:**
- Checks template metadata completeness
- Validates metadata format consistency
- Ensures proper template categorization
- Reports missing or incorrect metadata

### Analytics and Feedback Scripts

#### `analytics-setup.py`
**Purpose:** Sets up analytics collection for repository usage and feedback.

**Usage:**
```bash
python scripts/analytics-setup.py [--config-file=analytics/config.json]
# Or via Makefile
make analytics
```

**Features:**
- Configures usage tracking and metrics collection
- Sets up feedback collection mechanisms
- Generates analytics dashboards
- Ensures privacy compliance

**Metrics Collected:**
- Template usage patterns
- Validation failure rates
- Community contribution metrics
- User journey analytics

#### `feedback-analysis.py`
**Purpose:** Analyzes community feedback and usage patterns.

**Usage:**
```bash
python scripts/feedback-analysis.py [--output-format=json]
# Or via Makefile
make feedback-analysis
```

**Features:**
- Processes community feedback data
- Identifies common issues and requests
- Generates improvement recommendations
- Creates feedback trend reports

**Analysis Areas:**
- Most common validation failures
- Template usage preferences
- Community contribution patterns
- Feature request priorities

### Template and Content Generation Scripts

#### `generate-template.py`
**Purpose:** Generates new templates based on existing patterns and best practices.

**Usage:**
```bash
python scripts/generate-template.py --name "api-gateway" --type "backend"
# Or via Makefile (interactive)
make generate-template
```

**Features:**
- Creates templates following established patterns
- Includes proper metadata and structure
- Generates example content with placeholders
- Ensures consistency with existing templates

**Template Types:**
- `base` - Basic template structure
- `api` - API-specific templates
- `backend` - Backend service templates
- `frontend` - Frontend application templates
- `mobile` - Mobile application templates

**Generated Structure:**
```
resources/templates/[type]/
├── spec.md          # Main specification template
├── plan.md          # Implementation plan template
├── tasks.md         # Task breakdown template
└── spec.meta.json   # Template metadata
```

## Script Dependencies and Requirements

### System Requirements
- **Node.js**: Version 16+ (18+ recommended for full compatibility)
- **Python**: Version 3.8+ with standard library
- **Bash**: Version 4+ for shell scripts
- **Git**: For repository operations

### Node.js Dependencies
All Node.js dependencies are managed through `package.json`:
```bash
# Install all dependencies
npm install

# Or use Makefile
make install
```

**Key Dependencies:**
- `cspell` - Spell checking functionality
- `markdownlint-cli2` - Markdown linting
- `markdown-link-check` - Link validation

### Python Dependencies
Python scripts use only standard library modules for maximum compatibility:
- `json` - JSON processing
- `os`, `sys` - System operations
- `re` - Regular expressions
- `argparse` - Command-line argument parsing

## Usage Guidelines

### General Best Practices

1. **Make scripts executable**: 
   ```bash
   chmod +x scripts/*.sh
   # Or use setup command
   make setup-dev
   ```

2. **Run from project root**: Most scripts expect to be run from the repository root
   ```bash
   # Correct
   python scripts/dictionary-maintenance.py
   
   # Incorrect (may fail)
   cd scripts && python dictionary-maintenance.py
   ```

3. **Check dependencies**: Ensure all required tools are installed
   ```bash
   # Check versions
   make version
   
   # Install missing dependencies
   make install
   ```

4. **Review changes**: Scripts that modify files create backups
   ```bash
   # Backup files are created with .backup extension
   ls -la *.backup
   ```

### Script-Specific Usage Patterns

#### Dictionary Maintenance Workflow
```bash
# 1. Check for new terms
make dictionary-maintenance

# 2. Review suggested additions
cat .cspell.json.suggestions

# 3. Apply approved changes
python scripts/dictionary-maintenance.py --apply-suggestions

# 4. Validate result
make dictionary-validate
```

#### Template Development Workflow
```bash
# 1. Generate new template
make generate-template

# 2. Validate structure
make template-structure

# 3. Test with examples
make validate-examples

# 4. Full validation
make validate
```

#### Troubleshooting Workflow
```bash
# 1. Run comprehensive tests
make run-all-tests

# 2. Check error reporting
make error-reporting

# 3. Test fallback mechanisms
make fallback-validation

# 4. Generate summary
make validation-summary
```

## Integration with CI/CD

### GitHub Actions Integration

These scripts are integrated into GitHub Actions workflows:

**Workflow: Content Validation**
```yaml
# .github/workflows/content-validation.yml
- name: Template Structure Validation
  run: make template-structure
  
- name: Content Quality Checks  
  run: make content-quality
  
- name: Spell Check
  run: make spell-check
  
- name: Link Validation
  run: make link-check
```

**Workflow: Fallback Validation**
```yaml
# .github/workflows/fallback-validation.yml
- name: Fallback Validation
  run: make fallback-validation
  if: failure()  # Only run if primary validation fails
```

### Local CI/CD Simulation

```bash
# Simulate complete CI/CD pipeline
make ci-simulation

# This runs the same sequence as GitHub Actions:
# 1. Template structure validation
# 2. Content quality checks  
# 3. Markdown linting
# 4. Spell check
# 5. Link validation
# 6. Fallback validation (if needed)
```

### Status Reporting

All scripts provide standardized exit codes for CI/CD integration:
- `0` - Success
- `1` - Validation failures found
- `2` - Tool or configuration errors
- `3` - Critical system errors

## Error Handling and Logging

### Error Output Format

Scripts provide structured error output for easy parsing:

```json
{
  "script": "dictionary-maintenance.py",
  "status": "error",
  "message": "Dictionary validation failed",
  "details": {
    "file": ".cspell.json",
    "line": 15,
    "issue": "Duplicate entry: 'API'"
  },
  "suggestion": "Remove duplicate entry or merge with existing"
}
```

### Logging Levels

Scripts support different logging levels:
- `ERROR` - Critical issues that prevent execution
- `WARN` - Issues that don't prevent execution but should be addressed
- `INFO` - General information about script execution
- `DEBUG` - Detailed information for troubleshooting

### Log File Locations

- **Validation logs**: `docs/debug/logs_[timestamp]/`
- **Fallback logs**: `fallback-logs/`
- **Test results**: `test-results/`
- **Analytics data**: `analytics/`

## Performance Considerations

### Optimization Strategies

1. **Parallel Execution**: Independent validations run in parallel
2. **Caching**: Results cached to avoid redundant operations
3. **Selective Validation**: Only validate changed files when possible
4. **Early Exit**: Stop on critical failures to save time

### Performance Monitoring

```bash
# Monitor script performance
time make validate

# Generate performance report
make analytics

# Check resource usage
make validation-summary
```

## Security Considerations

### Safe Execution

- Scripts run with minimal required permissions
- No network access for security-sensitive operations
- Input validation for all user-provided data
- Sandboxed execution where possible

### Data Privacy

- No personal information collected or stored
- Analytics data anonymized
- Feedback data processed locally only
- No external service dependencies for core functionality

## Troubleshooting Common Issues

### Script Execution Failures

**Issue**: Permission denied
```bash
# Solution: Make scripts executable
chmod +x scripts/*.sh
make setup-dev
```

**Issue**: Module not found (Node.js)
```bash
# Solution: Install dependencies
npm install
make install
```

**Issue**: Python import errors
```bash
# Solution: Check Python version and path
python --version
which python
```

### Validation Failures

**Issue**: Spell check fails with unknown words
```bash
# Solution: Update dictionary
make dictionary-maintenance
```

**Issue**: Template validation fails
```bash
# Solution: Check template structure
make template-structure
node scripts/validate-template-structure.js [specific-template]
```

**Issue**: Link validation times out
```bash
# Solution: Use fallback validation
make fallback-validation
```

## Contributing to Scripts

### Adding New Scripts

1. **Choose appropriate language**: 
   - Python for data processing and analysis
   - Node.js for markdown and JSON processing
   - Bash for system operations and orchestration

2. **Follow naming conventions**:
   - Use descriptive names: `validate-template-structure.js`
   - Include purpose in filename: `test-error-reporting.js`

3. **Include proper documentation**:
   - Add usage comments at top of script
   - Include example usage
   - Document all command-line options

4. **Add to Makefile**:
   ```makefile
   new-script: ## Description of what the script does
   	@echo "Running new script..."
   	python scripts/new-script.py
   	@echo "✅ New script completed"
   ```

5. **Update documentation**:
   - Add to this README
   - Update Makefile targets documentation
   - Include in relevant troubleshooting guides

### Testing New Scripts

```bash
# Test script independently
python scripts/new-script.py --test

# Test integration with pipeline
make ci-simulation

# Test error handling
python scripts/new-script.py --invalid-input

# Test with different environments
docker run --rm -v $(pwd):/workspace node:18 make validate
```

## Advanced Usage

### Custom Configuration

Many scripts accept configuration files or environment variables:

```bash
# Custom spell check dictionary
CSPELL_CONFIG=custom-cspell.json make spell-check

# Custom validation rules
VALIDATION_CONFIG=strict-rules.json make validate

# Debug mode
DEBUG=1 make run-all-tests
```

### Batch Operations

```bash
# Validate specific file types
find . -name "*.md" -path "./examples/*" | xargs python scripts/validate-content.py

# Process multiple templates
for template in resources/templates/*/spec.md; do
  node scripts/validate-template-structure.js "$template"
done
```

### Integration with External Tools

Scripts can be integrated with external tools and services:

```bash
# Integration with pre-commit hooks
# .git/hooks/pre-commit
make quick-check || exit 1

# Integration with IDE
# VS Code tasks.json
{
  "label": "Validate Current File",
  "type": "shell", 
  "command": "make",
  "args": ["spell-check"]
}
```

For more details, see:
- [CI/CD Validation Fixes documentation](../docs/dictionary-maintenance-guide.md)
- [Makefile Targets Documentation](../docs/makefile-targets.md)
- [CI/CD Troubleshooting Guide](../docs/cicd-troubleshooting.md)