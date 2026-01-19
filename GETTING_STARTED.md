# Getting Started

Welcome to the MCP Server Training Course! This guide will help you get up and running quickly.

## Prerequisites

Before you begin, make sure you have:

- **Node.js 18+** installed ([Download](https://nodejs.org/))
- **npm** or **yarn** package manager
- A code editor (VS Code recommended)
- Basic knowledge of TypeScript/JavaScript

## Installation

1. **Clone or navigate to this repository**:
   ```bash
   cd mcp-server-course
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Verify installation**:
   ```bash
   node --version  # Should be 18+
   npm --version
   ```

## Quick Start

### 1. Run Your First Server

Try the Hello World example:

```bash
npm run example:hello
```

Or directly:
```bash
npx tsx examples/hello-world/server.ts
```

### 2. Test with MCP Inspector

Install and run the MCP Inspector:

```bash
npx @modelcontextprotocol/inspector npx tsx examples/hello-world/server.ts
```

This will open a web interface where you can:
- See available tools
- Call tools with parameters
- View responses

### 3. Configure Claude Desktop (Optional)

To use your server with Claude Desktop:

1. **Find Claude Desktop config**:
   - **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

2. **Add your server**:
   ```json
   {
     "mcpServers": {
       "hello-world": {
         "command": "npx",
         "args": ["tsx", "/absolute/path/to/examples/hello-world/server.ts"]
       }
     }
   }
   ```

3. **Restart Claude Desktop**

## Course Structure

Follow the modules in order:

1. **Module 1**: Introduction and Setup
2. **Module 2**: Basic MCP Server
3. **Module 3**: Implementing Tools
4. **Module 4**: Resources
5. **Module 5**: Prompts
6. **Module 6**: Advanced Features
7. **Module 7**: Real-world Examples

## Learning Path

### For Beginners

1. Start with **Module 1** to understand the basics
2. Build the Hello World server in **Module 2**
3. Follow along with each module
4. Complete exercises as you go
5. Review examples in the `examples/` directory

### For Experienced Developers

1. Skim **Module 1** for MCP concepts
2. Review **Module 2** for server structure
3. Focus on **Modules 3-5** for features
4. Deep dive into **Module 6** for advanced patterns
5. Study **Module 7** for best practices

## Running Examples

All examples can be run directly:

```bash
# Hello World
npm run example:hello

# File System Server
npm run example:filesystem

# API Integration
npm run example:api

# Advanced Server
npx tsx examples/advanced-server/server.ts
```

## Development Tips

### 1. Use TypeScript

All examples use TypeScript for type safety. Make sure your editor is configured for TypeScript.

### 2. Check Logs

MCP servers use `stderr` for logs (not `stdout`). Check console output for debugging:

```typescript
console.error("This is a log message");
```

### 3. Test Incrementally

Build and test your server as you add features. Don't wait until everything is complete.

### 4. Use the Inspector

The MCP Inspector is invaluable for testing. Use it frequently to verify your implementation.

## Common Issues

### Issue: "Cannot find module"

**Solution**: Make sure you've run `npm install` and are using the correct import paths.

### Issue: Server exits immediately

**Solution**: Ensure you're awaiting the connection:
```typescript
await server.connect(transport);
```

### Issue: "Method not found"

**Solution**: Verify you've registered handlers for all methods:
```typescript
server.setRequestHandler(ListToolsRequestSchema, handler);
server.setRequestHandler(CallToolRequestSchema, handler);
```

## Next Steps

1. **Read Module 1** to understand MCP fundamentals
2. **Build Module 2** example to get hands-on experience
3. **Follow the course** module by module
4. **Complete exercises** to reinforce learning
5. **Build your own server** as a final project

## Getting Help

- Review the **Quick Reference** guide
- Check the **examples/** directory
- Review module READMEs for detailed explanations
- Consult the [MCP Specification](https://modelcontextprotocol.io)

## Resources

- [MCP Specification](https://modelcontextprotocol.io)
- [MCP SDK Documentation](https://github.com/modelcontextprotocol/typescript-sdk)
- [MCP Examples](https://github.com/modelcontextprotocol/servers)

---

**Ready to start?** Head to **Module 1**! 🚀
