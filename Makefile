# Spec-Driven Development Blueprint - Makefile
# 
# This Makefile provides convenient targets for all validation, testing,
# and maintenance scripts in the repository.

.PHONY: help install clean test validate lint spell-check link-check template-check \
        dictionary-maintenance analytics setup-dev run-all-tests \
        validate-examples validate-community fallback-validation \
        error-reporting template-structure decision-trees content-quality

# Default target
help: ## Show this help message
	@echo "Spec-Driven Development Blueprint - Available Commands"
	@echo "====================================================="
	@echo ""
	@echo "Setup and Installation:"
	@echo "  install              Install all dependencies"
	@echo "  setup-dev            Setup development environment"
	@echo "  clean                Clean generated files and caches"
	@echo ""
	@echo "Validation and Testing:"
	@echo "  validate             Run all validation checks"
	@echo "  test                 Run all tests"
	@echo "  run-all-tests        Comprehensive test suite"
	@echo "  validate-examples    Validate all examples"
	@echo "  validate-community   Validate community setup"
	@echo "  ci-simulation        Simulate CI/CD pipeline locally"
	@echo "  quick-check          Quick validation for development"
	@echo ""
	@echo "Maintenance and Analytics:"
	@echo "  dictionary-maintenance  Update spell check dictionary"
	@echo "  dictionary-validate     Validate dictionary structure"
	@echo "  analytics               Setup and run analytics"
	@echo "  feedback-analysis       Analyze community feedback"
	@echo "  generate-template       Generate new template"
	@echo ""
	@echo "Individual Validation Steps:"
	@echo "  template-check       Validate template structure"
	@echo "  template-structure   Comprehensive template validation"
	@echo "  spell-check          Run spell checking"
	@echo "  lint                 Run markdown linting"
	@echo "  link-check           Validate all links"
	@echo "  content-quality      Run content quality checks"
	@echo "  decision-trees       Validate decision tree syntax"
	@echo "  fallback-validation  Run fallback validation strategies"
	@echo "  error-reporting      Test error reporting system"
	@echo "  validation-summary   Generate validation summary"
	@echo ""
	@echo "Development Helpers:"
	@echo "  watch-templates      Watch templates for changes"
	@echo "  docs                 Generate documentation"
	@echo "  version              Show version information"

# Setup and Installation
install: ## Setup and Installation - Install all dependencies
	@echo "📦 Installing dependencies..."
	npm install
	@echo "✅ Dependencies installed successfully"

setup-dev: ## Setup and Installation - Setup development environment
	@echo "🔧 Setting up development environment..."
	npm install
	chmod +x scripts/*.sh
	chmod +x scripts/*.js
	@echo "✅ Development environment ready"

clean: ## Setup and Installation - Clean generated files and caches
	@echo "🧹 Cleaning up..."
	rm -rf node_modules/.cache
	rm -f *.log
	rm -f *-report.json
	rm -rf validation-logs/
	rm -rf fallback-logs/
	@echo "✅ Cleanup complete"

# Validation and Testing
validate: ## Validation and Testing - Run all validation checks
	@echo "🔍 Running comprehensive validation..."
	$(MAKE) template-check
	$(MAKE) spell-check
	$(MAKE) lint
	$(MAKE) link-check
	$(MAKE) content-quality
	@echo "✅ All validation checks completed"

test: ## Validation and Testing - Run all tests
	@echo "🧪 Running all tests..."
	python scripts/run-all-tests.py
	@echo "✅ All tests completed"

run-all-tests: ## Validation and Testing - Comprehensive test suite
	@echo "🚀 Running comprehensive test suite..."
	python scripts/run-all-tests.py
	node scripts/test-error-reporting.js
	node scripts/test-fallback-validation.js
	@echo "✅ Comprehensive testing completed"

validate-examples: ## Validation and Testing - Validate all examples
	@echo "📋 Validating examples..."
	python scripts/validate-examples.py
	@echo "✅ Examples validation completed"

validate-community: ## Validation and Testing - Validate community setup
	@echo "👥 Validating community setup..."
	python scripts/validate-community-setup.py
	@echo "✅ Community validation completed"

# Maintenance and Analytics
dictionary-maintenance: ## Maintenance and Analytics - Update spell check dictionary
	@echo "📚 Running dictionary maintenance..."
	python scripts/dictionary-maintenance.py --suggest
	@echo "✅ Dictionary maintenance completed"

dictionary-validate: ## Maintenance and Analytics - Validate dictionary structure
	@echo "📖 Validating dictionary..."
	python scripts/dictionary-maintenance.py --validate
	scripts/validate-dictionary.sh
	@echo "✅ Dictionary validation completed"

analytics: ## Maintenance and Analytics - Setup and run analytics
	@echo "📊 Setting up analytics..."
	python scripts/analytics-setup.py
	@echo "✅ Analytics setup completed"

feedback-analysis: ## Maintenance and Analytics - Analyze community feedback
	@echo "💬 Analyzing feedback..."
	python scripts/feedback-analysis.py
	@echo "✅ Feedback analysis completed"

# Individual Validation Steps
template-check: ## Individual Validation - Validate template structure
	@echo "🎯 Validating template structure..."
	node scripts/validate-template-structure.js
	@echo "✅ Template validation completed"

template-structure: ## Individual Validation - Comprehensive template structure validation
	@echo "🏗️  Running comprehensive template structure validation..."
	node scripts/validate-template-structure.js
	@echo "✅ Template structure validation completed"

spell-check: ## Individual Validation - Run spell checking
	@echo "📝 Running spell check..."
	npx cspell "**/*.md" --no-progress --show-context --show-suggestions
	@echo "✅ Spell check completed"

