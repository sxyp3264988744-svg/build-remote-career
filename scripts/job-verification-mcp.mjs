#!/usr/bin/env node
import readline from "node:readline";
import {
  discoverRemoteBoardJobs,
  inspectUrl,
  listAtsJobs,
  verifyAtsJobUrl
} from "./job-verification-core.mjs";
import { discoverPublicSources, JOBSPY_SOURCES } from "./public-source-poc.mjs";
import { listJobSources } from "./source-catalog.mjs";

const PROTOCOL_VERSION = "2025-03-26";
let negotiatedProtocolVersion = PROTOCOL_VERSION;

const tools = [
  {
    name: "list_job_sources",
    description: "List every job source supported by the plugin and disclose whether it is automated public search, company-board ATS search, public browser search, or authenticated Chrome search.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", enum: ["general", "remote_board", "official_ats", "limited_public_platform", "specialist"] },
        mode: { type: "string" }
      },
      additionalProperties: false
    }
  },
  {
    name: "discover_public_jobs",
    description: "Search selected public job boards through resilient JobSpy adapters, deduplicate cross-platform reposts, and verify recognized official ATS direct URLs. Each source reports success, empty, or blocked/error independently.",
    inputSchema: {
      type: "object",
      required: ["query"],
      properties: {
        query: { type: "string" },
        location: { type: "string", default: "United States" },
        sources: { type: "array", items: { type: "string", enum: JOBSPY_SOURCES }, default: JOBSPY_SOURCES },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 25 }
      },
      additionalProperties: false
    }
  },
  {
    name: "discover_remote_jobs",
    description: "Discover leads from Remotive, Remote OK, Himalayas, or 4 Day Week public feeds. Results are discovery-only until their canonical employer or ATS URL passes verification.",
    inputSchema: {
      type: "object",
      properties: {
        source: { type: "string", enum: ["remotive", "remoteok", "himalayas", "4dayweek"], default: "remotive" },
        query: { type: "string", description: "Keywords such as video editor content creator intern." },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 20 }
      },
      additionalProperties: false
    }
  },
  {
    name: "search_ats_board",
    description: "Search one employer's current published jobs through a supported official public ATS job-board API.",
    inputSchema: {
      type: "object",
      required: ["provider", "board"],
      properties: {
        provider: { type: "string", enum: ["lever", "greenhouse", "ashby", "smartrecruiters", "recruitee", "workable"] },
        board: { type: "string", description: "Employer board/site slug from its public ATS URL." },
        region: { type: "string", enum: ["global", "eu"], default: "global" },
        query: { type: "string" },
        remoteOnly: { type: "boolean", default: false },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 50 }
      },
      additionalProperties: false
    }
  },
  {
    name: "verify_ats_job_url",
    description: "Verify an exact supported ATS job URL against the current-published list, reject redirects/expired URLs and identity mismatches, then check its role detail and application URLs. Only verified=true may enter the shortlist.",
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: {
        url: { type: "string", format: "uri" },
        expectedTitle: { type: "string" },
        expectedCompany: { type: "string" },
        expectedLocation: { type: "string" },
        discoverySources: { type: "array", items: { type: "string" } }
      },
      additionalProperties: false
    }
  },
  {
    name: "inspect_job_url",
    description: "Perform a live HTTP check for a non-ATS job URL and scan for common closure messages. This is supporting evidence only and cannot by itself prove that a job is currently open.",
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: {
        url: { type: "string", format: "uri" }
      },
      additionalProperties: false
    }
  }
];

function result(value) {
  return {
    content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
    structuredContent: Array.isArray(value) ? { items: value } : value
  };
}

async function callTool(name, args) {
  if (name === "list_job_sources") return result(listJobSources(args || {}));
  if (name === "discover_public_jobs") return result(await discoverPublicSources({
    ...(args || {}),
    python: process.env.BUILD_REMOTE_CAREER_JOBSPY_PYTHON || "python3"
  }));
  if (name === "discover_remote_jobs") return result(await discoverRemoteBoardJobs({ source: "remotive", ...(args || {}) }));
  if (name === "search_ats_board") return result(await listAtsJobs(args || {}));
  if (name === "verify_ats_job_url") return result(await verifyAtsJobUrl(args?.url, {
    title: args?.expectedTitle, company: args?.expectedCompany, location: args?.expectedLocation,
    discoverySources: args?.discoverySources || []
  }));
  if (name === "inspect_job_url") return result(await inspectUrl(args?.url));
  throw new Error(`Unknown tool: ${name}`);
}

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
input.on("line", async (line) => {
  if (!line.trim()) return;
  let message;
  try {
    message = JSON.parse(line);
    if (message.method === "initialize") {
      negotiatedProtocolVersion = message.params?.protocolVersion || PROTOCOL_VERSION;
      send({
        jsonrpc: "2.0",
        id: message.id,
        result: {
          protocolVersion: negotiatedProtocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "build-remote-career", version: "0.1.0" }
        }
      });
    } else if (message.method === "tools/list") {
      send({ jsonrpc: "2.0", id: message.id, result: { tools } });
    } else if (message.method === "tools/call") {
      const toolResult = await callTool(message.params?.name, message.params?.arguments || {});
      send({ jsonrpc: "2.0", id: message.id, result: toolResult });
    } else if (message.id !== undefined) {
      send({
        jsonrpc: "2.0",
        id: message.id,
        error: { code: -32601, message: `Method not found: ${message.method}` }
      });
    }
  } catch (error) {
    if (message?.id !== undefined) {
      send({
        jsonrpc: "2.0",
        id: message.id,
        error: { code: -32000, message: error instanceof Error ? error.message : String(error) }
      });
    }
  }
});
