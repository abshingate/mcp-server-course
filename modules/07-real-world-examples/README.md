# Module 7: Real-world Examples and Best Practices

## Learning Objectives

By the end of this module, you will:
- Build complete, production-ready MCP servers
- Apply security best practices
- Optimize for performance
- Implement comprehensive testing
- Deploy and scale MCP servers
- Understand common patterns and anti-patterns

## Complete Example: File System Server

Let's build a complete file system MCP server with all features.

### Project Structure

```
file-system-server/
├── src/
│   ├── server.ts          # Main server file
│   ├── tools/
│   │   ├── file-tools.ts  # File operations
│   │   └── dir-tools.ts   # Directory operations
│   ├── resources/
│   │   └── file-resources.ts
│   ├── utils/
│   │   ├── security.ts    # Security utilities
│   │   └── validation.ts # Input validation
│   └── types.ts
├── tests/
│   └── server.test.ts
└── package.json
```

### Implementation

See `examples/file-system-server/` for the complete implementation.

## Complete Example: API Integration Server

Build a server that integrates with external APIs.

### Features

- OAuth authentication
- Rate limiting
- Caching
- Error handling
- Request/response transformation

See `examples/api-integration/` for the complete implementation.

## Security Best Practices

### 1. Input Validation

```typescript
import { z } from "zod";

const FilePathSchema = z.string()
  .min(1)
  .max(4096)
  .refine(path => !path.includes(".."), "Path traversal not allowed")
  .refine(path => path.startsWith("/safe/"), "Path must be in safe directory");

function validateFilePath(path: unknown): string {
  return FilePathSchema.parse(path);
}
```

### 2. Authentication

```typescript
interface AuthConfig {
  apiKey?: string;
  token?: string;
}

function authenticate(request: unknown, config: AuthConfig): boolean {
  // Implement your authentication logic
  const authHeader = extractAuthHeader(request);
  return authHeader === config.apiKey || authHeader === config.token;
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (!authenticate(request, authConfig)) {
    throw new Error("Unauthorized");
  }
  
  // Process request...
});
```

### 3. Rate Limiting

```typescript
import { RateLimiter } from "limiter";

const rateLimiters = new Map<string, RateLimiter>();

function getRateLimiter(identifier: string): RateLimiter {
  if (!rateLimiters.has(identifier)) {
    rateLimiters.set(identifier, new RateLimiter({
      tokensPerInterval: 100,
      interval: "minute",
    }));
  }
  return rateLimiters.get(identifier)!;
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const clientId = extractClientId(request);
  const limiter = getRateLimiter(clientId);
  
  await limiter.removeTokens(1);
  
  // Process request...
});
```

### 4. Sanitization

```typescript
function sanitizePath(path: string, baseDir: string): string {
  // Resolve to absolute path
  const resolved = resolve(baseDir, path);
  
  // Ensure it's within base directory
  if (!resolved.startsWith(resolve(baseDir))) {
    throw new Error("Path outside allowed directory");
  }
  
  // Remove dangerous characters
  return resolved.replace(/[<>:"|?*\x00-\x1f]/g, "");
}
```

## Performance Optimization

### 1. Caching

```typescript
import { LRUCache } from "lru-cache";

const cache = new LRUCache<string, unknown>({
  max: 1000,
  ttl: 60000, // 1 minute
  updateAgeOnGet: true,
});

async function getCachedOrFetch<T>(
  key: string,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = cache.get(key);
  if (cached) {
    return cached as T;
  }
  
  const value = await fetcher();
  cache.set(key, value);
  return value;
}
```

### 2. Connection Pooling

```typescript
import { Pool } from "pg";

const dbPool = new Pool({
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

async function queryDatabase(query: string, params: unknown[]): Promise<unknown> {
  const client = await dbPool.connect();
  try {
    const result = await client.query(query, params);
    return result.rows;
  } finally {
    client.release();
  }
}
```

### 3. Batch Operations

```typescript
async function batchProcess<T, R>(
  items: T[],
  processor: (item: T) => Promise<R>,
  batchSize = 10
): Promise<R[]> {
  const results: R[] = [];
  
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(item => processor(item))
    );
    results.push(...batchResults);
  }
  
  return results;
}
```

## Testing Strategies

### Unit Tests

```typescript
import { describe, it, expect, beforeEach } from "@jest/globals";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";

describe("File Tools", () => {
  let server: Server;
  
  beforeEach(() => {
    server = new Server({
      name: "test-server",
      version: "1.0.0",
    }, {
      capabilities: { tools: {} },
    });
  });
  
  it("should read a file", async () => {
    const result = await callTool(server, "read_file", {
      path: "/test/file.txt",
    });
    
    expect(result.content[0].text).toBe("file content");
  });
  
  it("should validate file path", async () => {
    await expect(
      callTool(server, "read_file", { path: "../../etc/passwd" })
    ).rejects.toThrow("Path traversal not allowed");
  });
});
```

