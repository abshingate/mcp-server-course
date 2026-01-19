# Module 4: Resources

## Learning Objectives

By the end of this module, you will:
- Understand what resources are and when to use them
- Implement resource discovery and reading
- Handle resource templates and URIs
- Implement resource writing (when supported)
- Optimize resource access with caching

## What are Resources?

Resources are data sources that can be read (and sometimes written) by the AI assistant. Unlike tools that perform actions, resources provide access to data.

**Use Resources When:**
- Exposing file system contents
- Providing database records
- Accessing API data
- Reading configuration files
- Accessing any structured data

**Use Tools When:**
- Performing actions (create, delete, modify)
- Executing commands
- Triggering workflows
- Operations with side effects

## Basic Resource Implementation

### 1. List Resources

First, tell the client what resources are available:

```typescript
import { ListResourcesRequestSchema } from "@modelcontextprotocol/sdk/types.js";

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "file:///path/to/file.txt",
        name: "Example File",
        description: "A sample text file",
        mimeType: "text/plain",
      },
    ],
  };
});
```

### 2. Read Resources

Handle resource read requests:

```typescript
import { ReadResourceRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { readFile } from "fs/promises";

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  if (uri.startsWith("file://")) {
    const filePath = uri.replace("file://", "");
    const content = await readFile(filePath, "utf8");
    
    return {
      contents: [
        {
          uri,
          mimeType: "text/plain",
          text: content,
        },
      ],
    };
  }

  throw new Error(`Unsupported URI scheme: ${uri}`);
});
```

## Resource Templates

Templates allow dynamic resource URIs with variables:

### Example: File System Resources

```typescript
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "file:///{path}",
        name: "File System Resource",
        description: "Access files on the local file system",
        mimeType: "text/plain",
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  
  // Parse template: file:///{path}
  const match = uri.match(/^file:\/\/(.+)$/);
  if (!match) {
    throw new Error(`Invalid file URI: ${uri}`);
  }
  
  const filePath = decodeURIComponent(match[1]);
  const content = await readFile(filePath, "utf8");
  
  return {
    contents: [
      {
        uri,
        mimeType: getMimeType(filePath),
        text: content,
      },
    ],
  };
});
```

## Advanced Resource Patterns

### 1. Directory Listing as Resources

