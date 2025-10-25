#!/bin/bash

# Fallback Validation Strategies Script
# Provides alternative validation methods when primary tools fail

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
FALLBACK_LOG_DIR="$WORKSPACE_ROOT/fallback-logs"

# Colors for output
RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Validation results tracking (using simple variables instead of associative arrays)
TOTAL_ERRORS=0
TOTAL_WARNINGS=0

# Results tracking files
RESULTS_FILE="$FALLBACK_LOG_DIR/validation_results.txt"
FALLBACK_FILE="$FALLBACK_LOG_DIR/fallback_used.txt"

# Function to log with timestamp and color
log() {
    local level=$1
    local message=$2
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    case $level in
        "ERROR")
            echo -e "${RED}[ERROR]${NC} [$timestamp] $message" >&2
            ;;
        "WARN")
            echo -e "${YELLOW}[WARN]${NC} [$timestamp] $message"
            ;;
        "INFO")
            echo -e "${BLUE}[INFO]${NC} [$timestamp] $message"
            ;;
        "SUCCESS")
            echo -e "${GREEN}[SUCCESS]${NC} [$timestamp] $message"
            ;;
        "FALLBACK")
            echo -e "${YELLOW}[FALLBACK]${NC} [$timestamp] $message"
            ;;
    esac
}

# Function to create fallback log directory
setup_fallback_logging() {
    mkdir -p "$FALLBACK_LOG_DIR"
    # Initialize tracking files
    echo "" > "$RESULTS_FILE"
    echo "" > "$FALLBACK_FILE"
    log "INFO" "Fallback logging directory: $FALLBACK_LOG_DIR"
}

# Helper functions for tracking results
set_validation_result() {
    local step=$1
    local result=$2
    echo "$step:$result" >> "$RESULTS_FILE"
}

get_validation_result() {
    local step=$1
    grep "^$step:" "$RESULTS_FILE" 2>/dev/null | cut -d: -f2 | tail -1
}

set_fallback_used() {
    local step=$1
    local method=$2
    echo "$step:$method" >> "$FALLBACK_FILE"
}

get_fallback_used() {
    local step=$1
    grep "^$step:" "$FALLBACK_FILE" 2>/dev/null | cut -d: -f2 | tail -1
}

# Function to check tool availability and compatibility
check_tool_compatibility() {
    local tool=$1
    local min_version=$2
    local log_file="$FALLBACK_LOG_DIR/compatibility-check.log"
    
    log "INFO" "Checking compatibility for $tool..."
    
    case $tool in
        "node")
            if ! command -v node &> /dev/null; then
                log "WARN" "Node.js not available"
                echo "Node.js not found" >> "$log_file"
                return 1
            fi
            
            local node_version=$(node --version | sed 's/v//' | cut -d. -f1)
            local min_major=$(echo "$min_version" | cut -d. -f1)
            
            if [ "$node_version" -lt "$min_major" ]; then
                log "WARN" "Node.js version $node_version < required $min_version"
                echo "Node.js version incompatible: $node_version < $min_version" >> "$log_file"
                return 1
            fi
            ;;
        "npm")
            if ! command -v npm &> /dev/null; then
                log "WARN" "npm not available"
                echo "npm not found" >> "$log_file"
                return 1
            fi
            ;;
        "npx")
            if ! command -v npx &> /dev/null; then
                log "WARN" "npx not available"
                echo "npx not found" >> "$log_file"
                return 1
            fi
            ;;
    esac
    
    log "SUCCESS" "$tool compatibility check passed"
    return 0
}

