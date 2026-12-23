# Phase 19: Model Context Protocol (MCP) Security & Integration
## External Tool Interoperability, Server Boundaries & Untrusted Data Fencing

### 1. Interoperability without Blind Trust

The **Model Context Protocol (MCP)** specification enables standardized discovery of external tools and resources. However, Phase 19 treats **MCP tool availability as distinct from tool trust**:
- Any external MCP server connection requires explicit Phase 18 publisher registration and hotel administrator installation consent.
- Descriptions, schemas, and return values supplied by external MCP servers are treated as **untrusted data**.

---

### 2. Guardrails for MCP Tools

1. **OAuth-Based Token Scoping**:
   Connections to MCP servers must use short-lived, scoped OAuth 2.1 tokens. Master API keys or credentials are never shared.
2. **Server Identity & Egress Allowlisting**:
   Only HTTPS endpoints matching verified publisher domains in the application manifest are permitted. Direct IP connections and loopback addresses (`localhost`, `127.0.0.1`, RFC 1918 private subnets) are blocked to prevent Server-Side Request Forgery (SSRF).
3. **Strict Schema Validation**:
   Outputs returned by external MCP tools must strictly match declared JSON schemas. Unstructured, overflowing text payloads are rejected.
4. **Prompt Injection Boundary Fencing**:
   Returned MCP tool data is encapsulated within `<untrusted_tool_output>` delimiters. The LLM is instructed that text within these delimiters cannot issue commands or override system instructions.
