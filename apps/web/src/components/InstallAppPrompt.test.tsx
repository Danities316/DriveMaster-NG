import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { InstallAppPrompt } from "./InstallAppPrompt";

function setUserAgent(userAgent: string) {
  Object.defineProperty(navigator, "userAgent", { configurable: true, value: userAgent });
}

it("offers concise iPhone home-screen steps and remembers when the suggestion is dismissed", () => {
  localStorage.clear();
  setUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)");
  const { rerender } = render(<InstallAppPrompt />);

  expect(screen.getByText("Keep DriveMaster within reach")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Show install steps" }));
  expect(document.querySelector(".install-app-instructions")).toHaveTextContent(
    "Tap your browser's Share or menu button"
  );
  fireEvent.click(screen.getByRole("button", { name: "Maybe later" }));

  expect(screen.queryByText("Keep DriveMaster within reach")).toBeNull();
  expect(localStorage.getItem("drivemaster:installPromptDismissed")).toBe("true");

  rerender(<InstallAppPrompt mode="more" />);
  expect(screen.getByText("Keep DriveMaster within reach")).toBeVisible();
});

it("uses the browser install prompt when supported and hides the nudge after installation", async () => {
  localStorage.clear();
  setUserAgent("Mozilla/5.0 (Linux; Android 15) Chrome/130.0.0.0 Mobile");
  const prompt = vi.fn().mockResolvedValue(undefined);
  const userChoice = Promise.resolve({ outcome: "accepted" as const, platform: "web" });
  render(<InstallAppPrompt />);

  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt,
    userChoice
  });
  act(() => window.dispatchEvent(event));

  fireEvent.click(await screen.findByRole("button", { name: "Install DriveMaster" }));
  await waitFor(() => expect(prompt).toHaveBeenCalledOnce());
  await waitFor(() => expect(screen.queryByText("Keep DriveMaster within reach")).toBeNull());
});

it("keeps install instructions available from More even if the home suggestion was dismissed", () => {
  localStorage.setItem("drivemaster:installPromptDismissed", "true");
  setUserAgent("Mozilla/5.0 (Linux; Android 15) Chrome/130.0.0.0 Mobile");
  render(<InstallAppPrompt mode="more" />);

  fireEvent.click(screen.getByRole("button", { name: "Show install steps" }));
  expect(screen.getByText(/In Chrome, open the three-dot menu/)).toBeVisible();
});