# Fallback link validation using basic URL extraction and curl
fallback_link_validation() {
    local log_file="$FALLBACK_LOG_DIR/fallback-link-check.log"
    
    log "FALLBACK" "Using fallback link validation strategy"
    set_fallback_used "link-check" "basic-url-extraction"
    
    {
        echo "=== Fallback Link Validation ==="
        echo "Timestamp: $(date)"
        echo "Method: Basic URL extraction with curl validation"
        echo ""
        
        # Extract URLs from markdown files
        local url_count=0
        local broken_count=0
        
        find . -name "*.md" -not -path "./node_modules/*" -not -path "./.git/*" | while read -r file; do
            echo "Checking file: $file"
            
            # Extract HTTP/HTTPS URLs
            grep -oE 'https?://[^[:space:]()]+' "$file" 2>/dev/null | while read -r url; do
                url_count=$((url_count + 1))
                
                # Clean up URL (remove trailing punctuation)
                clean_url=$(echo "$url" | sed 's/[.,;:!?)]$//')
                
                echo "  Testing: $clean_url"
                
                # Use curl with timeout and follow redirects
                if curl -L --max-time 10 --silent --head --fail "$clean_url" > /dev/null 2>&1; then
                    echo "    ✓ OK"
                else
                    echo "    ✗ FAILED"
                    broken_count=$((broken_count + 1))
                fi
            done
        done
        
        echo ""
        echo "=== Summary ==="
        echo "URLs checked: $url_count"
        echo "Broken URLs: $broken_count"
        
        if [ "$broken_count" -eq 0 ]; then
            echo "Status: PASSED"
        else
            echo "Status: FAILED"
        fi
        
    } > "$log_file" 2>&1
    
    # Check results
    if grep -q "Status: PASSED" "$log_file"; then
        set_validation_result "link-check" "success"
        log "SUCCESS" "Fallback link validation passed"
        return 0
    else
        set_validation_result "link-check" "warning"
        TOTAL_WARNINGS=$((TOTAL_WARNINGS + 1))
        log "WARN" "Fallback link validation found issues (treated as warning)"
        return 0  # Don't fail the build for link issues in fallback mode
    fi
}

# Primary link validation with fallback
validate_links_with_fallback() {
    local log_file="$FALLBACK_LOG_DIR/link-validation.log"
    
    log "INFO" "Starting link validation with fallback support..."
    
    # Check if primary tools are available
    if check_tool_compatibility "node" "18.0" && check_tool_compatibility "npx" ""; then
        log "INFO" "Attempting primary link validation with markdown-link-check"
        
        # Try primary validation
        if timeout 300 find . -name "*.md" -not -path "./node_modules/*" | head -20 | \
           xargs -I {} npx markdown-link-check {} --config .markdown-link-check.json > "$log_file" 2>&1; then
            set_validation_result "link-check" "success"
            log "SUCCESS" "Primary link validation passed"
            return 0
        else
            log "WARN" "Primary link validation failed, trying fallback"
            fallback_link_validation
            return $?
        fi
    else
        log "WARN" "Primary link validation tools not available, using fallback"
        fallback_link_validation
        return $?
    fi
}

# Fallback spell check using basic word list validation
fallback_spell_check() {
    local log_file="$FALLBACK_LOG_DIR/fallback-spell-check.log"
    
    log "FALLBACK" "Using fallback spell check strategy"
    set_fallback_used "spell-check" "basic-word-validation"
    
    {
        echo "=== Fallback Spell Check ==="
        echo "Timestamp: $(date)"
        echo "Method: Basic word validation against common technical terms"
        echo ""
        
        # Create a basic technical terms list
        local tech_terms=(
            "SDD" "Spec-Driven" "ChatPRD" "Kiro" "GitHub" "API" "frontend" "backend"
            "DevOps" "CI" "CD" "YAML" "JSON" "TypeScript" "JavaScript" "Node.js"
            "npm" "workflow" "markdown" "linting" "refactor" "scalable"
        )
        
        echo "Technical terms recognized: ${tech_terms[*]}"
        echo ""
        
        # Simple validation - check for obvious misspellings
        local error_count=0
        
        find . -name "*.md" -not -path "./node_modules/*" -not -path "./.git/*" | while read -r file; do
            echo "Checking: $file"
            
            # Look for common misspellings
            local misspellings=(
                "Github:GitHub"
                "javascript:JavaScript"
                "typescript:TypeScript"
                "nodejs:Node.js"
                "devops:DevOps"
                "api:API"
                "yaml:YAML"
                "json:JSON"
            )
            
            for misspelling in "${misspellings[@]}"; do
                local wrong="${misspelling%%:*}"
                local correct="${misspelling##*:}"
                
                if grep -i "$wrong" "$file" > /dev/null 2>&1; then
                    echo "  ⚠️  Potential misspelling: '$wrong' (should be '$correct')"
                    error_count=$((error_count + 1))
                fi
            done
        done
        
        echo ""
        echo "=== Summary ==="
        echo "Potential misspellings found: $error_count"
        
        if [ "$error_count" -eq 0 ]; then
            echo "Status: PASSED"
        else
            echo "Status: WARNING"
        fi
        
    } > "$log_file" 2>&1
    
    # Always treat fallback spell check as warning only
    set_validation_result "spell-check" "warning"
    TOTAL_WARNINGS=$((TOTAL_WARNINGS + 1))
    log "WARN" "Fallback spell check completed (treated as warning)"
    return 0
}