lint: ## Individual Validation - Run markdown linting
	@echo "🔍 Running markdown linting..."
	npx markdownlint-cli2 "**/*.md" "#node_modules"
	@echo "✅ Markdown linting completed"

link-check: ## Individual Validation - Validate all links
	@echo "🔗 Checking links..."
	find . -name "*.md" -not -path "./node_modules/*" | head -20 | \
	xargs -I {} npx markdown-link-check {} --config .markdown-link-check.json
	@echo "✅ Link validation completed"

content-quality: ## Individual Validation - Run content quality checks
	@echo "✨ Running content quality checks..."
	@echo "Checking file naming conventions..."
	@find . -name "*.md" -not -path "./node_modules/*" -not -path "./.git/*" | while read file; do \
		basename=$$(basename "$$file" .md); \
		if [[ ! "$$basename" =~ ^[a-z0-9]+(-[a-z0-9]+)*$$ ]] && [[ "$$basename" != "README" ]] && [[ "$$basename" != "CONTRIBUTING" ]] && [[ "$$basename" != "CODE_OF_CONDUCT" ]]; then \
			echo "⚠️  Warning: $$file may not follow kebab-case convention"; \
		fi; \
	done
	@echo "✅ Content quality checks completed"

decision-trees: ## Individual Validation - Validate decision tree syntax
	@echo "🌳 Validating decision trees..."
	find resources/decision-trees -name "*.md" -exec bash -c ' \
		file="$$1"; \
		echo "Checking: $$file"; \
		if grep -q "```mermaid" "$$file"; then \
			echo "✅ $$file contains Mermaid diagram"; \
		else \
			echo "⚠️  Warning: $$file may be missing Mermaid diagram"; \
		fi \
	' _ {} \;
	@echo "✅ Decision tree validation completed"

# Advanced Validation
fallback-validation: ## Individual Validation - Run fallback validation strategies
	@echo "🔄 Running fallback validation..."
	scripts/fallback-validation.sh
	node scripts/validation-orchestrator.js
	@echo "✅ Fallback validation completed"

error-reporting: ## Individual Validation - Test error reporting system
	@echo "📋 Testing error reporting..."
	node scripts/test-error-reporting.js
	node scripts/enhanced-error-reporter.js
	@echo "✅ Error reporting test completed"

validation-summary: ## Individual Validation - Generate validation summary
	@echo "📊 Generating validation summary..."
	scripts/validation-summary.sh
	@echo "✅ Validation summary generated"

# Template Generation and Maintenance
generate-template: ## Maintenance and Analytics - Generate new template
	@echo "🏗️  Generating new template..."
	@read -p "Enter template name: " name; \
	python scripts/generate-template.py --name "$$name"
	@echo "✅ Template generation completed"

validate-template-metadata: ## Individual Validation - Validate template metadata
	@echo "📋 Validating template metadata..."
	python scripts/validate-template-metadata.py
	@echo "✅ Template metadata validation completed"

# CI/CD Simulation
ci-simulation: ## Validation and Testing - Simulate CI/CD pipeline locally
	@echo "🚀 Simulating CI/CD pipeline..."
	@echo "Step 1: Template Structure Validation"
	$(MAKE) template-structure
	@echo ""
	@echo "Step 2: Content Quality Checks"
	$(MAKE) content-quality
	@echo ""
	@echo "Step 3: Markdown Linting"
	$(MAKE) lint
	@echo ""
	@echo "Step 4: Spell Check"
	$(MAKE) spell-check
	@echo ""
	@echo "Step 5: Link Validation"
	$(MAKE) link-check
	@echo ""
	@echo "Step 6: Fallback Validation"
	$(MAKE) fallback-validation
	@echo ""
	@echo "✅ CI/CD simulation completed successfully"

# Quick validation for development
quick-check: ## Validation and Testing - Quick validation for development
	@echo "⚡ Running quick validation checks..."
	$(MAKE) template-check
	$(MAKE) spell-check
	$(MAKE) lint
	@echo "✅ Quick validation completed"

# Development helpers
watch-templates: ## Setup and Installation - Watch templates for changes (requires entr)
	@echo "👀 Watching templates for changes..."
	@echo "Install 'entr' if not available: brew install entr (macOS) or apt-get install entr (Ubuntu)"
	find resources/templates -name "*.md" | entr -c make template-check

# Documentation
docs: ## Maintenance and Analytics - Generate documentation
	@echo "📚 Generating documentation..."
	@echo "Available Makefile targets:" > docs/makefile-targets.md
	@echo "=========================" >> docs/makefile-targets.md
	@echo "" >> docs/makefile-targets.md
	@$(MAKE) help | grep -E "^\s+[a-zA-Z_-]+\s+" >> docs/makefile-targets.md
	@echo "✅ Documentation generated in docs/makefile-targets.md"

# Version and info
version: ## Show version information
	@echo "Spec-Driven Development Blueprint"
	@echo "================================"
	@echo "Node.js version: $$(node --version)"
	@echo "npm version: $$(npm --version)"
	@echo "Python version: $$(python --version 2>&1)"
	@echo "Git version: $$(git --version)"
	@echo ""
	@echo "Repository status:"
	@git status --porcelain | wc -l | xargs -I {} echo "Modified files: {}"
	@git log -1 --format="Last commit: %h - %s (%cr)" 2>/dev/null || echo "No git repository"