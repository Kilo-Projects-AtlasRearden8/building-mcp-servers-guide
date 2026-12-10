# Tool Schemas: Teaching Your MCP Server's Tools to an AI

## What this chapter covers

A tool schema is the menu description for something your MCP server can do. It tells an AI client the tool's name, what it is for, and exactly what information it needs to run. Without a schema, the client has no idea your server offers a tool at all. With a good schema, the AI assistant can look at a user's question, decide your echo or add tool is the right choice, and send the correct information.

This chapter explains tool schemas from the ground up. You will learn what each field means, how to write schemas for real tools, how JSON Schema types work, and how to avoid the most common mistakes. Every example is written in plain English, and every schema is one you can copy into the starter server from `05-starter-server.md`.

Read `01-welcome.md` and `02-stdio-vs-http.md` first if you have not already.

## Why schemas exist

Imagine hiring an assistant who has never seen your kitchen. You say, "Make me a sandwich." The assistant might ask: what kind of bread? What fillings? How many? Without answers, the assistant cannot help. With answers, they can make exactly what you want.

An MCP server's tools work the same way. Your server might offer a tool called `add` that adds two numbers. The AI assistant knows the tool exists because your server listed it in `tools/list`. But the assistant does not know which numbers to add until you tell it through the schema.

The schema is the contract between your server and the AI client. It says:

- This tool is called `add`.
- It adds two numbers together.
- It needs two pieces of information, called `a` and `b`.
- Both `a` and `b` must be numbers.
- Both are required.

When the user asks, "What is 23 plus 47?", the assistant reads your schema, recognizes that `add` fits, and sends `{"a": 23, "b": 47}`. Your server adds them and returns 70.

Schemas exist because AI assistants are general-purpose. They do not come pre-programmed with knowledge of your server. The schema is how you introduce your server's capabilities in a language the assistant understands.

## The anatomy of a tool schema

Every tool in your MCP server's `tools/list` response has four fields:

1. **name** — a short identifier the client uses to call the tool.
2. **description** — a plain-English explanation of what the tool does.
3. **inputSchema** — a JSON Schema object describing what information the tool needs.
4. *(MCP servers may also include `outputSchema`, but this guide focuses on `inputSchema`, which is what every beginner needs.)*

Here is the schema for a simple echo tool that repeats text back:

```json
{
  "name": "echo",
  "description": "Repeats the given text back to the caller. Useful for testing that an MCP connection is working.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "text": {
        "type": "string",
        "description": "The text to echo back."
      }
    },
    "required": ["text"]
  }
}
```

And here is the schema for the add tool:

```json
{
  "name": "add",
  "description": "Adds two numbers together and returns the sum.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "a": {
        "type": "number",
        "description": "The first number to add."
      },
      "b": {
        "type": "number",
        "description": "The second number to add."
      }
    },
    "required": ["a", "b"]
  }
}
```

Let us break down each piece.

### name

The name is how the client refers to your tool when it calls it. It must be a string. MCP recommends lowercase letters, numbers, and underscores only. Do not use spaces.

Good names: `echo`, `add`, `read_file`, `search_inventory`, `format_listing`.

Bad names: `Add Numbers`, `read-file!`, `my tool`.

The name appears in two places: in `tools/list` so the client knows the tool exists, and in `tools/call` when the client asks your server to run it.

### description

The description is written for the AI assistant, not for a human reading your code. It should be one or two sentences that explain what the tool does and when to use it. A good description helps the assistant choose your tool at the right moment.

Compare these two descriptions for the same tool:

Weak: "Reads files."

Strong: "Reads the contents of a text file from the local drafts folder. Use this when the user asks about the contents of a book chapter, a manuscript, or any file in the drafts directory."

The weak description is technically true but vague. The strong description tells the assistant exactly what the tool reads, where it reads from, and when it is appropriate. When you write your own schemas, err on the side of being specific.

### inputSchema

The `inputSchema` uses JSON Schema, a standard format for describing the shape of data. Every input schema in this guide starts the same way:

```json
{
  "type": "object",
  "properties": { ... },
  "required": [ ... ]
}
```

- **type: "object"** means the input is a JSON object — a collection of named fields.
- **properties** lists each field the tool accepts, with its type and a description.
- **required** lists which fields the caller must provide. Anything not in `required` is optional.

### properties

Each property inside `properties` has a name and a type description. Common types:

