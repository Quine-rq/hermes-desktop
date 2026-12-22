import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Schedules from "./Schedules";

vi.mock("../../components/useI18n", () => {
  const t = (key: string): string => key;
  return { useI18n: () => ({ t }) };
});

afterEach(() => vi.unstubAllGlobals());

// @lat: [[scheduled-jobs#Create dialog feedback]]
it.each(["rejected schedule", "IPC failure"])(
  "shows a %s inside the create dialog and keeps the draft available for retry",
  async (failure) => {
    const createCronJob = vi.fn().mockResolvedValue({ success: true });
    if (failure === "rejected schedule") {
      createCronJob.mockResolvedValueOnce({
        success: false,
        error: "Invalid cron expression",
      });
    } else {
      createCronJob.mockRejectedValueOnce(new Error("IPC disconnected"));
    }
    const listCronJobs = vi.fn().mockResolvedValue([]);
    vi.stubGlobal("hermesAPI", { listCronJobs, createCronJob });
    render(<Schedules profile="qa" />);

    const open = await screen.findByRole("button", {
      name: "schedules.newTask",
    });
    fireEvent.click(open);
    const dialog = screen
      .getByRole("heading", { name: "schedules.newTask" })
      .closest(".schedules-modal") as HTMLElement;
    const prompt = within(dialog).getByPlaceholderText(
      "schedules.promptPlaceholder",
    );
    const create = within(dialog).getByRole("button", {
      name: "schedules.create",
    });
    fireEvent.change(prompt, { target: { value: "QA reminder" } });

    await act(async () => fireEvent.click(create));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      failure === "rejected schedule"
        ? "Invalid cron expression"
        : "Failed to create job",
    );
    expect(prompt).toHaveValue("QA reminder");
    expect(create).toBeEnabled();

    await act(async () => fireEvent.click(create));
    expect(createCronJob).toHaveBeenNthCalledWith(
      2,
      "00 09 * * *",
      "QA reminder",
      undefined,
      undefined,
      "qa",
    );
    expect(dialog).not.toBeInTheDocument();
    expect(listCronJobs).toHaveBeenCalledTimes(2);
  },
);

it.each([
  { success: true },
  { success: false, error: "Earlier task could not be created" },
])(
  "keeps a new draft open after an earlier create finishes ($success)",
  async (result) => {
    const earlier = Promise.withResolvers<typeof result>();
    const createCronJob = vi.fn().mockReturnValueOnce(earlier.promise);
    const listCronJobs = vi.fn().mockResolvedValue([]);
    vi.stubGlobal("hermesAPI", { listCronJobs, createCronJob });
    render(<Schedules profile="qa" />);

    const open = await screen.findByRole("button", {
      name: "schedules.newTask",
    });
    fireEvent.click(open);
    fireEvent.click(screen.getByRole("button", { name: "schedules.create" }));
    fireEvent.click(screen.getByRole("button", { name: "common.cancel" }));
    fireEvent.click(open);
    const nextPrompt = screen.getByPlaceholderText(
      "schedules.promptPlaceholder",
    );
    fireEvent.change(nextPrompt, { target: { value: "Next task" } });

    await act(async () => earlier.resolve(result));
    expect(nextPrompt).toBeInTheDocument();
    expect(nextPrompt).toHaveValue("Next task");
    expect(
      screen.getByRole("button", { name: "schedules.create" }),
    ).toBeEnabled();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(listCronJobs).toHaveBeenCalledTimes(result.success ? 2 : 1);
    if (result.error) {
      fireEvent.click(screen.getByRole("button", { name: "common.cancel" }));
      expect(screen.getByText(result.error)).toBeVisible();
    }
  },
);
