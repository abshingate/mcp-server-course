# Module 1: Introduction and Setup

## Learning Objectives

By the end of this module, you will:
- Understand what MCP (Model Context Protocol) is and why it matters
- Know the key components of MCP architecture
- Have your development environment set up
- Understand JSON-RPC 2.0 basics

## What is MCP?

The **Model Context Protocol (MCP)** is an open standard that enables AI assistants to securely access external tools, data sources, and services. It provides a standardized way for AI applications to:

- **Call Tools**: Execute functions that perform actions (e.g., read files, call APIs, run commands)
- **Access Resources**: Read and write data from various sources (e.g., databases, file systems, APIs)
- **Use Prompts**: Get pre-defined prompt templates for common tasks

### Why MCP Matters

1. **Standardization**: One protocol for all AI-to-external-system interactions
2. **Security**: Built-in authentication and authorization mechanisms
3. **Modularity**: Separate servers for different capabilities
4. **Composability**: Chain multiple servers together
5. **Type Safety**: Strong typing for tools, resources, and prompts

## MCP Architecture

### Components

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   Client    │ ◄─────► │  Transport  │ ◄─────► │   Server    │
│  (AI App)   │         │  (stdio/    │         │  (Your MCP  │
│             │         │   HTTP/SSE) │         │   Server)   │
└─────────────┘         └─────────────┘         └─────────────┘
```

1. **Client**: The AI application (e.g., Claude Desktop, custom AI app)
2. **Server**: Your MCP server that exposes tools, resources, and prompts
3. **Transport**: Communication layer (stdio for local, HTTP/SSE for remote)

### Communication Protocol

MCP uses **JSON-RPC 2.0** for all communication:

- **Request**: Client sends a JSON-RPC request
- **Response**: Server sends a JSON-RPC response
- **Notification**: One-way messages (no response expected)

Example JSON-RPC request:
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "read_file",
    "arguments": {
      "path": "/path/to/file.txt"
    }
  }
}
```

## Setting Up Your Development Environment

### Prerequisites

1. **Node.js 18+**: [Download here](https://nodejs.org/)
2. **TypeScript**: We'll install this as a dependency
3. **Code Editor**: VS Code recommended

### Installation Steps

1. **Initialize the project** (if not already done):
   ```bash
   npm install
   ```

2. **Verify installation**:
   ```bash
   node --version  # Should be 18+
   npm --version
   ```

3. **Install dependencies**:
   ```bash
   npm install
   ```

### Project Structure

Your training project should have this structure:

```
mcp-server-course/
├── package.json
├── tsconfig.json
├── modules/          # Training modules
├── examples/         # Complete examples
└── exercises/        # Practice exercises
```

## Understanding JSON-RPC 2.0

JSON-RPC 2.0 is the communication protocol used by MCP. Here are the basics:

### Request Format

```json
{
  "jsonrpc": "2.0",
  "id": 1,                    // Request ID (null for notifications)
  "method": "method_name",    // Method to call
  "params": {}                // Parameters (optional)
}
```

### Response Format

**Success:**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {}
}
```

**Error:**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32600,
    "message": "Invalid Request",
    "data": {}
  }
}
```

### Common Error Codes

- `-32700`: Parse error
- `-32600`: Invalid Request
- `-32601`: Method not found
- `-32602`: Invalid params
- `-32603`: Internal error
- `-32000` to `-32099`: Server error (custom)

## Key MCP Concepts

### 1. Tools

Tools are functions that the AI can call to perform actions. They have:
- **Name**: Unique identifier
- **Description**: What the tool does
- **Input Schema**: JSON Schema defining parameters
- **Output**: Result of the tool execution

### 2. Resources

Resources are data sources that can be read or written:
- **URI**: Unique identifier (e.g., `file:///path/to/file`)
- **Name**: Human-readable name
- **MIME Type**: Content type
- **Template**: URI template with variables

### 3. Prompts

Prompts are template messages that can be customized:
- **Name**: Unique identifier
- **Description**: What the prompt is for
- **Arguments**: Variables that can be substituted
- **Messages**: The actual prompt content

## Next Steps

Now that you understand the basics, you're ready to:
1. Move to **Module 2** to build your first MCP server
2. Review the [MCP Specification](https://modelcontextprotocol.io) for more details
3. Check out the examples in the `examples/` directory

## Exercise

Before moving on, try to answer these questions:

1. What are the three main components of MCP architecture?
2. What protocol does MCP use for communication?
3. What's the difference between a tool and a resource?
4. What is a JSON-RPC notification?

**Answers:**
1. Client, Transport, Server
2. JSON-RPC 2.0
3. Tools perform actions, resources are data sources
4. A one-way message that doesn't expect a response

---

**Ready for Module 2?** Let's build your first MCP server! 🚀