- `"type": "string"` — text, such as a name, a file path, or a message.
- `"type": "number"` — a number, whole or decimal.
- `"type": "integer"` — a whole number.
- `"type": "boolean"` — true or false.
- `"type": "array"` — a list of items.

Each property can also have a `description`, which helps the AI assistant understand what to put in that field.

### required

The `required` array lists property names that must be present. If a tool needs both numbers to add them, both are required. If a tool can work with just a text message but also accepts an optional prefix, only the text is required.

## JSON Schema types in detail

JSON Schema is a large standard, but for MCP beginner servers you only need a handful of concepts. Here are the ones you will use most, with examples.

### String

```json
"filename": {
  "type": "string",
  "description": "The name of the file to read, such as chapter1.txt."
}
```

Strings are the most common property type. Use them for text of any length.

### Number

```json
"price": {
  "type": "number",
  "description": "The item's price in dollars."
}
```

Use `number` for any numeric value, including decimals like 19.99.

### Integer

```json
"quantity": {
  "type": "integer",
  "description": "How many copies to list. Must be a whole number."
}
```

Use `integer` when fractional values do not make sense.

### Boolean

```json
"include_tax": {
  "type": "boolean",
  "description": "Whether to include tax in the total."
}
```

### Optional fields

Any property not listed in `required` is optional. The assistant may or may not send it. Your server should handle both cases gracefully.

For example, a search tool might require a query but accept an optional limit:

```json
{
  "name": "search_inventory",
  "description": "Searches the local inventory spreadsheet for items matching a query.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "string",
        "description": "Words to search for."
      },
      "limit": {
        "type": "integer",
        "description": "Maximum number of results to return. Defaults to 10."
      }
    },
    "required": ["query"]
  }
}
```

Here `limit` is optional. Your server code should check whether it was provided and use a default if not.

## Real-world schema examples

Here are schemas for tools a beginner might actually build, written in the spirit of Asdale Dynamics, LLC — practical, local-first, and specific to real work.

### Example 1: Read a manuscript chapter

An author's server offers a tool that reads a chapter file from a local drafts folder:

```json
{
  "name": "read_chapter",
  "description": "Reads the text of a book chapter from the local drafts folder. Use when the user asks about the contents of a specific chapter.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "chapter": {
        "type": "string",
        "description": "The chapter filename, such as chapter3.txt."
      }
    },
    "required": ["chapter"]
  }
}
```

### Example 2: Count words in a text

```json
{
  "name": "count_words",
  "description": "Counts the number of words in a piece of text. Useful for checking KDP manuscript length.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "text": {
        "type": "string",
        "description": "The text to count words in."
      }
    },
    "required": ["text"]
  }
}
```

### Example 3: Format an eBay listing title

```json
{
  "name": "format_listing_title",
  "description": "Formats a clean eBay listing title from a brand, item name, and condition.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "brand": {
        "type": "string",
        "description": "The brand name, such as Nike or Lego."
      },
      "item": {
        "type": "string",
        "description": "The item name, such as Air Max sneakers."
      },
      "condition": {
        "type": "string",
        "description": "The condition, such as New or Used."
      }
    },
    "required": ["brand", "item"]
  }
}
```

Here `condition` is optional. The server can include it if provided, or leave it out if not.

### Example 4: Check shift notes for keywords

A nurse's server scans local shift notes for important terms:

```json
{
  "name": "check_shift_notes",
  "description": "Searches local shift notes for keywords and returns any matches. Education only, not medical advice.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "keyword": {
        "type": "string",
        "description": "The word or phrase to search for."
      }
    },
    "required": ["keyword"]
  }
}
```

Notice the description includes a scope boundary ("Education only, not medical advice"). Descriptions are a good place to set expectations about what a tool can and cannot do.

## How the AI assistant uses your schema

Here is what happens inside a conversation, using the add tool as an example.

The user says: "I need to add 14 and 29. Can you help?"

The assistant looks at the tools available from your MCP server. It sees `add` with the description "Adds two numbers together and returns the sum." It reads the inputSchema and sees it needs `a` and `b`, both numbers, both required.

The assistant constructs a `tools/call` request:

```json
{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"add","arguments":{"a":14,"b":29}}}
```

Your server receives this, reads `a` and `b` from the arguments, adds them, and returns:

```json
{"jsonrpc":"2.0","id":5,"result":{"content":[{"type":"text","text":"43"}]}}
```

The assistant reads the result and tells the user: "14 plus 29 is 43."

