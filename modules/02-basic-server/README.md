# Module 2: Basic MCP Server (Hello World)

## Learning Objectives

By the end of this module, you will:
- Create your first MCP server from scratch
- Understand the server lifecycle (initialize, start, stop)
- Handle basic requests and responses
- Test your server with an MCP client

## Creating Your First MCP Server

Let's build a simple "Hello World" MCP server that demonstrates the basic structure.

### Step 1: Project Setup

Create a new file: `examples/hello-world/server.ts`

```typescript
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

// Create the server instance
const server = new Server(
  {
    name: "hello-world-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "greet",
        description: "Greets a person by name",
        inputSchema: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "The name of the person to greet",
            },
          },
          required: ["name"],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "greet") {
    const personName = args?.name as string;
    return {
      content: [
        {
          type: "text",
          text: `Hello, ${personName}! Welcome to MCP!`,
        },
      ],
    };
  }

  throw new Error(`Unknown tool: ${name}`);
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Hello World MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
```

### Step 2: Understanding the Code

Let's break down what's happening:

#### 1. Server Creation

```typescript
const server = new Server(
  {
    name: "hello-world-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);
```

- **Name & Version**: Metadata about your server
- **Capabilities**: What your server can do (tools, resources, prompts)

#### 2. List Tools Handler

```typescript
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "greet",
        description: "Greets a person by name",
        inputSchema: { /* JSON Schema */ },
      },
    ],
  };
});
```

This handler responds to `tools/list` requests, telling the client what tools are available.

#### 3. Call Tool Handler

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  // Handle the tool call
});
```

This handler executes tools when the client calls them.

#### 4. Transport and Connection

```typescript
const transport = new StdioServerTransport();
await server.connect(transport);
```

- **StdioTransport**: Uses standard input/output for communication
- **Connect**: Starts the server and begins listening

### Step 3: Running the Server

1. **Build the project**:
   ```bash
   npm run build
   ```

2. **Run the server**:
   ```bash
   npm run example:hello
   ```

   Or directly:
   ```bash
   npx tsx examples/hello-world/server.ts
   ```

## Server Lifecycle

Understanding the server lifecycle is crucial:

### 1. Initialization

```typescript
const server = new Server(/* config */);
```

- Server object is created
- Capabilities are defined
- Request handlers are registered

### 2. Connection

```typescript
await server.connect(transport);
```

- Transport layer is established
- Server starts listening for requests
- Ready to handle client communication

### 3. Request Handling

When a request arrives:
1. Server receives JSON-RPC message
2. Routes to appropriate handler
3. Handler processes request
4. Response is sent back

### 4. Shutdown

```typescript
await server.close();
```

- Gracefully closes connections
- Cleans up resources
- Exits process

## Testing Your Server

### Manual Testing with MCP Inspector

You can test your server using the MCP Inspector tool:

```bash
npx @modelcontextprotocol/inspector npx tsx examples/hello-world/server.ts
```

### Testing with Claude Desktop

1. **Configure Claude Desktop** to use your server:
   ```json
   {
     "mcpServers": {
       "hello-world": {
         "command": "npx",
         "args": ["tsx", "/path/to/examples/hello-world/server.ts"]
       }
     }
   }
   ```

2. **Restart Claude Desktop** and your server will be available

## Error Handling

Proper error handling is essential:

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;
    
    if (!args?.name) {
      throw new Error("Missing required parameter: name");
    }
    
    // Tool logic here
    return { content: [/* ... */] };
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
});
```

## Best Practices

1. **Always validate inputs**: Check parameters before using them
2. **Provide clear error messages**: Help users understand what went wrong
3. **Use TypeScript types**: Leverage type safety
4. **Log important events**: Use `console.error` for server logs (stdout is for MCP protocol)
5. **Handle edge cases**: Think about what could go wrong

## Exercise

Create a simple calculator server with these tools:

1. **add**: Adds two numbers
2. **subtract**: Subtracts two numbers
3. **multiply**: Multiplies two numbers
4. **divide**: Divides two numbers (handle division by zero!)

**Solution**: See `exercises/02-calculator-server/` for a complete solution.

## Common Issues and Solutions

### Issue: Server exits immediately

**Solution**: Make sure you're awaiting the connection:
```typescript
await server.connect(transport);
```

### Issue: "Method not found" errors

**Solution**: Ensure you've registered handlers for all methods you're using:
```typescript
server.setRequestHandler(ListToolsRequestSchema, /* handler */);
server.setRequestHandler(CallToolRequestSchema, /* handler */);
```

### Issue: Transport errors

**Solution**: Check that you're using the correct transport for your use case:
- **StdioTransport**: For local development and CLI tools
- **SSEServerTransport**: For HTTP/SSE connections

## Next Steps

Now that you have a basic server working:
1. Move to **Module 3** to learn about advanced tool implementation
2. Experiment with adding more tools
3. Try different transports

---

**Congratulations!** You've built your first MCP server! 🎉
