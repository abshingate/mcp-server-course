# Module 5: Prompts

## Learning Objectives

By the end of this module, you will:
- Understand what prompts are and when to use them
- Create prompt templates with variables
- Implement dynamic prompt generation
- Handle prompt arguments and validation
- Design effective prompts for AI assistants

## What are Prompts?

Prompts are pre-defined message templates that can be customized with variables. They help AI assistants understand context and provide consistent, high-quality responses.

**Use Prompts When:**
- Providing context for specific tasks
- Standardizing common interactions
- Guiding AI behavior
- Sharing best practices
- Creating reusable conversation starters

**Prompts vs Tools vs Resources:**
- **Prompts**: Template messages for AI context
- **Tools**: Functions that perform actions
- **Resources**: Data sources to read/write

## Basic Prompt Implementation

### 1. List Prompts

Tell the client what prompts are available:

```typescript
import { ListPromptsRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(ListPromptsRequestSchema, async () => {
  return {
    prompts: [
      {
        name: "code_review",
        description: "Review code for best practices and issues",
        arguments: [
          {
            name: "code",
            description: "The code to review",
            required: true,
          },
          {
            name: "language",
            description: "Programming language",
            required: false,
          },
        ],
      },
    ],
  };
});
```

### 2. Get Prompt

Return the prompt template with substituted variables:

```typescript
import { GetPromptRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "code_review") {
    const code = args?.code as string;
    const language = (args?.language as string) || "unknown";
    
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Please review the following ${language} code for best practices, potential bugs, and improvements:\n\n\`\`\`${language}\n${code}\n\`\`\``,
          },
        },
      ],
    };
  }

  throw new Error(`Unknown prompt: ${name}`);
});
```

## Prompt Templates

### Simple Text Template

```typescript
if (name === "greeting") {
  const userName = args?.name as string || "there";
  
  return {
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: `Hello, ${userName}! How can I help you today?`,
        },
      },
    ],
  };
}
```

### Multi-Message Prompts

```typescript
if (name === "explain_concept") {
  const concept = args?.concept as string;
  const level = (args?.level as string) || "beginner";
  
  return {
    messages: [
      {
        role: "system",
        content: {
          type: "text",
          text: `You are a helpful teacher explaining concepts at a ${level} level.`,
        },
      },
      {
        role: "user",
        content: {
          type: "text",
          text: `Please explain ${concept} in a clear and concise way.`,
        },
      },
    ],
  };
}
```

### Prompts with Resources

```typescript
if (name === "analyze_file") {
  const filePath = args?.path as string;
  
  return {
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: "Please analyze this file and provide insights:",
        },
      },
      {
        role: "user",
        content: {
          type: "resource",
          resource: {
            uri: `file://${filePath}`,
            text: "File content will be loaded here",
          },
        },
      },
    ],
  };
}
```

## Advanced Prompt Patterns

### 1. Conditional Prompt Generation

```typescript
if (name === "smart_help") {
  const topic = args?.topic as string;
  const userLevel = args?.level as string || "beginner";
  
  let promptText: string;
  
  if (userLevel === "beginner") {
    promptText = `Explain ${topic} in simple terms with examples.`;
  } else if (userLevel === "intermediate") {
    promptText = `Provide a detailed explanation of ${topic} with best practices.`;
  } else {
    promptText = `Give an advanced deep-dive into ${topic} including edge cases and optimizations.`;
  }
  
  return {
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: promptText,
        },
      },
    ],
  };
}
```

### 2. Prompt with Context

```typescript
if (name === "contextual_help") {
  const context = args?.context as string;
  const question = args?.question as string;
  
  return {
    messages: [
      {
        role: "system",
        content: {
          type: "text",
          text: `Context: ${context}`,
        },
      },
      {
        role: "user",
        content: {
          type: "text",
          text: question,
        },
      },
    ],
  };
}
```

### 3. Multi-Step Prompts

```typescript
if (name === "code_generation") {
  const task = args?.task as string;
  const requirements = args?.requirements as string[];
  
  const messages = [
    {
      role: "user",
      content: {
        type: "text",
        text: `Task: ${task}`,
      },
    },
  ];
  
  if (requirements && requirements.length > 0) {
    messages.push({
      role: "user",
      content: {
        type: "text",
        text: `Requirements:\n${requirements.map(r => `- ${r}`).join("\n")}`,
      },
    });
  }
  
  messages.push({
    role: "user",
    content: {
      type: "text",
      text: "Please generate the code following best practices.",
    },
  });
  
  return { messages };
}
```

## Prompt Argument Validation

Validate prompt arguments before generating the prompt:

```typescript
function validatePromptArgs(
  name: string,
  args: unknown,
  schema: PromptArgument[]
): void {
  if (!args || typeof args !== "object") {
    throw new Error("Arguments must be an object");
  }
  
  for (const arg of schema) {
    if (arg.required && !(arg.name in args)) {
      throw new Error(`Missing required argument: ${arg.name}`);
    }
  }
}

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  const promptDef = prompts.find(p => p.name === name);
  if (!promptDef) {
    throw new Error(`Unknown prompt: ${name}`);
  }
  
  validatePromptArgs(name, args, promptDef.arguments);
  
  // Generate prompt...
});
```

## Best Practices for Prompt Design

### 1. Be Clear and Specific

❌ **Bad:**
```
"Help with code"
```

✅ **Good:**
```
"Review this TypeScript function for type safety, error handling, and performance optimizations"
```

### 2. Provide Context

```typescript
{
  role: "user",
  content: {
    type: "text",
    text: `You are reviewing code for a production TypeScript application. 
    Focus on: type safety, error handling, performance, and maintainability.
    
    Code to review:
    \`\`\`typescript
    ${code}
    \`\`\``,
  },
}
```

### 3. Use Structured Formats

```typescript
{
  role: "user",
  content: {
    type: "text",
    text: `Task: ${task}

Requirements:
${requirements.map(r => `- ${r}`).join("\n")}

Constraints:
${constraints.map(c => `- ${c}`).join("\n")}

Please provide a solution that addresses all requirements.`,
  },
}
```

### 4. Include Examples When Helpful

```typescript
{
  role: "user",
  content: {
    type: "text",
    text: `Generate a function that ${description}

Example input: ${exampleInput}
Example output: ${exampleOutput}

Your implementation:`,
  },
}
```

## Common Prompt Patterns

### Code Review Prompt

```typescript
{
  name: "code_review",
  description: "Comprehensive code review",
  arguments: [
    { name: "code", description: "Code to review", required: true },
    { name: "language", description: "Programming language", required: false },
    { name: "focus", description: "Areas to focus on", required: false },
  ],
}
```

### Documentation Prompt

```typescript
{
  name: "generate_docs",
  description: "Generate documentation for code",
  arguments: [
    { name: "code", description: "Code to document", required: true },
    { name: "format", description: "Doc format (JSDoc, Markdown, etc.)", required: false },
  ],
}
```

### Refactoring Prompt

```typescript
{
  name: "refactor_code",
  description: "Refactor code for better quality",
  arguments: [
    { name: "code", description: "Code to refactor", required: true },
    { name: "goals", description: "Refactoring goals", required: false },
  ],
}
```

## Exercise

Create a prompt library server with these prompts:

1. **explain_error**: Explains error messages in user-friendly terms
2. **generate_test**: Generates test cases for code
3. **optimize_code**: Suggests performance optimizations
4. **translate_code**: Translates code between languages
5. **debug_assistant**: Helps debug code issues

**Requirements:**
- Each prompt should have clear arguments
- Validate all arguments
- Provide helpful context in prompts
- Support multiple programming languages

**Solution**: See `exercises/05-prompt-library/` for a complete solution.

## Next Steps

- Move to **Module 6** to learn about Advanced Features
- Review prompt examples in the examples directory
- Experiment with different prompt patterns

---

**Great work!** You now understand prompts! 💬
