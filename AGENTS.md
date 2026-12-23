# Working on this demo

No build step and no dependencies. `npm start` serves it, `npm test` tests it. Read SPEC.md first.

# Lessons: mistakes not to repeat

- Scripted agent crashed reading a result → Chrome 159's `executeTool()` returns objects as JSON strings → parse them, and make test fakes return strings too.
- WebMCP stayed off in headless Chrome → `--enable-features=WebMCPTesting` does nothing → use `--enable-blink-features=WebMCP`.
- An agent's tool call changed the form while a person was deciding → `check_availability` also updates the page → no tool may touch the form while a booking waits.
- A new test failed for the wrong reason → it used a service id that does not exist → read the failure message before trusting a red run.
- The origin-trial token was rejected as `WrongOrigin` on the right address → it was registered with third-party matching, which Chrome refuses in a meta tag → add it from a script file (`src/origin-trial.js`) or register without it, and check a token with CDP `Page.getOriginTrials` before pushing.
