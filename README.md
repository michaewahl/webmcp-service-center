# WebMCP service center

A fictional auto shop that you and an AI agent can both use. The agent can search services, check open times and fill in the booking form. Only a person can confirm it.

**[Open the live demo](https://michaewahl.github.io/webmcp-service-center/)**. The agent tools work there in Chrome 159 on a computer, through a trial that ends by May 24, 2027. A local copy needs a Chrome flag ([how to turn it on](#run-it)). The shop works by hand without either.

![The agent has filled in the booking form, and the page is waiting for a person to confirm or decline](docs/waiting-for-you.png)

## Why

AI agents usually work a website by reading the page and guessing where to click. [WebMCP](https://developer.chrome.com/docs/ai/webmcp) is an experimental browser API that lets the page offer named tools instead.

| Step | Without WebMCP | With WebMCP |
|---|---|---|
| Find a service | Reads the page and guesses which box is the search. | Calls `search_services` with “squeaky brakes”. |
| Pick a time | Works the date picker and time buttons one click at a time. | Calls `check_availability` and gets the open times as a list. |
| Recover from a mistake | Has to notice an error message somewhere on the page. | Gets the reason back, such as “closed on Sundays”, and can try again. |
| Survive a redesign | Can break when a button moves or changes its label. | Keeps working while the tools stay the same. |
| Make the booking | Nothing tells it to stop before Confirm. | The tool fills in the form, then waits for you. |

The site chooses what agents can do and where a person has to step in. The website itself stays the same for people.

This demo offers three tools:

| Tool | What it does |
|---|---|
| `search_services` | Finds services by name or symptom, such as "squeaky brakes" |
| `check_availability` | Lists open times for a service on a date |
| `book_appointment` | Fills in the form, then waits for a person to confirm, edit or decline |

The side panel says what each tool call did and what is waiting for you. Open a tool name there to see the exact input and result. Booked appointments are listed there too.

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
- `src/origin-trial.js` turns WebMCP on for the live demo's address.
- `src/describe.js` puts dates, times and tool calls into words for people.
- `src/scripted-agent.js` is the script behind the button.

Run the tests with `npm test` (tested on Node 26).

## Limits

- **The confirm step is a demo, not a security control.** It stops an agent that uses the tools. An agent that can click the page could press Confirm itself. A real shop needs checks on the server.
- WebMCP is experimental and may change.
- The shop is made up. Nothing leaves the page, and bookings vanish when you reload.

## License

[MIT](LICENSE)
