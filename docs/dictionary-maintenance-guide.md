# Spell Check Dictionary Maintenance Guide

This guide documents the process for maintaining the spell check dictionary (`.cspell.json`) to ensure consistent validation and prevent false positives in the CI/CD pipeline.

## Overview

The spell check dictionary contains technical terms, acronyms, and domain-specific vocabulary used throughout the Spec-Driven Development Blueprint repository. Proper maintenance ensures:

- Consistent spell checking across all content
- Reduced false positives in CI/CD validation
- Alphabetical organization for easy maintenance
- Prevention of duplicate entries

## Automated Maintenance Script

The `scripts/dictionary-maintenance.py` script provides automated tools for dictionary maintenance:

### Usage

```bash
# Suggest new terms based on content analysis
python scripts/dictionary-maintenance.py --suggest

# Validate current dictionary structure
python scripts/dictionary-maintenance.py --validate

# Add specific terms to the dictionary
python scripts/dictionary-maintenance.py --add "NewTerm" "AnotherTerm"

# Suggest terms with custom minimum frequency
python scripts/dictionary-maintenance.py --suggest --min-frequency 3
```

### Features

1. **Term Suggestion**: Analyzes markdown files to identify potential technical terms
2. **Duplicate Prevention**: Automatically prevents duplicate entries
3. **Structure Validation**: Checks for proper alphabetical ordering and valid entries
4. **Backup Creation**: Creates backups before making changes
5. **Pattern Recognition**: Uses regex patterns to identify technical terms

## Manual Maintenance Process

### Adding New Terms

1. **Identify Terms**: Use the suggestion script or identify terms during content review
2. **Verify Spelling**: Ensure terms use industry-standard spellings
3. **Check Duplicates**: Verify the term doesn't already exist
4. **Add to Dictionary**: Use the script or manually edit `.cspell.json`
5. **Maintain Order**: Keep terms in alphabetical order (case-insensitive)

### Dictionary Structure

The `.cspell.json` file follows this structure:

```json
{
  "version": "0.2",
  "language": "en",
  "words": [
    // Terms are organized alphabetically
    // Comments can be used for categorization
    "API",
    "backend",
    "frontend",
    "GitHub",
    "SDD"
  ],
  "flagWords": [],
  "ignorePaths": [
    "node_modules/**",
    ".git/**",
    "*.log",
    "*.lock",
    "docs/debug/**"
  ]
}
```

## Term Categories

The dictionary includes several categories of terms:

### SDD and Methodology Terms
- Core concepts: SDD, Spec-Driven, PRD, ChatPRD
- Process terms: traceability, implementability, operationalize

### AI Tools and Platforms
- Tools: Kiro, Copilot, Claude, Tabnine
- Platforms: GitHub, Replit, Ollama

### Technical Terms and Standards
- Web standards: API, JSON, YAML, WCAG
- Development: CI/CD, DevOps, Node.js, TypeScript
- Quality attributes: scalability, maintainability, observability

### Development Terms
- Code organization: frontend, backend, fullstack, codebase
- File formats: README, CONTRIBUTING, changelog
- Processes: refactoring, linting, versioning

## Best Practices

### Term Selection Criteria

1. **Frequency**: Terms should appear multiple times in the repository
2. **Technical Relevance**: Focus on technical and domain-specific terms
3. **Standard Spelling**: Use widely accepted industry spellings
4. **Avoid Overinclusion**: Don't add common English words or proper nouns unless necessary

### Maintenance Schedule

- **Weekly**: Run suggestion script during content updates
- **Monthly**: Validate dictionary structure and remove obsolete terms
- **Quarterly**: Review and reorganize categories if needed

### Quality Checks

Before adding terms:
1. Verify the term is spelled correctly
2. Check if it's already in the dictionary (including variations)
3. Ensure it's a legitimate technical term, not a typo
4. Consider if it's likely to be used in future content

## Integration with CI/CD

The dictionary maintenance process integrates with the CI/CD pipeline:

1. **Pre-commit**: Developers can run validation locally
2. **Pull Request**: Automated checks validate spelling
3. **Merge**: Dictionary updates are automatically tested
4. **Monitoring**: Regular analysis identifies new terms

## Troubleshooting

### Common Issues

**False Positives**: If legitimate terms are flagged as misspelled:
1. Run the suggestion script to identify the term
2. Verify correct spelling
3. Add to dictionary using the maintenance script

**Duplicate Entries**: If duplicates are detected:
1. Run validation script to identify duplicates
2. Remove duplicates manually or regenerate the sorted list
3. Commit the cleaned dictionary

**Alphabetical Order**: If terms are out of order:
1. Use the maintenance script to re-sort
2. Or manually sort within categories
3. Maintain case-insensitive alphabetical order

### Script Troubleshooting

**Permission Issues**:
```bash
chmod +x scripts/dictionary-maintenance.py
```

**Python Dependencies**:
The script uses only standard library modules, no additional dependencies required.

**File Access Issues**:
Ensure the script has read/write access to `.cspell.json` and can read markdown files.

## Contributing

When contributing new content:

1. Run spell check locally before submitting
2. If new technical terms are introduced, add them to the dictionary
3. Use the maintenance script to ensure proper formatting
4. Include dictionary updates in your pull request

## Examples

### Adding Terms from Content Review

```bash
# After reviewing new content, add identified terms
python scripts/dictionary-maintenance.py --add "Kubernetes" "microservices" "containerization"
```

### Regular Maintenance Check

```bash
# Weekly maintenance routine
python scripts/dictionary-maintenance.py --validate
python scripts/dictionary-maintenance.py --suggest --min-frequency 2
```

### Bulk Analysis

```bash
# Analyze all content for potential terms
python scripts/dictionary-maintenance.py --suggest --min-frequency 1 > potential-terms.txt
```

This systematic approach ensures the spell check dictionary remains accurate, comprehensive, and well-maintained as the repository evolves.