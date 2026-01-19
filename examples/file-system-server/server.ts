/**
 * File System MCP Server
 * 
 * A comprehensive example demonstrating:
 * - Multiple tools (read, write, list, delete files)
 * - Resources (file system access)
 * - Security (path validation)
 * - Error handling
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { readFile, writeFile, readdir, stat, unlink, mkdir } from "fs/promises";
import { resolve, relative, join, extname } from "path";
import { existsSync } from "fs";

// Configuration
const BASE_DIR = process.env.BASE_DIR || process.cwd();
const ALLOWED_EXTENSIONS = [".txt", ".json", ".md", ".js", ".ts", ".py"];

// Security: Validate and sanitize file paths
function validateFilePath(uriOrPath: string): string {
  // Handle both file:// URIs and plain paths
  const path = uriOrPath.startsWith("file://") 
    ? uriOrPath.replace("file://", "") 
    : uriOrPath;
  
  // Resolve to absolute path
  const resolved = resolve(BASE_DIR, path);
  
  // Ensure it's within base directory (prevent path traversal)
  const relativePath = relative(BASE_DIR, resolved);
  if (relativePath.startsWith("..") || relativePath.startsWith("/")) {
    throw new Error("Path traversal not allowed");
  }
  
  return resolved;
}

// Get MIME type from file extension
function getMimeType(filePath: string): string {
  const ext = extname(filePath).toLowerCase();
  const mimeTypes: Record<string, string> = {
    ".txt": "text/plain",
    ".json": "application/json",
    ".md": "text/markdown",
    ".js": "application/javascript",
    ".ts": "application/typescript",
    ".py": "text/x-python",
    ".html": "text/html",
    ".css": "text/css",
  };
  
  return mimeTypes[ext] || "application/octet-stream";
}

// Create server
const server = new Server(
  {
    name: "file-system-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

// List tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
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
              description: "File encoding",
            },
          },
          required: ["path"],
        },
      },
      {
        name: "write_file",
        description: "Writes content to a file",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Path to the file to write",
            },
            content: {
              type: "string",
              description: "Content to write to the file",
            },
            createDir: {
              type: "boolean",
              default: false,
              description: "Create directory if it doesn't exist",
            },
          },
          required: ["path", "content"],
        },
      },
      {
        name: "list_directory",
        description: "Lists files and directories in a path",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Path to the directory to list",
            },
            recursive: {
              type: "boolean",
              default: false,
              description: "List recursively",
            },
          },
          required: ["path"],
        },
      },
      {
        name: "delete_file",
        description: "Deletes a file",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Path to the file to delete",
            },
          },
          required: ["path"],
        },
      },
      {
        name: "file_info",
        description: "Gets information about a file or directory",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Path to the file or directory",
            },
          },
          required: ["path"],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "read_file": {
        if (!args || typeof args.path !== "string") {
          throw new Error("Missing required parameter: path");
        }

        const filePath = validateFilePath(args.path);
        const encoding = (args.encoding as string) || "utf8";

        if (!existsSync(filePath)) {
          throw new Error(`File not found: ${filePath}`);
        }

        const content = await readFile(filePath, encoding as BufferEncoding);

        return {
          content: [
            {
              type: "text",
              text: content.toString(),
            },
          ],
        };
      }

      case "write_file": {
        if (!args || typeof args.path !== "string" || typeof args.content !== "string") {
          throw new Error("Missing required parameters: path, content");
        }

        const filePath = validateFilePath(args.path);
        const createDir = args.createDir === true;

        if (createDir) {
          const dir = filePath.substring(0, filePath.lastIndexOf("/"));
          if (dir && !existsSync(dir)) {
            await mkdir(dir, { recursive: true });
          }
        }

        await writeFile(filePath, args.content, "utf8");

        return {
          content: [
            {
              type: "text",
              text: `File written successfully: ${filePath}`,
            },
          ],
        };
      }

      case "list_directory": {
        if (!args || typeof args.path !== "string") {
          throw new Error("Missing required parameter: path");
        }

        const dirPath = validateFilePath(args.path);
        const recursive = args.recursive === true;

        if (!existsSync(dirPath)) {
          throw new Error(`Directory not found: ${dirPath}`);
        }

        const stats = await stat(dirPath);
        if (!stats.isDirectory()) {
          throw new Error(`Path is not a directory: ${dirPath}`);
        }

        const items = await readdir(dirPath);
        const results: Array<{ name: string; type: string; path: string }> = [];

        for (const item of items) {
          const itemPath = join(dirPath, item);
          const itemStats = await stat(itemPath);
          results.push({
            name: item,
            type: itemStats.isDirectory() ? "directory" : "file",
            path: itemPath,
          });
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(results, null, 2),
            },
          ],
        };
      }

      case "delete_file": {
        if (!args || typeof args.path !== "string") {
          throw new Error("Missing required parameter: path");
        }

        const filePath = validateFilePath(args.path);

        if (!existsSync(filePath)) {
          throw new Error(`File not found: ${filePath}`);
        }

        await unlink(filePath);

        return {
          content: [
            {
              type: "text",
              text: `File deleted successfully: ${filePath}`,
            },
          ],
        };
      }

      case "file_info": {
        if (!args || typeof args.path !== "string") {
          throw new Error("Missing required parameter: path");
        }

        const filePath = validateFilePath(args.path);

        if (!existsSync(filePath)) {
          throw new Error(`File not found: ${filePath}`);
        }

        const stats = await stat(filePath);
        const info = {
          path: filePath,
          size: stats.size,
          isDirectory: stats.isDirectory(),
          isFile: stats.isFile(),
          created: stats.birthtime.toISOString(),
          modified: stats.mtime.toISOString(),
          accessed: stats.atime.toISOString(),
        };

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(info, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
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

// List resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  try {
    const files = await readdir(BASE_DIR);
    const resources = [];

    for (const file of files) {
      const filePath = join(BASE_DIR, file);
      const stats = await stat(filePath);
      
      if (stats.isFile() && ALLOWED_EXTENSIONS.includes(extname(file))) {
        resources.push({
          uri: `file://${filePath}`,
          name: file,
          description: `File: ${file}`,
          mimeType: getMimeType(filePath),
        });
      }
    }

    return { resources };
  } catch (error) {
    console.error("Error listing resources:", error);
    return { resources: [] };
  }
});

// Read resources
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  try {
    if (!uri.startsWith("file://")) {
      throw new Error(`Unsupported URI scheme: ${uri}`);
    }

    const filePath = validateFilePath(uri);

    if (!existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    const content = await readFile(filePath, "utf8");
    const mimeType = getMimeType(filePath);

    return {
      contents: [
        {
          uri,
          mimeType,
          text: content,
        },
      ],
    };
  } catch (error) {
    throw new Error(`Error reading resource: ${error instanceof Error ? error.message : String(error)}`);
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`File System MCP server running on stdio (base directory: ${BASE_DIR})`);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
