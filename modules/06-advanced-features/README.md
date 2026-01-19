# Module 6: Advanced Features

## Learning Objectives

By the end of this module, you will:
- Implement sampling and streaming responses
- Add progress tracking for long operations
- Support multiple transport types (stdio, HTTP/SSE)
- Manage server state and sessions
- Implement logging and monitoring
- Handle concurrent requests

## Sampling and Streaming

MCP supports streaming responses for tools that generate content incrementally.

### Basic Sampling

```typescript
import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "generate_text") {
    const prompt = args?.prompt as string;
    
    // Enable sampling
    return {
      content: [
        {
          type: "text",
          text: "Generated text will appear here",
        },
      ],
      isError: false,
    };
  }
});
```

### Streaming with Progress

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args, progressToken } = request.params;

  if (name === "stream_generation") {
    const chunks = ["Hello", " ", "World", "!"];
    
    for (const chunk of chunks) {
      if (progressToken) {
        await server.sendProgress(progressToken, {
          progress: chunks.indexOf(chunk),
          total: chunks.length,
          statusText: `Processing chunk ${chunks.indexOf(chunk) + 1}`,
        });
      }
      
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return {
      content: [
        {
          type: "text",
          text: chunks.join(""),
        },
      ],
    };
  }
});
```

## Progress Tracking

Progress tracking helps users understand long-running operations.

### Simple Progress

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, progressToken } = request.params;

  if (name === "long_task") {
    const steps = 10;
    
    for (let i = 0; i < steps; i++) {
      // Do work
      await performStep(i);
      
      // Send progress
      if (progressToken) {
        await server.sendProgress(progressToken, {
          progress: i + 1,
          total: steps,
          statusText: `Completed step ${i + 1} of ${steps}`,
        });
      }
    }
    
    return {
      content: [
        {
          type: "text",
          text: "Task completed!",
        },
      ],
    };
  }
});
```

### Detailed Progress with Stages

```typescript
interface ProgressStage {
  name: string;
  progress: number;
  total: number;
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, progressToken } = request.params;

  if (name === "multi_stage_task") {
    const stages: ProgressStage[] = [
      { name: "Initialization", progress: 0, total: 1 },
      { name: "Processing", progress: 0, total: 100 },
      { name: "Finalization", progress: 0, total: 1 },
    ];
    
    // Stage 1: Initialization
    if (progressToken) {
      await server.sendProgress(progressToken, {
        progress: 0,
        total: 102,
        statusText: "Initializing...",
      });
    }
    await initialize();
    
    // Stage 2: Processing
    for (let i = 0; i < 100; i++) {
      await processItem(i);
      
      if (progressToken) {
        await server.sendProgress(progressToken, {
          progress: i + 2,
          total: 102,
          statusText: `Processing item ${i + 1} of 100`,
        });
      }
    }
    
    // Stage 3: Finalization
    if (progressToken) {
      await server.sendProgress(progressToken, {
        progress: 101,
        total: 102,
        statusText: "Finalizing...",
      });
    }
    await finalize();
    
    return {
      content: [
        {
          type: "text",
          text: "All stages completed!",
        },
      ],
    };
  }
});
```

## Multiple Transport Types

### Stdio Transport (Default)

```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const transport = new StdioServerTransport();
await server.connect(transport);
```

**Use when:**
- Local development
- CLI tools
- Desktop applications
- Simple deployments

### HTTP/SSE Transport

```typescript
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { createServer } from "http";

const httpServer = createServer();
const transport = new SSEServerTransport("/message", httpServer);

await server.connect(transport);

httpServer.listen(3000, () => {
  console.error("MCP server running on http://localhost:3000");
});
```

**Use when:**
- Remote access needed
- Web applications
- Distributed systems
- Multiple clients

### WebSocket Transport (Custom)

```typescript
import { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 8080 });

wss.on("connection", async (ws) => {
  const transport = new WebSocketTransport(ws);
  await server.connect(transport);
});
```

## State Management

### Session State

```typescript
interface SessionState {
  userId: string;
  preferences: Record<string, unknown>;
  history: string[];
}

const sessions = new Map<string, SessionState>();

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const sessionId = request.params.sessionId as string | undefined;
  
  if (name === "get_preference") {
    if (!sessionId) {
      throw new Error("Session ID required");
    }
    
    const session = sessions.get(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }
    
    const key = args?.key as string;
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(session.preferences[key]),
        },
      ],
    };
  }
});
```

### Global State

```typescript
class ServerState {
  private cache = new Map<string, unknown>();
  private counters = new Map<string, number>();
  
  getCache(key: string): unknown {
    return this.cache.get(key);
  }
  
  setCache(key: string, value: unknown): void {
    this.cache.set(key, value);
  }
  
  incrementCounter(name: string): number {
    const current = this.counters.get(name) || 0;
    const next = current + 1;
    this.counters.set(name, next);
    return next;
  }
}

const serverState = new ServerState();
```

## Logging and Monitoring

### Structured Logging

