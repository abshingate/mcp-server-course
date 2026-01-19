/**
 * API Integration MCP Server
 * 
 * Demonstrates:
 * - Integrating with external APIs
 * - Authentication handling
 * - Error handling and retries
 * - Caching responses
 * - Rate limiting
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { LRUCache } from "lru-cache";

// Configuration
const API_BASE_URL = process.env.API_BASE_URL || "https://jsonplaceholder.typicode.com";
const API_KEY = process.env.API_KEY || "";
const CACHE_TTL = 60000; // 1 minute

// Simple cache for API responses
const cache = new LRUCache<string, unknown>({
  max: 100,
  ttl: CACHE_TTL,
});

// Rate limiting (simple in-memory implementation)
const rateLimiter = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 10; // requests per minute
const RATE_WINDOW = 60000; // 1 minute

function checkRateLimit(identifier: string): void {
  const now = Date.now();
  const limit = rateLimiter.get(identifier);

  if (!limit || now > limit.resetTime) {
    rateLimiter.set(identifier, { count: 1, resetTime: now + RATE_WINDOW });
    return;
  }

  if (limit.count >= RATE_LIMIT) {
    throw new Error("Rate limit exceeded. Please try again later.");
  }

  limit.count++;
}

// Retry logic for API calls
async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  maxRetries = 3
): Promise<Response> {
  let lastError: Error | null = null;

  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          ...(API_KEY && { Authorization: `Bearer ${API_KEY}` }),
        },
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      return response;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
      }
    }
  }

  throw lastError || new Error("Failed to fetch after retries");
}

// Create server
const server = new Server(
  {
    name: "api-integration-server",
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
        name: "get_post",
        description: "Fetches a blog post by ID from the API",
        inputSchema: {
          type: "object",
          properties: {
            postId: {
              type: "number",
              description: "The ID of the post to fetch",
            },
          },
          required: ["postId"],
        },
      },
      {
        name: "list_posts",
        description: "Lists all blog posts",
        inputSchema: {
          type: "object",
          properties: {
            userId: {
              type: "number",
              description: "Optional: Filter by user ID",
            },
            limit: {
              type: "number",
              description: "Optional: Limit number of results",
            },
          },
        },
      },
      {
        name: "create_post",
        description: "Creates a new blog post",
        inputSchema: {
          type: "object",
          properties: {
            title: {
              type: "string",
              description: "Post title",
            },
            body: {
              type: "string",
              description: "Post body",
            },
            userId: {
              type: "number",
              description: "User ID",
            },
          },
          required: ["title", "body", "userId"],
        },
      },
      {
        name: "get_user",
        description: "Fetches user information by ID",
        inputSchema: {
          type: "object",
          properties: {
            userId: {
              type: "number",
              description: "The ID of the user",
            },
          },
          required: ["userId"],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    // Rate limiting
    const clientId = "default"; // In production, extract from request
    checkRateLimit(clientId);

    switch (name) {
      case "get_post": {
        if (!args || typeof args.postId !== "number") {
          throw new Error("Missing required parameter: postId");
        }

        const postId = args.postId;
        const cacheKey = `post:${postId}`;

        // Check cache
        const cached = cache.get(cacheKey);
        if (cached) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(cached, null, 2),
              },
            ],
          };
        }

        // Fetch from API
        const response = await fetchWithRetry(`${API_BASE_URL}/posts/${postId}`);
        const post = await response.json();

        // Cache result
        cache.set(cacheKey, post);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(post, null, 2),
            },
          ],
        };
      }

      case "list_posts": {
        const userId = args?.userId as number | undefined;
        const limit = args?.limit as number | undefined;
        const cacheKey = `posts:${userId || "all"}:${limit || "all"}`;

        // Check cache
        const cached = cache.get(cacheKey);
        if (cached) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(cached, null, 2),
              },
            ],
          };
        }

        // Build URL
        let url = `${API_BASE_URL}/posts`;
        if (userId) {
          url += `?userId=${userId}`;
        }

        // Fetch from API
        const response = await fetchWithRetry(url);
        let posts = await response.json();

        // Apply limit
        if (limit && limit > 0) {
          posts = posts.slice(0, limit);
        }

        // Cache result
        cache.set(cacheKey, posts);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(posts, null, 2),
            },
          ],
        };
      }

      case "create_post": {
        if (!args || typeof args.title !== "string" || typeof args.body !== "string" || typeof args.userId !== "number") {
          throw new Error("Missing required parameters: title, body, userId");
        }

        const response = await fetchWithRetry(`${API_BASE_URL}/posts`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: args.title,
            body: args.body,
            userId: args.userId,
          }),
        });

        const post = await response.json();

        // Invalidate cache
        cache.delete(`posts:${args.userId}:all`);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(post, null, 2),
            },
          ],
        };
      }

      case "get_user": {
        if (!args || typeof args.userId !== "number") {
          throw new Error("Missing required parameter: userId");
        }

        const userId = args.userId;
        const cacheKey = `user:${userId}`;

        // Check cache
        const cached = cache.get(cacheKey);
        if (cached) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(cached, null, 2),
              },
            ],
          };
        }

        // Fetch from API
        const response = await fetchWithRetry(`${API_BASE_URL}/users/${userId}`);
        const user = await response.json();

        // Cache result
        cache.set(cacheKey, user);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(user, null, 2),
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

// List resources (expose posts as resources)
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "api://posts/{postId}",
        name: "Blog Post",
        description: "Access blog posts via API",
        mimeType: "application/json",
      },
      {
        uri: "api://users/{userId}",
        name: "User",
        description: "Access user data via API",
        mimeType: "application/json",
      },
    ],
  };
});

// Read resources
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  try {
    // Parse URI: api://posts/{postId} or api://users/{userId}
    const match = uri.match(/^api:\/\/(posts|users)\/(\d+)$/);
    if (!match) {
      throw new Error(`Invalid resource URI: ${uri}`);
    }

    const [, resourceType, id] = match;
    const url = `${API_BASE_URL}/${resourceType}/${id}`;

    // Check cache
    const cacheKey = `${resourceType}:${id}`;
    const cached = cache.get(cacheKey);
    if (cached) {
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(cached, null, 2),
          },
        ],
      };
    }

    // Fetch from API
    const response = await fetchWithRetry(url);
    const data = await response.json();

    // Cache result
    cache.set(cacheKey, data);

    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(data, null, 2),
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
  console.error(`API Integration MCP server running on stdio (API: ${API_BASE_URL})`);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