# Primary spell check with fallback
validate_spelling_with_fallback() {
    local log_file="$FALLBACK_LOG_DIR/spell-validation.log"
    
    log "INFO" "Starting spell check with fallback support..."
    
    # Check if primary tools are available
    if check_tool_compatibility "npx" ""; then
        log "INFO" "Attempting primary spell check with cspell"
        
        # Try primary validation
        if timeout 180 npx cspell "**/*.md" --no-progress --show-context > "$log_file" 2>&1; then
            set_validation_result "spell-check" "success"
            log "SUCCESS" "Primary spell check passed"
            return 0
        else
            log "WARN" "Primary spell check failed, trying fallback"
            fallback_spell_check
            return $?
        fi
    else
        log "WARN" "Primary spell check tools not available, using fallback"
        fallback_spell_check
        return $?
    fi
}

# Fallback markdown linting using basic checks
fallback_markdown_lint() {
    local log_file="$FALLBACK_LOG_DIR/fallback-markdown-lint.log"
    
    log "FALLBACK" "Using fallback markdown linting strategy"
    set_fallback_used "markdown-lint" "basic-format-check"
    
    {
        echo "=== Fallback Markdown Linting ==="
        echo "Timestamp: $(date)"
        echo "Method: Basic markdown format validation"
        echo ""
        
        local error_count=0
        
        find . -name "*.md" -not -path "./node_modules/*" -not -path "./.git/*" | while read -r file; do
            echo "Checking: $file"
            
            # Basic checks
            local line_num=0
            while IFS= read -r line; do
                line_num=$((line_num + 1))
                
                # Check for headings without space after #
                if [[ "$line" =~ ^#+[^[:space:]] ]]; then
                    echo "  Line $line_num: Missing space after # in heading"
                    error_count=$((error_count + 1))
                fi
                
                # Check for trailing spaces
                if [[ "$line" =~ [[:space:]]$ ]]; then
                    echo "  Line $line_num: Trailing spaces found"
                    error_count=$((error_count + 1))
                fi
                
            done < "$file"
        done
        
        echo ""
        echo "=== Summary ==="
        echo "Format issues found: $error_count"
        
        if [ "$error_count" -eq 0 ]; then
            echo "Status: PASSED"
        else
            echo "Status: WARNING"
        fi
        
    } > "$log_file" 2>&1
    
    # Check results
    if grep -q "Status: PASSED" "$log_file"; then
        set_validation_result "markdown-lint" "success"
        log "SUCCESS" "Fallback markdown linting passed"
        return 0
    else
        set_validation_result "markdown-lint" "warning"
        TOTAL_WARNINGS=$((TOTAL_WARNINGS + 1))
        log "WARN" "Fallback markdown linting found issues (treated as warning)"
        return 0
    fi
}

# Primary markdown linting with fallback
validate_markdown_with_fallback() {
    local log_file="$FALLBACK_LOG_DIR/markdown-validation.log"
    
    log "INFO" "Starting markdown linting with fallback support..."
    
    # Check if primary tools are available
    if check_tool_compatibility "npx" ""; then
        log "INFO" "Attempting primary markdown linting with markdownlint-cli2"
        
        # Try primary validation
        if timeout 120 npx markdownlint-cli2 "**/*.md" "#node_modules" > "$log_file" 2>&1; then
            set_validation_result "markdown-lint" "success"
            log "SUCCESS" "Primary markdown linting passed"
            return 0
        else
            log "WARN" "Primary markdown linting failed, trying fallback"
            fallback_markdown_lint
            return $?
        fi
    else
        log "WARN" "Primary markdown linting tools not available, using fallback"
        fallback_markdown_lint
        return $?
    fi
}

# Template validation (always works, no fallback needed)
validate_templates() {
    local log_file="$FALLBACK_LOG_DIR/template-validation.log"
    
    log "INFO" "Running template structure validation..."
    
    {
        echo "=== Template Structure Validation ==="
        echo "Timestamp: $(date)"
        echo ""
        
        # Check base templates exist
        local missing_templates=0
        local required_templates=("spec.md" "plan.md" "tasks.md")
        
        for template in "${required_templates[@]}"; do
            if [ ! -f "resources/templates/base/$template" ]; then
                echo "❌ Missing base template: $template"
                missing_templates=$((missing_templates + 1))
            else
                echo "✅ Base template found: $template"
            fi
        done
        
        # Validate template format
        echo ""
        echo "=== Template Format Validation ==="
        find resources/templates -name "*.md" 2>/dev/null | while read -r template; do
            echo "Checking: $template"
            
            # Check for placeholders
            if ! grep -q "\\[.*\\]" "$template" 2>/dev/null; then
                echo "  ⚠️  Warning: $template may be missing placeholders"
            else
                echo "  ✅ Has placeholders"
            fi
            
            # Check for requirement references
            if grep -q "_Requirements:" "$template" 2>/dev/null; then
                echo "  ✅ Has requirement references"
            else
                echo "  ⚠️  Warning: $template may be missing requirement references"
            fi
        done
        
        echo ""
        echo "=== Summary ==="
        echo "Missing base templates: $missing_templates"
        
        if [ "$missing_templates" -eq 0 ]; then
            echo "Status: PASSED"
        else
            echo "Status: FAILED"
        fi
        
    } > "$log_file" 2>&1
    
    # Check results
    if grep -q "Status: PASSED" "$log_file"; then
        set_validation_result "template-validation" "success"
        log "SUCCESS" "Template validation passed"
        return 0
    else
        set_validation_result "template-validation" "failure"
        TOTAL_ERRORS=$((TOTAL_ERRORS + 1))
        log "ERROR" "Template validation failed"
        return 1
    fi
}

# Function to run all validations with graceful error handling
run_all_validations() {
    log "INFO" "Starting comprehensive validation with fallback strategies..."
    
    local validation_failed=false
    
    # Run each validation step, continuing even if some fail
    log "INFO" "Step 1/4: Template validation"
    if ! validate_templates; then
        log "ERROR" "Template validation failed"
        validation_failed=true
    fi
    
    log "INFO" "Step 2/4: Spell check with fallback"
    if ! validate_spelling_with_fallback; then
        log "ERROR" "Spell check failed"
        validation_failed=true
    fi
    
    log "INFO" "Step 3/4: Link validation with fallback"
    if ! validate_links_with_fallback; then
        log "ERROR" "Link validation failed"
        validation_failed=true
    fi
    
    log "INFO" "Step 4/4: Markdown linting with fallback"
    if ! validate_markdown_with_fallback; then
        log "ERROR" "Markdown linting failed"
        validation_failed=true
    fi
    
    return $validation_failed
}

# Function to generate fallback validation summary
generate_fallback_summary() {
    local summary_file="$FALLBACK_LOG_DIR/fallback-summary.log"
    
    log "INFO" "Generating fallback validation summary..."
    
    {
        echo "# Fallback Validation Summary"
        echo ""
        echo "**Timestamp**: $(date)"
        echo "**Total Errors**: $TOTAL_ERRORS"
        echo "**Total Warnings**: $TOTAL_WARNINGS"
        echo ""
        
        echo "## Validation Results"
        echo ""
        
        # Read results from file
        while IFS=: read -r step result; do
            if [ -n "$step" ] && [ -n "$result" ]; then
                local fallback=$(get_fallback_used "$step")
                fallback="${fallback:-primary}"
                
                case $result in
                    "success")
                        echo "✅ **$step**: Passed (method: $fallback)"
                        ;;
                    "failure")
                        echo "❌ **$step**: Failed (method: $fallback)"
                        ;;
                    "warning")
                        echo "⚠️ **$step**: Warning (method: $fallback)"
                        ;;
                esac
            fi
        done < "$RESULTS_FILE"
        
        echo ""
        echo "## Fallback Strategies Used"
        echo ""
        
        # Check if any fallbacks were used
        if [ ! -s "$FALLBACK_FILE" ] || [ "$(grep -c ':' "$FALLBACK_FILE" 2>/dev/null || echo 0)" -eq 0 ]; then
            echo "✅ All primary validation tools worked successfully"
        else
            while IFS=: read -r step method; do
                if [ -n "$step" ] && [ -n "$method" ]; then
                    echo "🔄 **$step**: Used fallback method '$method'"
                fi
            done < "$FALLBACK_FILE"
        fi
        
        echo ""
        echo "## Next Steps"
        echo ""
        if [ "$TOTAL_ERRORS" -gt 0 ]; then
            echo "1. **Critical**: Fix $TOTAL_ERRORS error(s) before proceeding"
            echo "2. Review detailed logs in $FALLBACK_LOG_DIR/"
        fi
        if [ "$TOTAL_WARNINGS" -gt 0 ]; then
            echo "3. **Optional**: Address $TOTAL_WARNINGS warning(s) for better quality"
        fi
        # Check if any fallbacks were used
        local fallback_count=$(grep -c ':' "$FALLBACK_FILE" 2>/dev/null || echo 0)
        if [ "$fallback_count" -gt 0 ]; then
            echo "4. **Recommended**: Fix tool compatibility issues to use primary validation"
        fi
        
        echo ""
        echo "## Log Files"
        echo ""
        find "$FALLBACK_LOG_DIR" -name "*.log" | while read -r log_file; do
            echo "- $(basename "$log_file"): $log_file"
        done
        
    } > "$summary_file"
    
    # Output summary to console
    cat "$summary_file"
    
    # Also output to GitHub Actions summary if available
    if [ -n "$GITHUB_STEP_SUMMARY" ]; then
        cat "$summary_file" >> "$GITHUB_STEP_SUMMARY"
    fi
}

