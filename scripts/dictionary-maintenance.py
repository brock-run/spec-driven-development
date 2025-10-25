#!/usr/bin/env python3
"""
Automated Dictionary Maintenance Script

This script analyzes markdown files to suggest new technical terms for the spell check dictionary,
validates against duplicates, and provides maintenance utilities for .cspell.json.

Requirements addressed:
- 1.3: Maintain alphabetical order in dictionary
- 1.4: Use most common industry standard spellings
"""

import json
import re
import os
import sys
from pathlib import Path
from collections import Counter
from typing import Set, List, Dict, Tuple

class DictionaryMaintainer:
    def __init__(self, cspell_path: str = ".cspell.json"):
        self.cspell_path = cspell_path
        self.current_words = set()
        self.load_current_dictionary()
        
        # Common technical term patterns
        self.tech_patterns = [
            r'\b[A-Z]{2,}\b',  # Acronyms (API, SDD, etc.)
            r'\b[A-Z][a-z]+[A-Z][a-zA-Z]*\b',  # CamelCase (GitHub, JavaScript)
            r'\b[a-z]+[A-Z][a-zA-Z]*\b',  # camelCase (frontend, backend)
            r'\b[a-z]+-[a-z]+(?:-[a-z]+)*\b',  # kebab-case
            r'\b[a-z]+_[a-z]+(?:_[a-z]+)*\b',  # snake_case
            r'\b\w*[Tt]ech\w*\b',  # Tech-related words
            r'\b\w*[Aa]pi\w*\b',   # API-related words
            r'\b\w*[Dd]ev\w*\b',   # Dev-related words
        ]
        
        # Common false positives to ignore
        self.ignore_patterns = [
            r'^\d+$',  # Pure numbers
            r'^[a-z]$',  # Single letters
            r'^\w{1,2}$',  # Very short words
            r'^https?://',  # URLs
            r'^\[.*\]$',  # Markdown links
            r'^`.*`$',  # Code snippets
        ]

    def load_current_dictionary(self):
        """Load existing dictionary words"""
        try:
            with open(self.cspell_path, 'r') as f:
                content = f.read()
                # Remove JSON comments (lines starting with //)
                lines = content.split('\n')
                cleaned_lines = []
                for line in lines:
                    # Remove inline comments but preserve strings
                    if '//' in line and not line.strip().startswith('"'):
                        # Find // that's not inside a string
                        in_string = False
                        escape_next = False
                        comment_pos = -1
                        for i, char in enumerate(line):
                            if escape_next:
                                escape_next = False
                                continue
                            if char == '\\':
                                escape_next = True
                                continue
                            if char == '"':
                                in_string = not in_string
                            elif not in_string and char == '/' and i + 1 < len(line) and line[i + 1] == '/':
                                comment_pos = i
                                break
                        if comment_pos >= 0:
                            line = line[:comment_pos].rstrip()
                    cleaned_lines.append(line)
                
                cleaned_content = '\n'.join(cleaned_lines)
                data = json.loads(cleaned_content)
                self.current_words = set(data.get('words', []))
        except FileNotFoundError:
            print(f"Warning: {self.cspell_path} not found. Starting with empty dictionary.")
            self.current_words = set()
        except json.JSONDecodeError as e:
            print(f"Error parsing {self.cspell_path}: {e}")
            self.current_words = set()

    def extract_potential_terms(self, text: str) -> Set[str]:
        """Extract potential technical terms from text"""
        potential_terms = set()
        
        # Remove code blocks and inline code
        text = re.sub(r'```[\s\S]*?```', '', text)
        text = re.sub(r'`[^`]*`', '', text)
        
        # Remove markdown links
        text = re.sub(r'\[.*?\]\(.*?\)', '', text)
        
        # Remove URLs
        text = re.sub(r'https?://[^\s)]+', '', text)
        
        # Apply technical term patterns
        for pattern in self.tech_patterns:
            matches = re.findall(pattern, text)
            potential_terms.update(matches)
        
        # Filter out false positives
        filtered_terms = set()
        for term in potential_terms:
            if not any(re.match(ignore_pattern, term) for ignore_pattern in self.ignore_patterns):
                if len(term) > 2:  # Minimum length check
                    filtered_terms.add(term)
        
        return filtered_terms

    def analyze_files(self, directory: str = ".") -> Dict[str, int]:
        """Analyze markdown files for potential dictionary terms"""
        term_frequency = Counter()
        
        for md_file in Path(directory).rglob("*.md"):
            # Skip certain directories
            if any(skip in str(md_file) for skip in ['node_modules', '.git', 'docs/debug']):
                continue
                
            try:
                with open(md_file, 'r', encoding='utf-8') as f:
                    content = f.read()
                    terms = self.extract_potential_terms(content)
                    term_frequency.update(terms)
            except Exception as e:
                print(f"Warning: Could not read {md_file}: {e}")
        
        return dict(term_frequency)

    def suggest_new_terms(self, min_frequency: int = 2) -> List[Tuple[str, int]]:
        """Suggest new terms that aren't in the current dictionary"""
        all_terms = self.analyze_files()
        
        # Filter out existing terms and low-frequency terms
        suggestions = []
        for term, frequency in all_terms.items():
            if term not in self.current_words and frequency >= min_frequency:
                suggestions.append((term, frequency))
        
        # Sort by frequency (descending) then alphabetically
        suggestions.sort(key=lambda x: (-x[1], x[0].lower()))
        
        return suggestions

    def validate_dictionary_structure(self) -> List[str]:
        """Validate current dictionary for issues"""
        issues = []
        
        try:
            with open(self.cspell_path, 'r') as f:
                content = f.read()
                # Remove JSON comments for parsing
                lines = content.split('\n')
                cleaned_lines = []
                for line in lines:
                    if '//' in line and not line.strip().startswith('"'):
                        # Find // that's not inside a string
                        in_string = False
                        escape_next = False
                        comment_pos = -1
                        for i, char in enumerate(line):
                            if escape_next:
                                escape_next = False
                                continue
                            if char == '\\':
                                escape_next = True
                                continue
                            if char == '"':
                                in_string = not in_string
                            elif not in_string and char == '/' and i + 1 < len(line) and line[i + 1] == '/':
                                comment_pos = i
                                break
                        if comment_pos >= 0:
                            line = line[:comment_pos].rstrip()
                    cleaned_lines.append(line)
                
                cleaned_content = '\n'.join(cleaned_lines)
                data = json.loads(cleaned_content)
                words = data.get('words', [])
                
                # Check for duplicates
                word_counts = Counter(words)
                duplicates = [word for word, count in word_counts.items() if count > 1]
                if duplicates:
                    issues.append(f"Duplicate entries found: {', '.join(duplicates)}")
                
                # Check alphabetical order within categories
                # Note: This is a simplified check - full categorization would be more complex
                if words != sorted(words, key=str.lower):
                    issues.append("Words are not in alphabetical order")
                
                # Check for empty or invalid entries
                invalid_entries = [word for word in words if not word or not isinstance(word, str)]
                if invalid_entries:
                    issues.append(f"Invalid entries found: {invalid_entries}")
                    
        except Exception as e:
            issues.append(f"Error reading dictionary: {e}")
        
        return issues

    def add_terms_to_dictionary(self, terms: List[str], backup: bool = True) -> bool:
        """Add new terms to dictionary while maintaining structure"""
        try:
            # Create backup if requested
            if backup and os.path.exists(self.cspell_path):
                backup_path = f"{self.cspell_path}.backup"
                with open(self.cspell_path, 'r') as src, open(backup_path, 'w') as dst:
                    dst.write(src.read())
                print(f"Backup created: {backup_path}")
            
            # Load current dictionary (handling comments)
            with open(self.cspell_path, 'r') as f:
                original_content = f.read()
                # Remove JSON comments for parsing
                lines = original_content.split('\n')
                cleaned_lines = []
                for line in lines:
                    if '//' in line and not line.strip().startswith('"'):
                        # Find // that's not inside a string
                        in_string = False
                        escape_next = False
                        comment_pos = -1
                        for i, char in enumerate(line):
                            if escape_next:
                                escape_next = False
                                continue
                            if char == '\\':
                                escape_next = True
                                continue
                            if char == '"':
                                in_string = not in_string
                            elif not in_string and char == '/' and i + 1 < len(line) and line[i + 1] == '/':
                                comment_pos = i
                                break
                        if comment_pos >= 0:
                            line = line[:comment_pos].rstrip()
                    cleaned_lines.append(line)
                
                cleaned_content = '\n'.join(cleaned_lines)
                data = json.loads(cleaned_content)
            
            # Add new terms and remove duplicates
            current_words = set(data.get('words', []))
            new_words = current_words.union(set(terms))
            
            # Sort alphabetically (case-insensitive)
            sorted_words = sorted(new_words, key=str.lower)
            
            # Update dictionary
            data['words'] = sorted_words
            
            # Write back to file with proper formatting (preserve original structure)
            # For now, write clean JSON - comments can be added manually if needed
            with open(self.cspell_path, 'w') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            
            added_count = len(new_words) - len(current_words)
            print(f"Successfully added {added_count} new terms to dictionary")
            return True
            
        except Exception as e:
            print(f"Error updating dictionary: {e}")
            return False

