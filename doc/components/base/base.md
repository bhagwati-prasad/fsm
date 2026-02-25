# Base Component (Template)

The Base component is a minimal template for any component type (Queue, VM, Container, PubSub, SQS, SNS, Lambda, etc.).

It provides:

- A small FSM (IDLE -> ACTIVE -> IDLE, plus FAILED)
- A tiny config block with safe defaults
- Two generic ports (input/output)
- Basic metrics (work started/completed, error count)

Use this as the starting point for new components:

1. Copy the folder and rename it to the component name.
2. Update the `urn`, `name`, and `type` in base.json.
3. Expand the FSM, config, ports, and metrics to match your component.
4. Replace Base.js with your component logic (optional for static-only components).