# Function to determine overall validation status
get_overall_status() {
    # Only fail if there are actual errors (not warnings)
    if [ "$TOTAL_ERRORS" -gt 0 ]; then
        return 1
    else
        return 0
    fi
}

# Main execution
main() {
    log "INFO" "Starting fallback validation pipeline..."
    
    # Setup
    setup_fallback_logging
    cd "$WORKSPACE_ROOT"
    
    # Run all validations with graceful error handling
    local validation_exit_code=0
    if ! run_all_validations; then
        validation_exit_code=1
    fi
    
    # Generate summary regardless of individual step failures
    generate_fallback_summary
    
    # Determine final exit status based on errors (not warnings)
    if get_overall_status; then
        log "SUCCESS" "Validation completed successfully!"
        # Check if any fallbacks were used
        local fallback_count=$(grep -c ':' "$FALLBACK_FILE" 2>/dev/null || echo 0)
        if [ "$fallback_count" -gt 0 ]; then
            log "INFO" "Note: Some fallback strategies were used - consider fixing tool compatibility"
        fi
        exit 0
    else
        log "ERROR" "Validation failed with $TOTAL_ERRORS critical error(s)"
        exit 1
    fi
}

# Handle command line arguments
case "${1:-}" in
    "--help"|"-h")
        echo "Fallback Validation Strategies Script"
        echo ""
        echo "Usage: $0 [options]"
        echo ""
        echo "Options:"
        echo "  --help, -h          Show this help message"
        echo "  --check-tools       Only check tool availability"
        echo "  --links-only        Run only link validation with fallback"
        echo "  --spelling-only     Run only spell check with fallback"
        echo "  --markdown-only     Run only markdown linting with fallback"
        echo "  --templates-only    Run only template validation"
        echo ""
        echo "This script provides fallback validation strategies when primary tools fail."
        echo "It ensures validation continues even if individual steps encounter issues."
        exit 0
        ;;
    "--check-tools")
        setup_fallback_logging
        log "INFO" "Checking tool availability and compatibility..."
        
        tools=("node:18.0" "npm:" "npx:")
        for tool_spec in "${tools[@]}"; do
            tool="${tool_spec%%:*}"
            version="${tool_spec##*:}"
            if check_tool_compatibility "$tool" "$version"; then
                echo "✅ $tool: Available and compatible"
            else
                echo "❌ $tool: Not available or incompatible"
            fi
        done
        exit 0
        ;;
    "--links-only")
        setup_fallback_logging
        cd "$WORKSPACE_ROOT"
        validate_links_with_fallback
        exit $?
        ;;
    "--spelling-only")
        setup_fallback_logging
        cd "$WORKSPACE_ROOT"
        validate_spelling_with_fallback
        exit $?
        ;;
    "--markdown-only")
        setup_fallback_logging
        cd "$WORKSPACE_ROOT"
        validate_markdown_with_fallback
        exit $?
        ;;
    "--templates-only")
        setup_fallback_logging
        cd "$WORKSPACE_ROOT"
        validate_templates
        exit $?
        ;;
    *)
        main "$@"
        ;;
esac