### Integration Tests

```typescript
import { spawn } from "child_process";

describe("Server Integration", () => {
  it("should handle stdio transport", async () => {
    const serverProcess = spawn("node", ["dist/server.js"]);
    
    // Send requests and verify responses
    // ...
    
    serverProcess.kill();
  });
});
```

## Deployment

### Docker

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --production

COPY dist ./dist

EXPOSE 3000

CMD ["node", "dist/server.js"]
```

### Docker Compose

```yaml
version: "3.8"

services:
  mcp-server:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - API_KEY=${API_KEY}
    volumes:
      - ./data:/app/data
    restart: unless-stopped
```

### Environment Configuration

```typescript
import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "3000"),
  apiKey: process.env.API_KEY || "",
  baseDir: process.env.BASE_DIR || "/data",
  maxConcurrent: parseInt(process.env.MAX_CONCURRENT || "10"),
};
```

## Monitoring and Observability

### Health Checks

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name } = request.params;
  
  if (name === "health_check") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            status: "healthy",
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            timestamp: new Date().toISOString(),
          }, null, 2),
        },
      ],
    };
  }
});
```

### Structured Logging

```typescript
import winston from "winston";

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: "error.log", level: "error" }),
    new winston.transports.File({ filename: "combined.log" }),
  ],
});

if (process.env.NODE_ENV !== "production") {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}
```

## Common Patterns

### 1. Factory Pattern for Tools

```typescript
interface ToolFactory {
  createTool(name: string): Tool;
}

class FileToolFactory implements ToolFactory {
  createTool(name: string): Tool {
    switch (name) {
      case "read_file":
        return new ReadFileTool();
      case "write_file":
        return new WriteFileTool();
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }
}
```

### 2. Middleware Pattern

```typescript
type Middleware = (request: Request, next: () => Promise<Response>) => Promise<Response>;

function withMiddleware(handler: Handler, ...middlewares: Middleware[]): Handler {
  return async (request: Request) => {
    let index = 0;
    
    const next = async (): Promise<Response> => {
      if (index < middlewares.length) {
        const middleware = middlewares[index++];
        return middleware(request, next);
      }
      return handler(request);
    };
    
    return next();
  };
}
```

### 3. Plugin Architecture

```typescript
interface Plugin {
  name: string;
  initialize(server: Server): Promise<void>;
}

class PluginManager {
  private plugins: Plugin[] = [];
  
  register(plugin: Plugin): void {
    this.plugins.push(plugin);
  }
  
  async initializeAll(server: Server): Promise<void> {
    for (const plugin of this.plugins) {
      await plugin.initialize(server);
    }
  }
}
```

## Anti-patterns to Avoid

### ❌ Don't: Block the Event Loop

```typescript
// BAD
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  // Synchronous blocking operation
  const result = heavyComputation(); // Blocks!
  return result;
});

// GOOD
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  // Use async/await or worker threads
  const result = await heavyComputationAsync();
  return result;
});
```

### ❌ Don't: Ignore Errors

```typescript
// BAD
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    // ...
  } catch (error) {
    // Silently ignore
  }
});

// GOOD
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    // ...
  } catch (error) {
    logger.error("Tool execution failed", { error });
    return {
      content: [{ type: "text", text: `Error: ${error}` }],
      isError: true,
    };
  }
});
```

### ❌ Don't: Trust User Input

```typescript
// BAD
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const path = request.params.arguments?.path as string;
  await exec(`cat ${path}`); // Command injection!
});

// GOOD
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const path = validateAndSanitizePath(request.params.arguments?.path);
  const content = await readFile(path, "utf8");
  return { content: [{ type: "text", text: content }] };
});
```

## Final Project

Build a complete MCP server that:

1. **Integrates with a real API** (GitHub, Slack, etc.)
2. **Implements all features**: Tools, Resources, Prompts
3. **Includes security**: Authentication, validation, rate limiting
4. **Has tests**: Unit and integration tests
5. **Is production-ready**: Logging, monitoring, error handling
6. **Is documented**: README, API docs, examples

**Requirements:**
- At least 5 tools
- At least 3 resources
- At least 3 prompts
- Comprehensive error handling
- Full test coverage
- Deployment configuration

## Resources

- [MCP Specification](https://modelcontextprotocol.io)
- [MCP SDK Documentation](https://github.com/modelcontextprotocol/typescript-sdk)
- [Security Best Practices](https://owasp.org/www-project-top-ten/)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

## Next Steps

1. Complete the final project
2. Share your implementation
3. Contribute to the MCP ecosystem
4. Build your own MCP servers!

---

**Congratulations!** You've completed the comprehensive MCP server training! 🎉

You now have all the knowledge and skills to build production-ready MCP servers. Go forth and create amazing integrations!
