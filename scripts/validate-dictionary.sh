#!/bin/bash
#
# Dictionary Validation Script for CI/CD Pipeline
#
# This script validates the spell check dictionary structure and suggests maintenance actions.
# It's designed to be run as part of the CI/CD pipeline to ensure dictionary quality.
#
# Requirements addressed:
# - 1.3: Maintain alphabetical order in dictionary
# - 1.4: Use most common industry standard spellings
#

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
DICTIONARY_PATH="$PROJECT_ROOT/.cspell.json"

echo "🔍 Validating spell check dictionary..."

# Check if dictionary exists
if [ ! -f "$DICTIONARY_PATH" ]; then
    echo "❌ Error: Dictionary file not found at $DICTIONARY_PATH"
    exit 1
fi

# Run validation using the Python script
cd "$PROJECT_ROOT"

echo "📋 Running dictionary structure validation..."
if python scripts/dictionary-maintenance.py --validate; then
    echo "✅ Dictionary structure validation passed"
else
    echo "❌ Dictionary structure validation failed"
    echo "💡 Run 'python scripts/dictionary-maintenance.py --validate' for details"
    exit 1
fi

echo "🔍 Checking for potential new terms..."
SUGGESTIONS=$(python scripts/dictionary-maintenance.py --suggest --min-frequency 3 2>/dev/null | grep "appears" | wc -l)

if [ "$SUGGESTIONS" -gt 0 ]; then
    echo "💡 Found $SUGGESTIONS potential new terms for the dictionary"
    echo "   Run 'python scripts/dictionary-maintenance.py --suggest' to see suggestions"
    echo "   Consider adding frequently used technical terms to improve spell checking"
else
    echo "✅ No new terms suggested at current frequency threshold"
fi

echo "✅ Dictionary validation completed successfully"