def main():
    """Main CLI interface"""
    import argparse
    
    parser = argparse.ArgumentParser(description="Automated Dictionary Maintenance")
    parser.add_argument('--suggest', action='store_true', 
                       help='Suggest new terms for the dictionary')
    parser.add_argument('--validate', action='store_true',
                       help='Validate current dictionary structure')
    parser.add_argument('--add', nargs='+', metavar='TERM',
                       help='Add specific terms to dictionary')
    parser.add_argument('--min-frequency', type=int, default=2,
                       help='Minimum frequency for term suggestions (default: 2)')
    parser.add_argument('--dictionary', default='.cspell.json',
                       help='Path to cspell dictionary file')
    
    args = parser.parse_args()
    
    maintainer = DictionaryMaintainer(args.dictionary)
    
    if args.validate:
        print("Validating dictionary structure...")
        issues = maintainer.validate_dictionary_structure()
        if issues:
            print("Issues found:")
            for issue in issues:
                print(f"  - {issue}")
        else:
            print("Dictionary structure is valid!")
    
    if args.suggest:
        print(f"Analyzing files for potential dictionary terms (min frequency: {args.min_frequency})...")
        suggestions = maintainer.suggest_new_terms(args.min_frequency)
        
        if suggestions:
            print(f"\nSuggested terms ({len(suggestions)} found):")
            for term, frequency in suggestions[:20]:  # Show top 20
                print(f"  {term} (appears {frequency} times)")
            
            if len(suggestions) > 20:
                print(f"  ... and {len(suggestions) - 20} more")
        else:
            print("No new terms suggested.")
    
    if args.add:
        print(f"Adding terms to dictionary: {', '.join(args.add)}")
        success = maintainer.add_terms_to_dictionary(args.add)
        if success:
            print("Terms added successfully!")
        else:
            print("Failed to add terms.")

if __name__ == "__main__":
    main()