```typescript
interface LogEntry {
  timestamp: Date;
  level: "info" | "warn" | "error";
  message: string;
  metadata?: Record<string, unknown>;
}

class Logger {
  private logs: LogEntry[] = [];
  
  log(level: LogEntry["level"], message: string, metadata?: Record<string, unknown>): void {
    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      message,
      metadata,
    };
    
    this.logs.push(entry);
    console.error(`[${level.toUpperCase()}] ${message}`, metadata || "");
  }
  
  getLogs(limit = 100): LogEntry[] {
    return this.logs.slice(-limit);
  }
}

const logger = new Logger();

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  logger.log("info", `Tool called: ${name}`, { arguments: args });
  
  try {
    const result = await handleTool(name, args);
    logger.log("info", `Tool completed: ${name}`);
    return result;
  } catch (error) {
    logger.log("error", `Tool failed: ${name}`, { error: String(error) });
    throw error;
  }
});
```

### Metrics Collection

```typescript
class Metrics {
  private toolCalls = new Map<string, number>();
  private errors = new Map<string, number>();
  private responseTimes = new Map<string, number[]>();
  
  recordToolCall(name: string, duration: number): void {
    const count = this.toolCalls.get(name) || 0;
    this.toolCalls.set(name, count + 1);
    
    const times = this.responseTimes.get(name) || [];
    times.push(duration);
    if (times.length > 100) times.shift();
    this.responseTimes.set(name, times);
  }
  
  recordError(name: string): void {
    const count = this.errors.get(name) || 0;
    this.errors.set(name, count + 1);
  }
  
  getStats(): Record<string, unknown> {
    return {
      toolCalls: Object.fromEntries(this.toolCalls),
      errors: Object.fromEntries(this.errors),
      avgResponseTimes: Object.fromEntries(
        Array.from(this.responseTimes.entries()).map(([name, times]) => [
          name,
          times.reduce((a, b) => a + b, 0) / times.length,
        ])
      ),
    };
  }
}

const metrics = new Metrics();

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const startTime = Date.now();
  
  try {
    const result = await handleTool(name, args);
    const duration = Date.now() - startTime;
    metrics.recordToolCall(name, duration);
    return result;
  } catch (error) {
    metrics.recordError(name);
    throw error;
  }
});
```

## Concurrent Request Handling

### Rate Limiting

```typescript
import { RateLimiter } from "limiter";

const limiter = new RateLimiter({
  tokensPerInterval: 10,
  interval: "second",
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  await limiter.removeTokens(1);
  
  // Process request...
});
```

### Request Queue

```typescript
class RequestQueue {
  private queue: Array<() => Promise<unknown>> = [];
  private processing = false;
  private maxConcurrent = 5;
  private active = 0;
  
  async enqueue<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await fn();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
      
      this.process();
    });
  }
  
  private async process(): Promise<void> {
    if (this.processing || this.active >= this.maxConcurrent) {
      return;
    }
    
    this.processing = true;
    
    while (this.queue.length > 0 && this.active < this.maxConcurrent) {
      const task = this.queue.shift();
      if (task) {
        this.active++;
        task().finally(() => {
          this.active--;
          this.process();
        });
      }
    }
    
    this.processing = false;
  }
}

const requestQueue = new RequestQueue();
```

## Error Recovery

### Retry Logic

```typescript
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
      }
    }
  }
  
  throw lastError!;
}
```

### Circuit Breaker

```typescript
class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state: "closed" | "open" | "half-open" = "closed";
  private readonly threshold = 5;
  private readonly timeout = 60000;
  
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === "open") {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = "half-open";
      } else {
        throw new Error("Circuit breaker is open");
      }
    }
    
    try {
      const result = await fn();
      if (this.state === "half-open") {
        this.state = "closed";
        this.failures = 0;
      }
      return result;
    } catch (error) {
      this.failures++;
      this.lastFailureTime = Date.now();
      
      if (this.failures >= this.threshold) {
        this.state = "open";
      }
      
      throw error;
    }
  }
}
```

## Best Practices

1. **Always track progress** for operations > 1 second
2. **Use appropriate transports** for your use case
3. **Implement proper logging** for debugging
4. **Handle concurrency** with queues and rate limiting
5. **Monitor performance** with metrics
6. **Implement retry logic** for external dependencies
7. **Use circuit breakers** for fault tolerance

## Exercise

Enhance your file system server with:

1. Progress tracking for large file operations
2. Request queuing for concurrent access
3. Structured logging
4. Metrics collection
5. Error recovery with retries

**Requirements:**
- Track progress for file reads/writes > 1MB
- Limit concurrent operations to 5
- Log all operations with metadata
- Collect response time metrics
- Retry failed operations up to 3 times

**Solution**: See `exercises/06-advanced-server/` for a complete solution.

## Next Steps

- Move to **Module 7** for Real-world Examples
- Review advanced server implementations
- Experiment with different transport types

---

**Excellent!** You've mastered advanced features! 🚀
