/**
 * Advanced MCP Server
 * 
 * Demonstrates advanced features:
 * - Progress tracking
 * - Multiple transport support
 * - State management
 * - Logging and monitoring
 * - Error recovery
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

// Simple state management
interface ServerState {
  counters: Map<string, number>;
  cache: Map<string, unknown>;
}

const serverState: ServerState = {
  counters: new Map(),
  cache: new Map(),
};

// Simple logger
interface LogEntry {
  timestamp: Date;
  level: "info" | "warn" | "error";
  message: string;
  metadata?: Record<string, unknown>;
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs = 1000;

  log(level: LogEntry["level"], message: string, metadata?: Record<string, unknown>): void {
    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      message,
      metadata,
    };

    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Output to stderr (stdout is for MCP protocol)
    console.error(`[${level.toUpperCase()}] ${message}`, metadata || "");
  }

  getLogs(limit = 100): LogEntry[] {
    return this.logs.slice(-limit);
  }
}

const logger = new Logger();

// Create server
const server = new Server(
  {
    name: "advanced-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      prompts: {},
    },
  }
);

// List tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "long_task",
        description: "Simulates a long-running task with progress updates",
        inputSchema: {
          type: "object",
          properties: {
            duration: {
              type: "number",
              description: "Duration in seconds",
              default: 5,
            },
          },
        },
      },
      {
        name: "increment_counter",
        description: "Increments a named counter",
        inputSchema: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Counter name",
            },
          },
          required: ["name"],
        },
      },
      {
        name: "get_counter",
        description: "Gets the value of a named counter",
        inputSchema: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Counter name",
            },
          },
          required: ["name"],
        },
      },
      {
        name: "set_cache",
        description: "Stores a value in the cache",
        inputSchema: {
          type: "object",
          properties: {
            key: {
              type: "string",
              description: "Cache key",
            },
            value: {
              type: "string",
              description: "Value to cache",
            },
          },
          required: ["key", "value"],
        },
      },
      {
        name: "get_cache",
        description: "Retrieves a value from the cache",
        inputSchema: {
          type: "object",
          properties: {
            key: {
              type: "string",
              description: "Cache key",
            },
          },
          required: ["key"],
        },
      },
      {
        name: "get_logs",
        description: "Retrieves recent log entries",
        inputSchema: {
          type: "object",
          properties: {
            limit: {
              type: "number",
              description: "Maximum number of log entries",
              default: 50,
            },
            level: {
              type: "string",
              enum: ["info", "warn", "error"],
              description: "Filter by log level",
            },
          },
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args, progressToken } = request.params;

  logger.log("info", `Tool called: ${name}`, { arguments: args });

  try {
    switch (name) {
      case "long_task": {
        const duration = (args?.duration as number) || 5;
        const steps = duration;
        const stepDuration = 1000; // 1 second per step

        for (let i = 0; i < steps; i++) {
          // Simulate work
          await new Promise(resolve => setTimeout(resolve, stepDuration));

          // Send progress update
          if (progressToken) {
            await server.sendProgress(progressToken, {
              progress: i + 1,
              total: steps,
              statusText: `Processing step ${i + 1} of ${steps}`,
            });
          }
        }

        logger.log("info", "Long task completed", { duration });
        return {
          content: [
            {
              type: "text",
              text: `Task completed successfully in ${duration} seconds`,
            },
          ],
        };
      }

      case "increment_counter": {
        if (!args || typeof args.name !== "string") {
          throw new Error("Missing required parameter: name");
        }

        const counterName = args.name;
        const current = serverState.counters.get(counterName) || 0;
        const next = current + 1;
        serverState.counters.set(counterName, next);

        logger.log("info", "Counter incremented", { name: counterName, value: next });
        return {
          content: [
            {
              type: "text",
              text: `Counter "${counterName}" is now ${next}`,
            },
          ],
        };
      }

      case "get_counter": {
        if (!args || typeof args.name !== "string") {
          throw new Error("Missing required parameter: name");
        }

        const counterName = args.name;
        const value = serverState.counters.get(counterName) || 0;

        return {
          content: [
            {
              type: "text",
              text: `Counter "${counterName}" = ${value}`,
            },
          ],
        };
      }

      case "set_cache": {
        if (!args || typeof args.key !== "string" || typeof args.value !== "string") {
          throw new Error("Missing required parameters: key, value");
        }

        serverState.cache.set(args.key, args.value);
        logger.log("info", "Value cached", { key: args.key });

        return {
          content: [
            {
              type: "text",
              text: `Value cached for key "${args.key}"`,
            },
          ],
        };
      }

      case "get_cache": {
        if (!args || typeof args.key !== "string") {
          throw new Error("Missing required parameter: key");
        }

        const value = serverState.cache.get(args.key);
        if (value === undefined) {
          throw new Error(`Cache key not found: ${args.key}`);
        }

        return {
          content: [
            {
              type: "text",
              text: `Cache value for "${args.key}": ${value}`,
            },
          ],
        };
      }

      case "get_logs": {
        const limit = (args?.limit as number) || 50;
        const level = args?.level as "info" | "warn" | "error" | undefined;

        let logs = logger.getLogs(limit);
        if (level) {
          logs = logs.filter(log => log.level === level);
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(logs, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    logger.log("error", `Tool execution failed: ${name}`, {
      error: error instanceof Error ? error.message : String(error),
    });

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
});

// List prompts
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
      {
        name: "explain_concept",
        description: "Explain a concept at a specified level",
        arguments: [
          {
            name: "concept",
            description: "The concept to explain",
            required: true,
          },
          {
            name: "level",
            description: "Explanation level (beginner, intermediate, advanced)",
            required: false,
          },
        ],
      },
    ],
  };
});

// Get prompt
server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case "code_review": {
      if (!args || typeof args.code !== "string") {
        throw new Error("Missing required argument: code");
      }

      const code = args.code;
      const language = (args.language as string) || "unknown";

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

    case "explain_concept": {
      if (!args || typeof args.concept !== "string") {
        throw new Error("Missing required argument: concept");
      }

      const concept = args.concept;
      const level = (args.level as string) || "beginner";

      let promptText: string;
      if (level === "beginner") {
        promptText = `Explain ${concept} in simple terms with examples suitable for beginners.`;
      } else if (level === "intermediate") {
        promptText = `Provide a detailed explanation of ${concept} with best practices and common use cases.`;
      } else {
        promptText = `Give an advanced deep-dive into ${concept} including edge cases, optimizations, and advanced patterns.`;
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

    default:
      throw new Error(`Unknown prompt: ${name}`);
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  logger.log("info", "Advanced MCP server started", { transport: "stdio" });
}

main().catch((error) => {
  logger.log("error", "Fatal error", { error: error instanceof Error ? error.message : String(error) });
  process.exit(1);
});
