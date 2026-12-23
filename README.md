# WebMCP service center

A fictional auto shop that you and an AI agent can both use. The agent can search services, check open times and fill in the booking form. Only a person can confirm it.

![The agent has filled in the booking form, and the page is waiting for a person to confirm or decline](docs/waiting-for-you.png)

## Why

AI agents usually work a website by reading the page and guessing where to click. [WebMCP](https://developer.chrome.com/docs/ai/webmcp) is an experimental browser API that lets the page offer named tools instead. This demo offers three:

| Tool | What it does |
|---|---|
| `search_services` | Finds services by name or symptom, such as "squeaky brakes" |
| `check_availability` | Lists open times for a service on a date |
| `book_appointment` | Fills in the form, then waits for a person to confirm, edit or decline |

The side panel shows every tool call: what went in, what came out, and what is waiting for you.

## Run it

You need Python 3 to serve the files. There is nothing to install or build.

```sh
npm start
```

Open <http://localhost:8000>. The shop works by hand in any modern browser.

To turn on the tools:

1. Use Chrome 159 or later, the version this was tested with.
2. Open `chrome://flags/#enable-webmcp-testing`, enable the flag and relaunch.
3. Reload the page and press **Run scripted agent**.

That button runs a fixed script, not an AI. It calls the tools through the browser, as an agent would, so you can see the whole flow without an API key.

To try a real model, Google's [Model Context Tool Inspector](https://chromewebstore.google.com/detail/model-context-tool-inspec/gbpdfapgefenggkahomfgkhfehlcenpd) extension takes plain-language prompts and needs a Gemini API key. I haven't tested this demo with it yet.

## How it works

- `src/shop.js` holds the shop's rules. People and agents go through the same ones.
- `src/tools.js` registers the three tools with `document.modelContext.registerTool()`.
- `src/app.js` runs the page. The form's submit handler is the only place that books.
- `src/scripted-agent.js` is the script behind the button.

Run the tests with `npm test` (tested on Node 26).

## Limits

- **The confirm step is a demo, not a security control.** It stops an agent that uses the tools. An agent that can click the page could press Confirm itself. A real shop needs checks on the server.
- WebMCP is experimental and may change.
- The shop is made up. Nothing leaves the page, and bookings vanish when you reload.

## License

[MIT](LICENSE)
