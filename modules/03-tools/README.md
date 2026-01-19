# Module 3: Implementing Tools

## Learning Objectives

By the end of this module, you will:
- Understand tool schemas and validation
- Implement synchronous and asynchronous tools
- Handle complex parameter types
- Chain tools together
- Implement proper error handling

## Tool Fundamentals

Tools are the primary way AI assistants interact with your server. They represent functions that can be called to perform actions.

### Tool Schema

Every tool must define:
- **name**: Unique identifier
- **description**: What the tool does
- **inputSchema**: JSON Schema defining parameters

Example:
```typescript
{
  name: "read_file",
  description: "Reads the contents of a file",
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Path to the file to read",
      },
      encoding: {
        type: "string",
        enum: ["utf8", "base64"],
        default: "utf8",
      },
    },
    required: ["path"],
  },
}
```

## Synchronous Tools

Synchronous tools complete immediately and return a result.

### Example: File Reader Tool

```typescript
import { readFile } from "fs/promises";
import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "read_file") {
    // Validate inputs
    if (!args || typeof args.path !== "string") {
      throw new Error("Missing required parameter: path");
    }

    try {
      const content = await readFile(args.path, "utf8");
      return {
        content: [
          {
            type: "text",
            text: content,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error reading file: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }
});
```

## Asynchronous Tools

Some operations take time. You can return progress updates using the `ProgressToken`.

### Example: Long-Running Process

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "process_data") {
    const progressToken = request.params.progressToken;
    
    // Send progress updates
    if (progressToken) {
      await server.sendProgress(progressToken, {
        progress: 0,
        total: 100,
      });
    }

    // Simulate work
    for (let i = 0; i < 100; i++) {
      await new Promise(resolve => setTimeout(resolve, 50));
      
      if (progressToken) {
        await server.sendProgress(progressToken, {
          progress: i + 1,
          total: 100,
        });
      }
    }

    return {
      content: [
        {
          type: "text",
          text: "Processing complete!",
        },
      ],
    };
  }
});
```

## Complex Parameter Types

### Arrays

```typescript
inputSchema: {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "string",
      },
      description: "List of items to process",
    },
  },
  required: ["items"],
}
```

### Nested Objects

```typescript
inputSchema: {
  type: "object",
  properties: {
    user: {
      type: "object",
      properties: {
        name: { type: "string" },
        email: { type: "string" },
        age: { type: "number" },
      },
      required: ["name", "email"],
    },
  },
  required: ["user"],
}
```

### Enums and Defaults

```typescript
inputSchema: {
  type: "object",
  properties: {
    format: {
      type: "string",
      enum: ["json", "xml", "csv"],
      default: "json",
      description: "Output format",
    },
  },
}
```

## Tool Chaining

Tools can call other tools or be composed together:

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "analyze_file") {
    // First, read the file
    const readResult = await handleReadFile(args.path);
    
    // Then, analyze it
    const analysis = await analyzeContent(readResult);
    
    // Finally, format the result
    return {
      content: [
        {
          type: "text",
          text: `Analysis: ${analysis}`,
        },
      ],
    };
  }
});
```

## Advanced Tool Patterns

### 1. Conditional Tool Execution

```typescript
if (name === "smart_action") {
  const action = args?.action as string;
  
  switch (action) {
    case "read":
      return await handleRead(args);
    case "write":
      return await handleWrite(args);
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}
```

### 2. Batch Operations

```typescript
if (name === "batch_process") {
  const items = args?.items as string[];
  const results = await Promise.all(
    items.map(item => processItem(item))
  );
  
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(results, null, 2),
      },
    ],
  };
}
```

### 3. Tool with Side Effects

```typescript
if (name === "create_file") {
  const { path, content } = args;
  
  // Perform the action
  await writeFile(path, content);
  
  // Return confirmation
  return {
    content: [
      {
        type: "text",
        text: `File created successfully: ${path}`,
      },
    ],
  };
}
```

## Error Handling Best Practices

### 1. Input Validation

```typescript
function validateInput(args: unknown, schema: JSONSchema): void {
  if (!args || typeof args !== "object") {
    throw new Error("Invalid input: expected object");
  }
  
  // Validate required fields
  // Validate types
  // Validate constraints
}
```

### 2. Graceful Error Responses

```typescript
try {
  // Tool logic
} catch (error) {
  return {
    content: [
      {
        type: "text",
        text: `Error: ${error instanceof Error ? error.message : String(error)}`,
      },
    ],
    isError: true,
  };
}
```

### 3. Error Categories

```typescript
class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

// In handler:
if (error instanceof ValidationError) {
  // Return user-friendly validation error
} else if (error instanceof NotFoundError) {
  // Return 404-style error
} else {
  // Return generic error
}
```

## Returning Different Content Types

### Text Content

```typescript
return {
  content: [
    {
      type: "text",
      text: "Simple text response",
    },
  ],
};
```

### Image Content

```typescript
return {
  content: [
    {
      type: "image",
      data: base64ImageData,
      mimeType: "image/png",
    },
  ],
};
```

### Resource References

```typescript
return {
  content: [
    {
      type: "resource",
      resource: {
        uri: "file:///path/to/file",
        text: "File content preview",
      },
    },
  ],
};
```

## Exercise

Create a file management server with these tools:

1. **list_files**: Lists files in a directory
2. **read_file**: Reads a file (with encoding option)
3. **write_file**: Writes content to a file
4. **delete_file**: Deletes a file (with confirmation)
5. **file_info**: Gets file metadata (size, modified date, etc.)

**Requirements:**
- Validate all inputs
- Handle errors gracefully
- Support both relative and absolute paths
- Add progress tracking for large file operations

**Solution**: See `exercises/03-file-manager/` for a complete solution.

## Best Practices Summary

1. ✅ **Always validate inputs** using JSON Schema
2. ✅ **Provide clear descriptions** for tools and parameters
3. ✅ **Handle errors gracefully** with informative messages
4. ✅ **Use appropriate content types** (text, image, resource)
5. ✅ **Support progress tracking** for long operations
6. ✅ **Document edge cases** in tool descriptions
7. ✅ **Keep tools focused** - one tool, one responsibility

## Next Steps

- Move to **Module 4** to learn about Resources
- Review the complete file system server example
- Experiment with different tool patterns

---

**Great work!** You now understand how to build powerful tools! 🛠️
