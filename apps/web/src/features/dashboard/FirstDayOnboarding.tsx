import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, Check, Circle } from "lucide-react";
import type { AuthenticatedUser } from "@drivemaster/shared";
import { db } from "../../db/db";
import { trainingSetupReadiness } from "../training/setupReadiness";
import type { TrainingDestination } from "./SchoolDay";

export function FirstDayOnboarding({
  user,
  studentCount,
  paymentCount,
  onSetup,
  onAddStudent,
  onRecordPayment,
  onTraining,
  onFleet
}: {
  user: AuthenticatedUser;
  studentCount: number;
  paymentCount: number;
  onSetup: () => void;
  onAddStudent: () => void;
  onRecordPayment: () => void;
  onTraining: (destination: TrainingDestination) => void;
  onFleet?: () => void;
}) {
  const result = useLiveQuery(
    async () => ({ cache: await db.trainingCache.get(user.id) }),
    [user.id]
  );
  if (user.role !== "OWNER") return null;
  if (!result) return null;
  const cache = result.cache;
  const snapshot =
    cache?.schoolId === user.schoolId &&
    cache.snapshot.userId === user.id &&
    cache.snapshot.viewerRole === user.role
      ? cache.snapshot
      : undefined;
  if (!snapshot) {
    return (
      <section className="dm-panel first-day first-day-compact" aria-labelledby="first-day-title">
        <div>
          <p className="dm-eyebrow">FIRST LESSON SETUP</p>
          <h2 id="first-day-title">Get your school ready for its first lesson</h2>
          <p>Open setup to start preparing your school.</p>
        </div>
        <div>
          <strong className="readiness-label readiness-needs-setup">Setup not loaded</strong>
          <button className="dm-primary" onClick={onSetup}>
            Open school setup <ArrowRight size={16} />
          </button>
        </div>
      </section>
    );
  }

  const ready = trainingSetupReadiness(snapshot);
  if (ready.firstBooking) return null;
  const hasStudent = ready.students || studentCount > 0;
  const steps = [
    {
      label: "Add an instructor",
      detail: "Choose who will teach the lesson.",
      done: ready.instructors,
      action: () =>
        onTraining({
          tab: "setup",
          setupArea: "people",
          setupTarget: "setup-accounts"
        }),
      button: "Add instructor"
    },
    {
      label: "Add a training vehicle",
      detail: "Choose the vehicle for lessons.",
      done: ready.vehicles,
      action: onFleet ?? (() => onTraining({ tab: "setup", setupArea: "vehicles" })),
      button: "Add vehicle"
    },
    {
      label: "Create a training package",
      detail: "Set the lesson count and fee for your school.",
      done: ready.packages,
      action: () =>
        onTraining({
          tab: "setup",
          setupArea: "training",
          setupTarget: "setup-packages"
        }),
      button: "Create package"
    },
    {
      label: "Add your first student",
      detail: "Save the student who will take the lesson.",
      done: hasStudent,
      action: onAddStudent,
      button: "Add student"
    },
    {
      label: "Assign the student’s package",
      detail: "Confirm the student’s agreed package and fee.",
      done: ready.enrollments,
      action: () =>
        onTraining({
          tab: "setup",
          setupArea: "training",
          setupTarget: "setup-enrollment"
        }),
      button: "Assign package"
    }
  ];
  const completed = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done);

  return (
    <section className="dm-panel first-day" aria-labelledby="first-day-title">
      <div className="first-day-heading">
        <div>
          <p className="dm-eyebrow">FIRST LESSON SETUP</p>
          <h2 id="first-day-title">Get ready to teach your first lesson</h2>
          <p>We’ll guide you through the essentials, one step at a time.</p>
        </div>
      </div>
      <div className="first-day-progress">
        <div>
          <strong>
            {completed} of {steps.length} essentials ready
          </strong>
          <span>{next ? "Your next step is below." : "You can book your first lesson now."}</span>
        </div>
        <progress value={completed} max={steps.length} aria-label="First lesson setup progress" />
      </div>
      <div className="first-day-next">
        <div className="first-day-next-copy">
          <p className="dm-eyebrow">{next ? "YOUR NEXT STEP" : "READY WHEN YOU ARE"}</p>
          <h3>{next?.label ?? "Book your first lesson"}</h3>
          <p>{next?.detail ?? "Choose a student, instructor, vehicle and lesson time."}</p>
        </div>
        <button
          className="dm-primary"
          onClick={
            next ? next.action : () => onTraining({ tab: "outings", filter: "today", book: true })
          }
        >
          {next?.button ?? "Book first lesson"} <ArrowRight size={16} />
        </button>
      </div>
      <details className="first-day-steps-details">
        <summary>View all setup steps</summary>
        <ol className="first-day-steps">
          {steps.map((step) => (
            <li className={step.done ? "is-ready" : ""} key={step.label}>
              <span aria-hidden="true">
                {step.done ? <Check size={16} /> : <Circle size={16} />}
              </span>
              <span className="first-day-step-label">{step.label}</span>
              <small
                className={`readiness-label ${step.done ? "readiness-ready" : "readiness-needs-setup"}`}
              >
                {step.done ? "Ready" : next === step ? "Next" : "Up next"}
              </small>
            </li>
          ))}
          <li>
            <span aria-hidden="true">
              <Circle size={16} />
            </span>
            <span className="first-day-step-label">Book your first lesson</span>
            <small className="readiness-label readiness-later">
              {next ? "After setup" : "Ready"}
            </small>
          </li>
        </ol>
      </details>
      <div className="first-day-optional">
        <span>
          Changes that support offline saving stay on this device until internet returns. Creating
          an instructor login needs internet.
        </span>
        <details className="first-day-more-actions">
          <summary>Other actions</summary>
          <div>
            <button className="text-button" onClick={onSetup}>
              Review school setup
            </button>
            {hasStudent && !paymentCount && (
              <button className="text-button" onClick={onRecordPayment}>
                Record payment
              </button>
            )}
          </div>
        </details>
      </div>
    </section>
  );
}
