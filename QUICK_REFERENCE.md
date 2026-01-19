# MCP Server Quick Reference

A quick reference guide for common MCP server patterns and APIs.

## Server Setup

```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new Server(
  {
    name: "my-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
      prompts: {},
    },
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
```

## Tools

### List Tools

```typescript
import { ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "my_tool",
        description: "Tool description",
        inputSchema: {
          type: "object",
          properties: {
            param: { type: "string" },
          },
          required: ["param"],
        },
      },
    ],
  };
});
```

### Call Tool

```typescript
import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  if (name === "my_tool") {
    return {
      content: [
        {
          type: "text",
          text: "Result",
        },
      ],
    };
  }
});
```

### Progress Tracking

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { progressToken } = request.params;
  
  if (progressToken) {
    await server.sendProgress(progressToken, {
      progress: 50,
      total: 100,
      statusText: "Processing...",
    });
  }
});
```

## Resources

### List Resources

```typescript
import { ListResourcesRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "resource://{id}",
        name: "Resource Name",
        description: "Resource description",
        mimeType: "application/json",
      },
    ],
  };
});
```

### Read Resource

```typescript
import { ReadResourceRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  
  return {
    contents: [
      {
        uri,
        mimeType: "application/json",
        text: JSON.stringify({ data: "value" }),
      },
    ],
  };
});
```

### Write Resource

```typescript
import { WriteResourceRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(WriteResourceRequestSchema, async (request) => {
  const { uri, contents } = request.params;
  
  // Write logic here
  
  return {
    contents: [
      {
        uri,
        mimeType: "application/json",
        text: contents[0]?.text || "",
      },
    ],
  };
});
```

## Prompts

### List Prompts

```typescript
import { ListPromptsRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(ListPromptsRequestSchema, async () => {
  return {
    prompts: [
      {
        name: "my_prompt",
        description: "Prompt description",
        arguments: [
          {
            name: "arg1",
            description: "Argument description",
            required: true,
          },
        ],
      },
    ],
  };
});
```

### Get Prompt

```typescript
import { GetPromptRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  if (name === "my_prompt") {
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Prompt text with ${args?.arg1}`,
          },
        },
      ],
    };
  }
});
```

## Error Handling

```typescript
try {
  // Tool logic
  return {
    content: [{ type: "text", text: "Success" }],
  };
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

## Content Types

### Text

```typescript
{
  type: "text",
  text: "Text content",
}
```

### Image

```typescript
{
  type: "image",
  data: base64ImageData,
  mimeType: "image/png",
}
```

### Resource Reference

```typescript
{
  type: "resource",
  resource: {
    uri: "resource://id",
    text: "Preview text",
  },
}
```

## Common Patterns

### Input Validation

```typescript
function validateInput(args: unknown, schema: JSONSchema): void {
  if (!args || typeof args !== "object") {
    throw new Error("Invalid input");
  }
  // Additional validation...
}
```

### Caching

```typescript
import { LRUCache } from "lru-cache";

const cache = new LRUCache<string, unknown>({
  max: 100,
  ttl: 60000,
});

const cached = cache.get(key);
if (cached) return cached;

const value = await fetchValue();
cache.set(key, value);
return value;
```

### Rate Limiting

```typescript
const rateLimiter = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(id: string): void {
  const limit = rateLimiter.get(id);
  const now = Date.now();
  
  if (!limit || now > limit.resetTime) {
    rateLimiter.set(id, { count: 1, resetTime: now + 60000 });
    return;
  }
  
  if (limit.count >= 10) {
    throw new Error("Rate limit exceeded");
  }
  
  limit.count++;
}
```

## Transport Types

### Stdio (Default)

```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const transport = new StdioServerTransport();
await server.connect(transport);
```

### HTTP/SSE

```typescript
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { createServer } from "http";

const httpServer = createServer();
const transport = new SSEServerTransport("/message", httpServer);
await server.connect(transport);

httpServer.listen(3000);
```

## Useful Links

- [MCP Specification](https://modelcontextprotocol.io)
- [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [JSON Schema](https://json-schema.org/)

---

**Keep this handy while building!** 📚
