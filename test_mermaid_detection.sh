#!/bin/bash

# Test script to validate Mermaid detection logic

echo "Testing Mermaid detection logic..."

# Create a test file with Mermaid content
cat > test_decision_tree.md << 'EOF'
# Test Decision Tree

## Overview
This is a test decision tree.

## Decision Flow

```mermaid
graph TD
    A[Start] --> B{Question?}
    B -->|Yes| C[Action 1]
    B -->|No| D[Action 2]
    C --> E[End]
    D --> E
```

## Conclusion
Test complete.
EOF

echo "Created test file with Mermaid diagram"

# Test the extraction logic
echo "Testing Mermaid extraction..."
if grep -q '```mermaid' test_decision_tree.md; then
    echo "Mermaid diagram detected successfully"
else
    echo "Mermaid diagram detection failed"
fi

# Test extraction of Mermaid content
echo "Testing Mermaid content extraction..."
awk '/^```mermaid$/,/^```$/' test_decision_tree.md | sed '/```/d' > extracted_mermaid.mmd

if [ -s extracted_mermaid.mmd ]; then
    echo "Mermaid content extracted successfully"
    echo "Extracted content:"
    cat extracted_mermaid.mmd
else
    echo "Mermaid content extraction failed"
fi

# Clean up
rm -f test_decision_tree.md extracted_mermaid.mmd

echo "Test completed"