```typescript
import { readdir, stat } from "fs/promises";
import { join } from "path";

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  const baseDir = process.cwd();
  const files = await readdir(baseDir);
  
  const resources = await Promise.all(
    files.map(async (file) => {
      const filePath = join(baseDir, file);
      const stats = await stat(filePath);
      
      return {
        uri: `file://${filePath}`,
        name: file,
        description: stats.isDirectory() ? "Directory" : "File",
        mimeType: stats.isDirectory() ? "application/x-directory" : getMimeType(file),
      };
    })
  );
  
  return { resources };
});
```

### 2. Database Resources

```typescript
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "db://users/{userId}",
        name: "User Record",
        description: "Access user data from database",
        mimeType: "application/json",
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  
  const match = uri.match(/^db:\/\/users\/(.+)$/);
  if (!match) {
    throw new Error(`Invalid database URI: ${uri}`);
  }
  
  const userId = match[1];
  const user = await db.getUser(userId);
  
  return {
    contents: [
      {
        uri,
        mimeType: "application/json",
        text: JSON.stringify(user, null, 2),
      },
    ],
  };
});
```

### 3. API Resources

```typescript
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "api://posts/{postId}",
        name: "Blog Post",
        description: "Access blog post content",
        mimeType: "application/json",
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  
  const match = uri.match(/^api:\/\/posts\/(.+)$/);
  if (!match) {
    throw new Error(`Invalid API URI: ${uri}`);
  }
  
  const postId = match[1];
  const response = await fetch(`https://api.example.com/posts/${postId}`);
  const post = await response.json();
  
  return {
    contents: [
      {
        uri,
        mimeType: "application/json",
        text: JSON.stringify(post, null, 2),
      },
    ],
  };
});
```

## Writing Resources

Some resources support writing. Enable this capability:

```typescript
const server = new Server(
  {
    name: "file-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      resources: {
        subscribe: true,  // Enable resource updates
      },
    },
  }
);
```

### Implement Write Handler

```typescript
import { WriteResourceRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { writeFile } from "fs/promises";

server.setRequestHandler(WriteResourceRequestSchema, async (request) => {
  const { uri, contents } = request.params;
  
  if (uri.startsWith("file://")) {
    const filePath = uri.replace("file://", "");
    const content = contents[0]?.text || "";
    
    await writeFile(filePath, content, "utf8");
    
    return {
      contents: [
        {
          uri,
          mimeType: contents[0]?.mimeType || "text/plain",
          text: content,
        },
      ],
    };
  }
  
  throw new Error(`Unsupported URI for writing: ${uri}`);
});
```

## Resource Caching

Optimize performance with caching:

```typescript
import { LRUCache } from "lru-cache";

const resourceCache = new LRUCache<string, string>({
  max: 100,
  ttl: 60000, // 1 minute
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  
  // Check cache
  const cached = resourceCache.get(uri);
  if (cached) {
    return {
      contents: [
        {
          uri,
          mimeType: "text/plain",
          text: cached,
        },
      ],
    };
  }
  
  // Fetch and cache
  const content = await fetchResource(uri);
  resourceCache.set(uri, content);
  
  return {
    contents: [
      {
        uri,
        mimeType: "text/plain",
        text: content,
      },
    ],
  };
});
```

## MIME Type Detection

Properly detect MIME types:

```typescript
import { extname } from "path";

function getMimeType(filePath: string): string {
  const ext = extname(filePath).toLowerCase();
  const mimeTypes: Record<string, string> = {
    ".txt": "text/plain",
    ".json": "application/json",
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".gif": "image/gif",
    ".pdf": "application/pdf",
  };
  
  return mimeTypes[ext] || "application/octet-stream";
}
```

## Resource Subscriptions

Enable real-time updates:

```typescript
const server = new Server(
  {
    name: "realtime-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      resources: {
        subscribe: true,
      },
    },
  }
);

// Notify clients when resources change
async function notifyResourceChange(uri: string) {
  await server.notify({
    method: "resources/updated",
    params: {
      resources: [uri],
    },
  });
}
```

## Best Practices

1. **Use descriptive URIs**: Make URIs self-documenting
2. **Support templates**: Allow dynamic resource access
3. **Handle errors gracefully**: Return clear error messages
4. **Cache appropriately**: Balance freshness with performance
5. **Set correct MIME types**: Help clients process content correctly
6. **Validate URIs**: Ensure security and prevent path traversal
7. **Document resources**: Clear descriptions help AI assistants

## Security Considerations

### Path Traversal Prevention

```typescript
import { resolve, relative } from "path";

function validateFilePath(uri: string, baseDir: string): string {
  const filePath = uri.replace("file://", "");
  const resolved = resolve(baseDir, filePath);
  const relativePath = relative(baseDir, resolved);
  
  if (relativePath.startsWith("..")) {
    throw new Error("Path traversal not allowed");
  }
  
  return resolved;
}
```

### Access Control

```typescript
const allowedPaths = ["/safe/directory", "/another/safe/path"];

function isPathAllowed(filePath: string): boolean {
  return allowedPaths.some(allowed => filePath.startsWith(allowed));
}

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  const filePath = validateFilePath(uri, process.cwd());
  
  if (!isPathAllowed(filePath)) {
    throw new Error("Access denied to this resource");
  }
  
  // Read resource...
});
```

## Exercise

Create a configuration management server that:

1. Lists configuration files as resources (`config://{name}`)
2. Reads configuration files (JSON, YAML, TOML)
3. Writes configuration files (with validation)
4. Supports watching for changes
5. Implements caching

**Requirements:**
- Support multiple config formats
- Validate configuration schemas
- Prevent access to sensitive configs
- Cache parsed configurations

**Solution**: See `exercises/04-config-server/` for a complete solution.

## Next Steps

- Move to **Module 5** to learn about Prompts
- Review the file system server example
- Experiment with different resource patterns

---

**Excellent progress!** You now understand resources! 📚
