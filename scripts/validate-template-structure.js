#!/usr/bin/env node

/**
 * Template Structure Validation Script
 * 
 * Validates template consistency, required sections, and structure
 * across all templates in the resources/templates directory.
 */

const fs = require('fs');
const path = require('path');

// Configuration
const TEMPLATES_DIR = 'resources/templates';
const REQUIRED_BASE_TEMPLATES = ['spec.md', 'plan.md', 'tasks.md'];
const DOMAIN_TEMPLATES = ['api', 'backend', 'frontend', 'mobile'];

// Validation results
let results = {
  totalTemplates: 0,
  validTemplates: 0,
  errors: [],
  warnings: [],
  summary: {}
};

// Colors for console output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(level, message) {
  const timestamp = new Date().toISOString();
  const color = colors[level] || colors.reset;
  console.log(`${color}[${timestamp}] ${message}${colors.reset}`);
}

function logError(message) {
  log('red', `❌ ERROR: ${message}`);
  results.errors.push(message);
}

function logWarning(message) {
  log('yellow', `⚠️  WARNING: ${message}`);
  results.warnings.push(message);
}

function logSuccess(message) {
  log('green', `✅ ${message}`);
}

function logInfo(message) {
  log('blue', `ℹ️  ${message}`);
}

/**
 * Check if base templates exist and are valid
 */
function validateBaseTemplates() {
  logInfo('Validating base templates...');
  
  const baseDir = path.join(TEMPLATES_DIR, 'base');
  
  if (!fs.existsSync(baseDir)) {
    logError(`Base templates directory not found: ${baseDir}`);
    return false;
  }
  
  let allBaseTemplatesValid = true;
  
  for (const template of REQUIRED_BASE_TEMPLATES) {
    const templatePath = path.join(baseDir, template);
    
    if (!fs.existsSync(templatePath)) {
      logError(`Missing base template: ${templatePath}`);
      allBaseTemplatesValid = false;
      continue;
    }
    
    logSuccess(`Found base template: ${template}`);
    
    // Validate base template content
    if (!validateTemplateContent(templatePath, 'base')) {
      allBaseTemplatesValid = false;
    }
  }
  
  return allBaseTemplatesValid;
}

/**
 * Validate template content structure and requirements
 */
function validateTemplateContent(filePath, templateType) {
  logInfo(`Validating content: ${path.basename(filePath)}`);
  
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    let isValid = true;
    
    // Check for main heading
    if (!content.match(/^# /m)) {
      logWarning(`Missing main heading in: ${filePath}`);
      isValid = false;
    }
    
    // Check for placeholders [description]
    const placeholders = content.match(/\[.*?\]/g);
    if (!placeholders || placeholders.length === 0) {
      logWarning(`No placeholders found in: ${filePath}`);
    } else {
      logSuccess(`Found ${placeholders.length} placeholders in: ${path.basename(filePath)}`);
    }
    
    // Check for requirement references
    const requirementRefs = content.match(/_Requirements:.*?_/g);
    if (!requirementRefs || requirementRefs.length === 0) {
      logError(`Missing requirement references in: ${filePath}`);
      isValid = false;
    } else {
      logSuccess(`Found ${requirementRefs.length} requirement references in: ${path.basename(filePath)}`);
    }
    
    // Template-specific validations
    switch (templateType) {
      case 'spec':
        isValid = validateSpecTemplate(content, filePath) && isValid;
        break;
      case 'plan':
        isValid = validatePlanTemplate(content, filePath) && isValid;
        break;
      case 'tasks':
        isValid = validateTasksTemplate(content, filePath) && isValid;
        break;
    }
    
    results.totalTemplates++;
    if (isValid) {
      results.validTemplates++;
    }
    
    return isValid;
    
  } catch (error) {
    logError(`Failed to read template: ${filePath} - ${error.message}`);
    return false;
  }
}

/**
 * Validate spec template specific requirements
 */
function validateSpecTemplate(content, filePath) {
  let isValid = true;
  
  // Required sections for spec templates
  const requiredSections = [
    'User Story',
    'Acceptance Criteria',
    'Requirements'
  ];
  
  for (const section of requiredSections) {
    if (!content.includes(section)) {
      logWarning(`Missing '${section}' section in: ${filePath}`);
      isValid = false;
    }
  }
  
  // Check for EARS format (WHEN...THEN...SHALL)
  if (!content.match(/WHEN.*THEN.*SHALL/i)) {
    logWarning(`May not use EARS format in: ${filePath}`);
  }
  
  // Check for user story format
  if (!content.match(/\*\*As a\*\*.*\*\*I want\*\*.*\*\*So that\*\*/)) {
    logWarning(`May not follow user story format in: ${filePath}`);
  }
  
  return isValid;
}

/**
 * Validate plan template specific requirements
 */
function validatePlanTemplate(content, filePath) {
  let isValid = true;
  
  // Required sections for plan templates
  const requiredSections = [
    'Architecture',
    'Components',
    'Technical'
  ];
  
  for (const section of requiredSections) {
    if (!content.toLowerCase().includes(section.toLowerCase())) {
      logWarning(`Missing '${section}' section in: ${filePath}`);
      isValid = false;
    }
  }
  
  return isValid;
}

/**
 * Validate tasks template specific requirements
 */
