# st-scheduler

Lightweight scheduler that manages repeating and backoff-scheduled tasks with contextual logging.

Overview

- Exports a singleton scheduler implemented in [`Scheduler`](index.ts).
- Uses context from `@smoke-trees/smoke-context` and logging from `@smoke-trees/postgres-backend`.

Install

- Add this package to your project (adjust for your registry):

```sh
npm install @smoke-trees/scheduler
```

Quick usage

```ts
// import from package
import scheduler from "@smoke-trees/scheduler"

// register a task that runs with initial interval 60s and backoff steps [60,120,300]
scheduler.register(
  "my-task",
  () => {
    // task logic
  }, // function to call
  [60, 120, 300], // seconds per step
  1, // initial step (default 1)
  5 // max tries (default none)
)

// manually destroy a task
scheduler.destroy("my-task")
```

API (from [index.ts](index.ts))

- [`Scheduler`](index.ts) — default exported singleton.
- [`Scheduler.register`](index.ts) (taskId: string, func: () => void, arr?: number[], step?: number, maxTries?: number): void
  - Registers a task. `arr` is seconds per step (default `[60]`). `step` is starting step (default `1`). `maxTries` optionally limits reschedules.
- [`Scheduler.destroy`](index.ts) (taskId: string): void
  - Stops and removes a registered task.
- [`Scheduler.nextStep`](index.ts) (taskId: string): void
  - Advances scheduling to the next step (used internally; can be invoked to reschedule).

Types (defined in [index.ts](index.ts))

- [`SchedulerObjectItem`](index.ts) — shape of a single scheduled task.
- [`SchedulerObject`](index.ts) — map of taskId -> [`SchedulerObjectItem`](index.ts).
- [`SchedulerInterface`](index.ts) — public interface implemented by [`Scheduler`](index.ts).

Behavior notes

- Tasks are scheduled using timers in seconds (internal conversion to ms).
- Context from `ContextProvider` is captured on registration and restored on reschedules for proper tracing.
- If `maxTries` is set and exceeded, the task is destroyed and an error is logged.

Logging and Context

- The scheduler logs via `log` (see [index.ts](index.ts)), and uses `ContextProvider` to propagate context across scheduled executions.

Contributing

- Keep TypeScript strict settings in mind; see [tsconfig.json](tsconfig.json).
