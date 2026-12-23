# WebMCP service center demo: spec

## Why
Show, in under a minute, what WebMCP changes: an agent calls named tools on a page instead of guessing from pixels and DOM. Audience: engineers and leaders arriving from a LinkedIn post, and anyone cloning the public repo.

## Behavior
A one-page fictional shop ("Tidewater Auto Service") that works fully by hand. Where the browser supports WebMCP it also registers three tools:

| Tool | Kind | Result |
|---|---|---|
| `search_services` | read-only | Matching services; the page's list filters to match |
| `check_availability` | read-only | Open slots for a service on a date; the page shows them |
| `book_appointment` | consequential | Fills the form, then waits. Only a person's click on Confirm books it |

A side panel says what every tool call did in plain words, with its status. The tool name opens the exact input and result.

Once something is booked, the panel also lists the booked appointments, newest first, whether a person or an agent started them.

A short section on the page compares each step with and without WebMCP, and says what the shop gets from it. It makes no measured claims.

A "Run scripted agent" button drives the tools through the browser's own `getTools()` and `executeTool()`, so the demo works without an API key. It is labelled as a script, not an AI. While it runs the button says "Agent running", then "Waiting for you" when a booking needs a decision.

## Acceptance criteria
1. People and agents go through the same shop logic; there is no second code path.
2. `book_appointment` never books without a person's click. Confirm and Decline sit beside the notice and stay in view while a request waits. Decline and abort both leave nothing booked. While a request waits, no tool call changes the form.
3. Bad input (unknown service, past or malformed date, closed day, taken slot, missing name) returns a clear error and changes nothing.
4. Text from an agent is rendered as text, never as HTML.
5. Without WebMCP the page still works, shows a picture of an agent run and says how to turn it on.
6. No build step and no runtime dependencies. One command each to run and to test.
7. People see dates and times such as "Thu, Dec 24" and "2:30 PM". Agents always get `2026-12-24` and `14:30`.

## Out of scope
Backend, real bookings, payments, accounts, a built-in LLM.