Notice what did not happen: the assistant did not need to know your server is written in JavaScript. It did not need to know where your server file lives. It only needed the schema, which told it the name, the purpose, and the required inputs.

## Writing good descriptions

The description field is one of the most important parts of your schema, yet beginners often treat it as an afterthought. Here are guidelines:

**Be specific about what the tool does.** "Reads a file" is weak. "Reads a chapter file from the local drafts folder" tells the assistant when to reach for this tool versus another one.

**Mention constraints.** If a tool only works with files under 1 MB, say so. If it only reads, never writes, say so. Constraints prevent the assistant from using your tool in ways that would fail.

**Set tone and boundaries.** If a tool is for education only — such as a healthcare-worker aid — say so in the description. Asdale Dynamics, LLC builds healthcare-worker AI aids for education only, never medical advice, and the schema descriptions reflect that.

**Keep it to one or two sentences.** Long descriptions are not read more carefully than short ones. Clarity beats length.

## Common schema mistakes

### Mistake 1: Forgetting required fields

If your tool needs two numbers but you forget to list them in `required`, the assistant may call the tool with only one number or none at all. Your server will then crash or return a confusing error. Always list every field your code actually needs.

### Mistake 2: Using the wrong type

If your tool expects a number but you declare `"type": "string"`, the assistant may send text like "twenty-three" instead of `23`. Your server's math will break. Match the JSON Schema type to what your code expects.

### Mistake 3: Names with spaces or special characters

Tool names appear in JSON messages and client configurations. Use lowercase, numbers, and underscores only. `read_chapter` works. `Read Chapter!` does not.

### Mistake 4: Descriptions written for humans instead of assistants

A description like "I wrote this tool on a Tuesday" is harmless but useless. A description like "Searches the local inventory spreadsheet" helps the assistant choose the tool. Write for the AI.

### Mistake 5: Extra properties the code ignores

It is fine to define properties your code does not use yet, but every property in `required` must be handled by your code. If you list a field as required but never read it, you will confuse the assistant and yourself.

## How schemas appear in the starter server

The starter server in `05-starter-server.md` defines its tools as JavaScript objects and converts them to the MCP format when answering `tools/list`. Here is the echo tool definition from that server:

```javascript
{
  name: 'echo',
  description: 'Repeats the given text back to the caller. Useful for testing that an MCP connection is working.',
  inputSchema: {
    type: 'object',
    properties: {
      text: {
        type: 'string',
        description: 'The text to echo back.'
      }
    },
    required: ['text']
  }
}
```

This matches the JSON shown earlier, just written as a JavaScript object. When the MCP client asks for `tools/list`, the server sends these definitions across the connection, and the client stores them for the conversation.

## Testing your schema before connecting a client

You can verify your schema makes sense without an AI client. Ask yourself:

1. If I read only the name and description, do I know what this tool does?
2. If I read the inputSchema, do I know exactly what to send?
3. Is every field my code needs listed in `required`?
4. Are the types correct — numbers where numbers are expected, strings where text is expected?

If the answer to all four is yes, your schema is ready. The automated tests in `04-local-testing.md` can also verify that your server's `tools/list` response matches what your code expects.

## More JSON Schema types you will use

Beyond strings, numbers, integers, and booleans, two more types appear often in beginner MCP servers.

### Array

Use `array` when a tool accepts a list of items:

```json
"tags": {
  "type": "array",
  "description": "Tags to apply to this listing, such as vintage or collectible.",
  "items": {
    "type": "string"
  }
}
```

The `items` field says what kind of things live inside the array. Here, every tag must be a string. Your server code receives this as a JavaScript array and can loop over it.

### Enum (restricted strings)

Sometimes a field should accept only a specific set of values. Use `enum`:

```json
"condition": {
  "type": "string",
  "description": "The condition of the item.",
  "enum": ["new", "like new", "used", "for parts"]
}
```

With `enum`, the assistant knows it must pick one of the listed values rather than inventing its own. This prevents mistakes like sending "Brand New" when your code expects "new".

### Minimum and maximum

For numbers, you can constrain the range:

```json
"quantity": {
  "type": "integer",
  "description": "How many copies to list.",
  "minimum": 1,
  "maximum": 100
}
```

Your server should still validate these values in code, because a poorly behaved client might ignore the schema. The schema tells the assistant what to aim for; your code enforces it.

### Optional fields with defaults

A property not in `required` is optional. The assistant may omit it. Your server should define a default behavior.

