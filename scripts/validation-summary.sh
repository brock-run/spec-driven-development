#!/bin/bash

# Enhanced Validation Summary Script
# Provides detailed error reporting with actionable suggestions

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
REPORTER_SCRIPT="$SCRIPT_DIR/enhanced-error-reporter.js"

# Colors for output
RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Validation results tracking
declare -A VALIDATION_RESULTS
declare -A VALIDATION_LOGS
TOTAL_ERRORS=0
TOTAL_WARNINGS=0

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
    esac
}

# Function to check if Node.js and npm are available
check_dependencies() {
    log "INFO" "Checking dependencies..."
    
    if ! command -v node &> /dev/null; then
        log "ERROR" "Node.js is not installed or not in PATH"
        return 1
    fi
    
    if ! command -v npm &> /dev/null; then
        log "ERROR" "npm is not installed or not in PATH"
        return 1
    fi
    
    local node_version=$(node --version | sed 's/v//')
    log "INFO" "Node.js version: $node_version"
    
    return 0
}

# Function to run validation step with enhanced error capture
run_validation_step() {
    local step_name=$1
    local step_command=$2
    local log_file="$WORKSPACE_ROOT/validation-${step_name}.log"
    
    log "INFO" "Running validation step: $step_name"
    
    # Create log directory if it doesn't exist
    mkdir -p "$(dirname "$log_file")"
    
    # Run the validation command and capture output
    if eval "$step_command" > "$log_file" 2>&1; then
        VALIDATION_RESULTS[$step_name]="success"
        log "SUCCESS" "$step_name validation passed"
    else
        VALIDATION_RESULTS[$step_name]="failure"
        log "ERROR" "$step_name validation failed"
        
        # Show last few lines of error for immediate feedback
        echo -e "\n${RED}Last 10 lines of error output:${NC}"
        tail -n 10 "$log_file" | sed 's/^/  /'
    fi
    
    VALIDATION_LOGS[$step_name]="$log_file"
}

# Function to run spell check with enhanced error reporting
run_spell_check() {
    log "INFO" "Running enhanced spell check..."
    
    # Ensure cspell is available
    if ! command -v npx &> /dev/null; then
        log "ERROR" "npx not available for running cspell"
        return 1
    fi
    
    local spell_log="$WORKSPACE_ROOT/validation-spell-check.log"
    
    # Run spell check with detailed output
    if npx cspell "**/*.md" --no-progress --show-context --show-suggestions > "$spell_log" 2>&1; then
        VALIDATION_RESULTS["spell-check"]="success"
        log "SUCCESS" "Spell check passed"
    else
        VALIDATION_RESULTS["spell-check"]="failure"
        log "ERROR" "Spell check failed"
        
        # Count spelling errors for summary
        local error_count=$(grep -c "Unknown word" "$spell_log" 2>/dev/null || echo "0")
        TOTAL_ERRORS=$((TOTAL_ERRORS + error_count))
        
        # Show sample errors
        echo -e "\n${RED}Sample spelling errors:${NC}"
        grep "Unknown word" "$spell_log" | head -5 | sed 's/^/  /'
        
        if [ "$error_count" -gt 5 ]; then
            echo "  ... and $((error_count - 5)) more spelling errors"
        fi
    fi
    
    VALIDATION_LOGS["spell-check"]="$spell_log"
}