function validateTasksTemplate(content, filePath) {
  let isValid = true;
  
  // Check for checkbox format
  const checkboxes = content.match(/- \[ \]/g);
  if (!checkboxes || checkboxes.length === 0) {
    logError(`No checkboxes found in tasks template: ${filePath}`);
    isValid = false;
  } else {
    logSuccess(`Found ${checkboxes.length} checkboxes in: ${path.basename(filePath)}`);
  }
  
  // Check for numbered tasks
  if (!content.match(/^- \[ \] \d+/m)) {
    logWarning(`Tasks may not be numbered in: ${filePath}`);
  }
  
  return isValid;
}

/**
 * Validate domain-specific templates
 */
function validateDomainTemplates() {
  logInfo('Validating domain-specific templates...');
  
  let allDomainsValid = true;
  
  for (const domain of DOMAIN_TEMPLATES) {
    const domainDir = path.join(TEMPLATES_DIR, domain);
    
    if (!fs.existsSync(domainDir)) {
      logWarning(`Domain directory not found: ${domainDir}`);
      continue;
    }
    
    logInfo(`Checking ${domain} templates...`);
    
    // Find all markdown files in domain directory
    const files = fs.readdirSync(domainDir).filter(file => file.endsWith('.md'));
    
    for (const file of files) {
      const filePath = path.join(domainDir, file);
      
      // Determine template type from filename
      let templateType = 'generic';
      if (file.includes('spec')) templateType = 'spec';
      else if (file.includes('plan')) templateType = 'plan';
      else if (file.includes('task')) templateType = 'tasks';
      
      if (!validateTemplateContent(filePath, templateType)) {
        allDomainsValid = false;
      }
    }
  }
  
  return allDomainsValid;
}

/**
 * Validate template metadata and naming conventions
 */
function validateTemplateMetadata() {
  logInfo('Validating template metadata...');
  
  const templateFiles = [];
  
  // Collect all template files
  function collectTemplates(dir) {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const itemPath = path.join(dir, item);
      const stat = fs.statSync(itemPath);
      
      if (stat.isDirectory()) {
        collectTemplates(itemPath);
      } else if (item.endsWith('.md')) {
        templateFiles.push(itemPath);
      }
    }
  }
  
  collectTemplates(TEMPLATES_DIR);
  
  for (const templatePath of templateFiles) {
    const basename = path.basename(templatePath, '.md');
    
    // Check kebab-case naming convention
    if (!basename.match(/^[a-z0-9]+(-[a-z0-9]+)*$/)) {
      logWarning(`Template may not follow kebab-case naming: ${templatePath}`);
    }
    
    // Check for README in template directory
    const templateDir = path.dirname(templatePath);
    const readmePath = path.join(templateDir, 'README.md');
    
    if (!fs.existsSync(readmePath)) {
      logWarning(`Missing README.md in: ${templateDir}`);
    }
  }
}

/**
 * Check template consistency across domains
 */
function validateTemplateConsistency() {
  logInfo('Validating template consistency across domains...');
  
  // Check that all domain templates have similar structure to base templates
  for (const domain of DOMAIN_TEMPLATES) {
    const domainDir = path.join(TEMPLATES_DIR, domain);
    
    if (!fs.existsSync(domainDir)) continue;
    
    const specPath = path.join(domainDir, 'spec.md');
    if (fs.existsSync(specPath)) {
      const content = fs.readFileSync(specPath, 'utf8');
      
      // Check for domain-specific sections that should be consistent
      const sections = content.match(/^## .+$/gm) || [];
      
      if (sections.length < 3) {
        logWarning(`${domain} spec template may have insufficient sections`);
      }
    }
  }
}

/**
 * Generate validation report
 */
function generateReport() {
  logInfo('Generating validation report...');
  
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      totalTemplates: results.totalTemplates,
      validTemplates: results.validTemplates,
      errorCount: results.errors.length,
      warningCount: results.warnings.length
    },
    errors: results.errors,
    warnings: results.warnings
  };
  
  // Write report to file
  const reportPath = 'template-validation-report.json';
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  logInfo(`Validation report written to: ${reportPath}`);
  
  return report;
}

/**
 * Main validation function
 */
function main() {
  logInfo('Starting template structure validation...');
  console.log('='.repeat(50));
  
  let overallValid = true;
  
  // Validate base templates
  if (!validateBaseTemplates()) {
    overallValid = false;
  }
  
  console.log('');
  
  // Validate domain templates
  if (!validateDomainTemplates()) {
    overallValid = false;
  }
  
  console.log('');
  
  // Validate metadata
  validateTemplateMetadata();
  
  console.log('');
  
  // Validate consistency
  validateTemplateConsistency();
  
  console.log('');
  
  // Generate report
  const report = generateReport();
  
  // Summary
  console.log('='.repeat(50));
  logInfo('Template Validation Summary');
  console.log(`Total templates processed: ${report.summary.totalTemplates}`);
  console.log(`Valid templates: ${report.summary.validTemplates}`);
  console.log(`Errors: ${report.summary.errorCount}`);
  console.log(`Warnings: ${report.summary.warningCount}`);
  
  if (report.summary.errorCount === 0) {
    logSuccess('Template validation completed successfully!');
    if (report.summary.warningCount > 0) {
      logWarning(`Consider addressing the ${report.summary.warningCount} warning(s) above`);
    }
    process.exit(0);
  } else {
    logError(`Template validation failed with ${report.summary.errorCount} error(s)`);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {
  validateBaseTemplates,
  validateTemplateContent,
  validateDomainTemplates,
  validateTemplateMetadata,
  validateTemplateConsistency,
  generateReport
};