For example, a search tool:

```json
{
  "name": "search_inventory",
  "description": "Searches the local inventory spreadsheet for items matching a query.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "string",
        "description": "Words to search for."
      },
      "limit": {
        "type": "integer",
        "description": "Maximum number of results to return. Defaults to 10."
      }
    },
    "required": ["query"]
  }
}
```

Here `limit` is optional. In your server code:

```javascript
const limit = arguments_ && arguments_.limit !== undefined ? arguments_.limit : 10;
```

If the assistant does not send `limit`, your server uses 10. If it sends 5, your server uses 5.

## Additional real-world schema examples

Here are three more schemas suited to the kinds of projects Asdale Dynamics, LLC builds: author tools, reseller tools, and healthcare-worker education aids.

### Track a character in a novel

An author's server keeps a local character list consistent:

```json
{
  "name": "add_character",
  "description": "Adds a character to the local cast list for a novel. Keeps names, roles, and descriptions consistent across chapters.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "description": "The character's name."
      },
      "role": {
        "type": "string",
        "description": "The character's role, such as protagonist or mentor."
      },
      "description": {
        "type": "string",
        "description": "A short description of the character."
      }
    },
    "required": ["name", "role"]
  }
}
```

### Format an Amazon listing

A reseller's server builds a listing title from components:

```json
{
  "name": "build_listing_title",
  "description": "Builds a clean Amazon listing title from brand, item, size, and color.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "brand": {
        "type": "string",
        "description": "The brand name."
      },
      "item": {
        "type": "string",
        "description": "The item name."
      },
      "size": {
        "type": "string",
        "description": "The size, if applicable."
      },
      "color": {
        "type": "string",
        "description": "The color, if applicable."
      }
    },
    "required": ["brand", "item"]
  }
}
```

Only brand and item are required. Size and color are included when relevant.

### Review shift notes for keywords (education only)

A healthcare-worker aid scans local notes for terms, with a clear scope boundary in the description:

```json
{
  "name": "review_shift_notes",
  "description": "Searches local shift notes for keywords and returns matching lines. Education only. Not medical advice and not a substitute for clinical judgment.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "keyword": {
        "type": "string",
        "description": "The word or phrase to search for."
      },
      "max_results": {
        "type": "integer",
        "description": "Maximum number of matching lines to return. Defaults to 20.",
        "minimum": 1,
        "maximum": 100
      }
    },
    "required": ["keyword"]
  }
}
```

## Schema design checklist

Before you add a tool to your server, run its schema through this checklist:

1. **Name:** Is it lowercase, with no spaces or special characters?
2. **Description:** Does it say what the tool does and when to use it? Is it specific enough that an assistant could choose it correctly?
3. **Type:** Is `inputSchema.type` set to `"object"`?
4. **Properties:** Does every input your code needs have a property with the right JSON type?
5. **Required:** Is every property your code actually reads listed in `required`?
6. **Optional defaults:** For every property not in `required`, does your code have a sensible default if it is omitted?
7. **Descriptions:** Does every property have a short description explaining what to put in it?

If you can answer yes to all seven, your schema is ready for the starter server.

## How MCP uses the schema at runtime

The flow is:

1. Your server sends `tools/list` with all schemas.
2. The client stores the schemas.
3. When the user asks a question, the assistant reads the schemas and decides whether a tool applies.
4. The assistant fills in `arguments` according to the schema.
5. Your server receives `tools/call` and uses the arguments.

The schema is the only way the assistant knows your tool exists. If a tool is missing from `tools/list`, the assistant can never call it. If a schema has the wrong type, the assistant sends the wrong data and your tool fails. Investing a few minutes in good schemas prevents hours of confusing debugging later.

## Local links in this guide

- [`01-welcome.md`](./01-welcome.md) — what MCP is and who this guide is for
- [`02-stdio-vs-http.md`](./02-stdio-vs-http.md) — how MCP servers connect to clients
- [`04-local-testing.md`](./04-local-testing.md) — running and debugging your server locally
- [`05-starter-server.md`](./05-starter-server.md) — a complete working stdio MCP server with echo and add tools

## Next step

Continue to `04-local-testing.md` to learn how to run your server on your own machine, send it messages, and fix problems before you connect an AI client.

---

*Written by Dylan Asdale for Asdale Dynamics, LLC. Copyright (c) 2026 Asdale Dynamics, LLC. Plain-language AI education for beginners.*