# Function to run link validation with compatibility handling
run_link_validation() {
    log "INFO" "Running enhanced link validation..."
    
    local link_log="$WORKSPACE_ROOT/validation-link-check.log"
    
    # Check Node.js version compatibility
    local node_version=$(node --version | sed 's/v//' | cut -d. -f1)
    
    if [ "$node_version" -lt 20 ]; then
        log "WARN" "Node.js version $node_version may have compatibility issues with markdown-link-check"
        log "INFO" "Using fallback link validation approach"
        
        # Fallback: simple URL extraction and basic validation
        {
            echo "=== Fallback Link Validation ==="
            find . -name "*.md" -not -path "./node_modules/*" -exec grep -H "http[s]*://" {} \; | head -20
            echo "=== Note: Limited validation due to Node.js compatibility ==="
        } > "$link_log"
        
        VALIDATION_RESULTS["link-check"]="warning"
        TOTAL_WARNINGS=$((TOTAL_WARNINGS + 1))
    else
        # Full link validation
        if find . -name "*.md" -not -path "./node_modules/*" | head -20 | \
           xargs -I {} npx markdown-link-check {} --config .markdown-link-check.json > "$link_log" 2>&1; then
            VALIDATION_RESULTS["link-check"]="success"
            log "SUCCESS" "Link validation passed"
        else
            VALIDATION_RESULTS["link-check"]="failure"
            log "ERROR" "Link validation failed"
            
            # Count broken links
            local broken_count=$(grep -c "✖" "$link_log" 2>/dev/null || echo "0")
            TOTAL_ERRORS=$((TOTAL_ERRORS + broken_count))
            
            # Show sample broken links
            echo -e "\n${RED}Sample broken links:${NC}"
            grep "✖" "$link_log" | head -3 | sed 's/^/  /'
        fi
    fi
    
    VALIDATION_LOGS["link-check"]="$link_log"
}

# Function to run markdown linting with detailed error reporting
run_markdown_lint() {
    log "INFO" "Running enhanced markdown linting..."
    
    local lint_log="$WORKSPACE_ROOT/validation-markdown-lint.log"
    
    if npx markdownlint-cli2 "**/*.md" "#node_modules" > "$lint_log" 2>&1; then
        VALIDATION_RESULTS["markdown-lint"]="success"
        log "SUCCESS" "Markdown linting passed"
    else
        VALIDATION_RESULTS["markdown-lint"]="failure"
        log "ERROR" "Markdown linting failed"
        
        # Count linting errors
        local lint_errors=$(grep -c ":" "$lint_log" 2>/dev/null || echo "0")
        TOTAL_ERRORS=$((TOTAL_ERRORS + lint_errors))
        
        # Show sample errors with file locations
        echo -e "\n${RED}Sample markdown linting errors:${NC}"
        head -10 "$lint_log" | sed 's/^/  /'
    fi
    
    VALIDATION_LOGS["markdown-lint"]="$lint_log"
}

# Function to run template validation
run_template_validation() {
    log "INFO" "Running template structure validation..."
    
    local template_log="$WORKSPACE_ROOT/validation-template-structure.log"
    
    {
        echo "=== Template Structure Validation ==="
        
        # Check base templates exist
        local missing_templates=0
        for template in "spec.md" "plan.md" "tasks.md"; do
            if [ ! -f "resources/templates/base/$template" ]; then
                echo "ERROR: Missing base template: $template"
                missing_templates=$((missing_templates + 1))
            else
                echo "✓ Base template found: $template"
            fi
        done
        
        # Validate template format
        echo -e "\n=== Template Format Validation ==="
        find resources/templates -name "*.md" | while read -r template; do
            echo "Checking: $template"
            
            # Check for placeholders
            if ! grep -q "\\[.*\\]" "$template"; then
                echo "  WARNING: $template may be missing placeholders"
                TOTAL_WARNINGS=$((TOTAL_WARNINGS + 1))
            else
                echo "  ✓ Has placeholders"
            fi
            
            # Check for requirement references
            if grep -q "_Requirements:" "$template"; then
                echo "  ✓ Has requirement references"
            else
                echo "  WARNING: $template may be missing requirement references"
                TOTAL_WARNINGS=$((TOTAL_WARNINGS + 1))
            fi
        done
        
        if [ "$missing_templates" -eq 0 ]; then
            echo -e "\n✓ All base templates found"
        else
            echo -e "\n✗ $missing_templates base templates missing"
        fi
        
    } > "$template_log" 2>&1
    
    if [ "$missing_templates" -eq 0 ]; then
        VALIDATION_RESULTS["template-validation"]="success"
        log "SUCCESS" "Template validation passed"
    else
        VALIDATION_RESULTS["template-validation"]="failure"
        log "ERROR" "Template validation failed"
        TOTAL_ERRORS=$((TOTAL_ERRORS + missing_templates))
    fi
    
    VALIDATION_LOGS["template-validation"]="$template_log"
}

