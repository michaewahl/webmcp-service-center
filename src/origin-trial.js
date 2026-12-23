// Turns WebMCP on for visitors to https://michaewahl.github.io, without a Chrome flag.
// The token is public by design and expires 2027-05-24. It was issued with third-party
// matching, so Chrome accepts it only when a script file adds it, not from a tag in the HTML.
const trial = document.createElement("meta");
trial.httpEquiv = "origin-trial";
trial.content =
  "A7khsZxuy5QawIHw4q0SYFro26CbFd7PbmTH+hS7lJBbPcQ1UF285Q4z9uK0zyUz+f+t8PsWrGoSqigR9sml/AYAAAB7eyJvcmlnaW4iOiJodHRwczovL21pY2hhZXdhaGwuZ2l0aHViLmlvOjQ0MyIsImZlYXR1cmUiOiJXZWJNQ1AiLCJleHBpcnkiOjE4MTEyMDMyMDAsImlzU3ViZG9tYWluIjp0cnVlLCJpc1RoaXJkUGFydHkiOnRydWV9";
document.head.append(trial);
