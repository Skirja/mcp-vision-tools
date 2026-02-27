# MCP Vision Tools

MCP server yang menyediakan 7 tools untuk analisis gambar menggunakan OpenAI-compatible API. Berjalan secara lokal dan dapat digunakan dengan berbagai AI agent yang mendukung Model Context Protocol (MCP).

## Features

- **7 Vision Tools** untuk berbagai kebutuhan analisis gambar
- **Multi-provider support** - OpenAI, OpenRouter, Azure, Ollama, dll
- **Local processing** - Gambar diproses secara lokal sebelum dikirim ke API
- **Comprehensive validation** - Validasi format, ukuran, dan dimensi gambar
- **Error handling** - Penanganan error yang informatif dan user-friendly

## Installation

```bash
# Clone repository
git clone <repository-url>
cd mcp-vision-tools

# Install dependencies
npm install

# Build
npm run build
```

## Configuration

Set environment variables:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | Yes | - | API key untuk OpenAI-compatible provider |
| `OPENAI_MODEL` | Yes | - | Model name (e.g., `gpt-4o`, `claude-3-sonnet`) |
| `OPENAI_BASE_URL` | No | `https://api.openai.com/v1` | Custom base URL untuk provider lain |
| `OPENAI_MAX_TOKENS` | No | `4096` | Maximum tokens untuk response |

## Usage with AI Agents

### Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "mcp-vision-tools": {
      "command": "node",
      "args": ["/path/to/mcp-vision-tools/build/index.js"],
      "env": {
        "OPENAI_API_KEY": "your_api_key",
        "OPENAI_MODEL": "gpt-4o"
      }
    }
  }
}
```

### OpenRouter

```json
{
  "env": {
    "OPENAI_API_KEY": "your_openrouter_key",
    "OPENAI_MODEL": "anthropic/claude-3.5-sonnet",
    "OPENAI_BASE_URL": "https://openrouter.ai/api/v1"
  }
}
```

### Azure OpenAI

```json
{
  "env": {
    "OPENAI_API_KEY": "your_azure_key",
    "OPENAI_MODEL": "gpt-4o",
    "OPENAI_BASE_URL": "https://your-resource.openai.azure.com/openai/deployments/gpt-4o"
  }
}
```

### Ollama (Local LLM)

```json
{
  "env": {
    "OPENAI_API_KEY": "ollama",
    "OPENAI_MODEL": "llava",
    "OPENAI_BASE_URL": "http://localhost:11434/v1"
  }
}
```

## Available Tools

### 1. `image_analysis`

General-purpose image understanding untuk analisis gambar umum.

**Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `image_path` | string | Yes | - | Path ke file gambar lokal |
| `analysis_prompt` | string | Yes | - | Pertanyaan atau instruksi analisis |
| `detail_level` | string | No | `medium` | Level detail: `low`, `medium`, `high` |

**Example:**
```
User: Analyze this image and tell me what objects are present
Tool: image_analysis
Input: {
  "image_path": "/home/user/photos/room.jpg",
  "analysis_prompt": "List all objects visible in this image and describe the scene",
  "detail_level": "high"
}
```

---

### 2. `extract_text_from_screenshot`

OCR untuk mengekstrak text dari screenshot (code, terminal, document, dll).

**Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `image_path` | string | Yes | - | Path ke file gambar lokal |
| `text_type` | string | No | `general` | Tipe: `code`, `terminal`, `document`, `general` |
| `preserve_formatting` | boolean | No | `true` | Pertahankan formatting |
| `language_hint` | string | No | - | Hint bahasa untuk code (e.g., `python`) |

**Example:**
```
User: Extract the code from this screenshot
Tool: extract_text_from_screenshot
Input: {
  "image_path": "/home/user/screenshots/code.png",
  "text_type": "code",
  "language_hint": "typescript"
}
```

---

### 3. `ui_to_artifact`

Konversi UI screenshot menjadi code, specs, atau description.

**Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `image_path` | string | Yes | - | Path ke file gambar lokal |
| `output_type` | string | No | `code` | Output: `code`, `specs`, `description` |
| `framework` | string | No | `tailwind` | Framework: `html-css`, `tailwind`, `react` |
| `detail_level` | string | No | `standard` | Detail: `minimal`, `standard`, `detailed` |

**Example:**
```
User: Convert this UI design to React code
Tool: ui_to_artifact
Input: {
  "image_path": "/home/user/designs/dashboard.png",
  "output_type": "code",
  "framework": "react",
  "detail_level": "detailed"
}
```

---

### 4. `diagnose_error_screenshot`

Analisis error screenshot dan memberikan solusi.

**Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `image_path` | string | Yes | - | Path ke file gambar lokal |
| `error_context` | string | No | `auto` | Context: `console`, `browser`, `ide`, `app-ui`, `auto` |
| `include_fix` | boolean | No | `true` | Sertakan solusi |
| `codebase_context` | string | No | - | Context tentang codebase |

**Example:**
```
User: Help me fix this error
Tool: diagnose_error_screenshot
Input: {
  "image_path": "/home/user/screenshots/error.png",
  "error_context": "browser",
  "include_fix": true,
  "codebase_context": "Next.js 14 app with TypeScript"
}
```

---

### 5. `understand_technical_diagram`

Interpretasi diagram teknis (UML, ER, architecture, flow, network).

**Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `image_path` | string | Yes | - | Path ke file gambar lokal |
| `diagram_type` | string | No | `auto` | Tipe: `uml`, `er`, `architecture`, `flow`, `network`, `auto` |
| `output_format` | string | No | `description` | Format: `description`, `mermaid`, `json-spec` |
| `detail_level` | string | No | `detailed` | Detail: `overview`, `detailed` |

**Example:**
```
User: Convert this ER diagram to Mermaid code
Tool: understand_technical_diagram
Input: {
  "image_path": "/home/user/diagrams/er.png",
  "diagram_type": "er",
  "output_format": "mermaid"
}
```

---

### 6. `analyze_data_visualization`

Analisis chart dan dashboard untuk insights dan trends.

**Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `image_path` | string | Yes | - | Path ke file gambar lokal |
| `analysis_type` | string | No | `full` | Tipe: `summary`, `insights`, `data-extraction`, `full` |
| `include_recommendations` | boolean | No | `true` | Sertakan rekomendasi |

**Example:**
```
User: What insights can you get from this chart?
Tool: analyze_data_visualization
Input: {
  "image_path": "/home/user/charts/sales.png",
  "analysis_type": "insights",
  "include_recommendations": true
}
```

---

### 7. `ui_diff_check`

Compare dua UI screenshot untuk mendeteksi perbedaan.

**Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `images` | array | Yes | - | Array 2 gambar: `[{path, label?}, {path, label?}]` |
| `comparison_mode` | string | No | `both` | Mode: `visual`, `semantic`, `both` |
| `sensitivity` | string | No | `medium` | Sensitivity: `low`, `medium`, `high` |

**Example:**
```
User: Compare these two UI screenshots
Tool: ui_diff_check
Input: {
  "images": [
    { "path": "/home/user/before.png", "label": "Before" },
    { "path": "/home/user/after.png", "label": "After" }
  ],
  "comparison_mode": "both",
  "sensitivity": "high"
}
```

## Supported Image Formats

| Format | Extension | MIME Type |
|--------|-----------|-----------|
| PNG | `.png` | `image/png` |
| JPEG | `.jpg`, `.jpeg` | `image/jpeg` |
| WebP | `.webp` | `image/webp` |
| GIF | `.gif` | `image/gif` |

## Validation Rules

- **Max file size:** 20MB
- **Min dimensions:** 10x10 pixels
- **Max dimensions:** 20000x20000 pixels
- **Max prompt length:** 10000 characters

## Scripts

```bash
npm run build    # Build TypeScript to JavaScript
npm run dev      # Watch mode for development
npm run start    # Run the server
npm run clean    # Remove build directory
```

## Error Handling

Server memberikan error messages yang informatif untuk berbagai kasus:

| Error | Description |
|-------|-------------|
| `FILE_NOT_FOUND` | File gambar tidak ditemukan |
| `FILE_NOT_READABLE` | File tidak dapat dibaca (permission issue) |
| `INVALID_FORMAT` | Format gambar tidak didukung |
| `FILE_TOO_LARGE` | File melebihi 20MB |
| `IMAGE_CORRUPTED` | File gambar rusak |
| `API_KEY_MISSING` | API key tidak diset |
| `MODEL_NOT_SET` | Model tidak diset |
| `API_ERROR` | Error dari API provider |
| `RATE_LIMIT` | Rate limit exceeded |
| `TIMEOUT` | Request timeout |

## Security

- Path traversal prevention
- API key tidak di-log
- Input sanitization
- Resource limits enforcement

## Requirements

- Node.js >= 18.0.0
- OpenAI-compatible API access

## License

MIT