# Function to generate enhanced summary report
generate_enhanced_summary() {
    log "INFO" "Generating enhanced validation summary..."
    
    # Collect all log files
    local log_files=()
    for step in "${!VALIDATION_LOGS[@]}"; do
        if [ -f "${VALIDATION_LOGS[$step]}" ]; then
            log_files+=("${VALIDATION_LOGS[$step]}")
        fi
    done
    
    # Use enhanced error reporter if available
    if [ -f "$REPORTER_SCRIPT" ] && command -v node &> /dev/null; then
        log "INFO" "Using enhanced error reporter for detailed analysis"
        
        # Generate GitHub Actions summary
        if [ -n "$GITHUB_STEP_SUMMARY" ]; then
            node "$REPORTER_SCRIPT" --format=github "${log_files[@]}" >> "$GITHUB_STEP_SUMMARY"
        else
            node "$REPORTER_SCRIPT" --format=github "${log_files[@]}"
        fi
        
        # Also generate JSON report for potential future use
        node "$REPORTER_SCRIPT" --format=json "${log_files[@]}" > "$WORKSPACE_ROOT/validation-report.json"
        
    else
        log "WARN" "Enhanced error reporter not available, using basic summary"
        generate_basic_summary
    fi
}

# Function to generate basic summary (fallback)
generate_basic_summary() {
    echo "## Validation Summary"
    echo ""
    echo "**Total Errors**: $TOTAL_ERRORS"
    echo "**Total Warnings**: $TOTAL_WARNINGS"
    echo ""
    
    echo "### Results by Step"
    echo ""
    for step in "${!VALIDATION_RESULTS[@]}"; do
        local result="${VALIDATION_RESULTS[$step]}"
        case $result in
            "success")
                echo "✅ **$step**: Passed"
                ;;
            "failure")
                echo "❌ **$step**: Failed"
                ;;
            "warning")
                echo "⚠️ **$step**: Warning"
                ;;
        esac
    done
    
    echo ""
    echo "### Next Steps"
    echo ""
    if [ "$TOTAL_ERRORS" -gt 0 ]; then
        echo "1. Review error details in the job logs above"
        echo "2. Fix critical errors before proceeding"
        echo "3. Check specific file locations mentioned in errors"
    fi
    if [ "$TOTAL_WARNINGS" -gt 0 ]; then
        echo "4. Consider addressing warnings to improve quality"
    fi
    echo "5. Re-run validation after making fixes"
}

# Function to determine overall validation status
get_overall_status() {
    local has_failures=false
    
    for step in "${!VALIDATION_RESULTS[@]}"; do
        if [ "${VALIDATION_RESULTS[$step]}" = "failure" ]; then
            has_failures=true
            break
        fi
    done
    
    if [ "$has_failures" = true ]; then
        return 1
    else
        return 0
    fi
}

# Main execution
main() {
    log "INFO" "Starting enhanced validation pipeline..."
    
    # Change to workspace root
    cd "$WORKSPACE_ROOT"
    
    # Check dependencies
    if ! check_dependencies; then
        log "ERROR" "Dependency check failed"
        exit 1
    fi
    
    # Run validation steps
    run_spell_check
    run_link_validation
    run_markdown_lint
    run_template_validation
    
    # Generate enhanced summary
    generate_enhanced_summary
    
    # Determine exit status
    if get_overall_status; then
        log "SUCCESS" "All validation checks passed!"
        exit 0
    else
        log "ERROR" "Some validation checks failed"
        exit 1
    fi
}

# Handle command line arguments
case "${1:-}" in
    "--help"|"-h")
        echo "Enhanced Validation Summary Script"
        echo ""
        echo "Usage: $0 [options]"
        echo ""
        echo "Options:"
        echo "  --help, -h     Show this help message"
        echo "  --check-deps   Only check dependencies"
        echo ""
        echo "This script runs comprehensive validation with enhanced error reporting."
        exit 0
        ;;
    "--check-deps")
        check_dependencies
        exit $?
        ;;
    *)
        main "$@"
        ;;
esac