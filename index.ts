import { log } from "@smoke-trees/postgres-backend"
import { ContextProvider, ContextType } from "@smoke-trees/smoke-context"

interface SchedulerObjectItem {
  task: NodeJS.Timeout
  taskId: string
  taskCount: number
  stepArr: number[]
  func: () => void
  context?: ContextType
  maxTries?: number
}

interface SchedulerObject {
  [key: string]: SchedulerObjectItem
}

interface SchedulerInterface {
  tasks: SchedulerObject
  register(taskId: string, func: () => void, arr?: number[], step?: number, maxTries?: number): void
  destroy(taskId: string): void
  nextStep(taskId: string): void
}

class Scheduler implements SchedulerInterface {
  tasks: SchedulerObject = {}

  constructor() {
    this.tasks = {}
  }

  nextStep(taskId: string): void {
    const task = this.tasks[taskId]
    try {
      if (task.maxTries && task.taskCount !== 0) {
        if (task.taskCount > task.maxTries) {
          log.error("Task reached max tries", "Scheduler/nextStep", task.context)
          this.destroy(taskId)
          return
        }
      }
      ContextProvider.setContext(task.context, task.context?.traceId)
      this.tasks[taskId].taskCount = task.taskCount + 1
      clearTimeout(this.tasks[taskId].task)
      this.tasks[taskId].task = setTimeout(
        task.func.bind(this),
        task.stepArr[Math.min(task.taskCount, task.stepArr.length - 1)] * 1000
      )
      log.debug("Task was added to the scheduler", "Scheduler/nextStep", this.tasks[taskId].context)
    } catch (error) {
      log.error("Error in rescheduling the task", "Scheduler/nextStep", this.tasks[taskId].context, (error as Error).stack)
    }
  }

  register(taskId: string, func: () => void, arr?: number[], step = 1, maxTries?: number): void {
    if (!arr) {
      arr = [60]
    }
    try {
      this.tasks[taskId] = {
        task: setInterval(func, arr[0] * 1000),
        taskCount: step - 1,
        taskId: taskId,
        stepArr: arr,
        func,
        context: ContextProvider.getContext(),
        maxTries,
      }
      log.debug("Task was registered", "Scheduler/register")
    } catch (e) {
      log.error("Error while registering task", "Scheduler/register", this.tasks[taskId].context, e)
    }
  }

  destroy(taskId: string): void {
    try {
      if (!this.tasks[taskId]) {
        log.warn("Task not found", "Scheduler/destroy")
        return
      }
      clearTimeout(this.tasks[taskId].task)
      log.debug("Task was destroyed", "Scheduler/destroy", { taskId })
      delete this.tasks[taskId]
    } catch (e) {
      log.error("Error while destroying task", "Scheduler/destroy", e, { taskId })
    }
  }
}

export default new Scheduler()
