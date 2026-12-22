import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ScheduleInbox } from "./ScheduleInbox";

vi.mock("../../components/useI18n", () => ({
  useI18n: () => ({ t: (key: string) => key, locale: "en" }),
}));

// @lat: [[scheduled-jobs#Inbox delivery#Refused resume remains visible]]
it("shows a refused open and only marks the delivery read after a successful retry", async () => {
  const item = {
    session_id: "session-a",
    job_id: "job-a",
    job_name: "Afternoon report",
    delivered_at: 1_767_261_600,
    preview: "",
    unread: true,
    running: false,
  };
  const openSession = vi
    .fn()
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  const read = vi.fn().mockResolvedValue(undefined);
  render(
    <ScheduleInbox
      inbox={{
        items: [item],
        unread_count: 1,
        available: true,
        error: false,
        actions: { read, refresh: vi.fn() },
      }}
      openSession={openSession}
    />,
  );
  const button = screen.getByRole("button", { name: /Afternoon report/ });
  fireEvent.click(button);
  expect(await screen.findByRole("status")).toHaveTextContent(
    "schedules.inbox.openFailed",
  );
  expect(button).toBeEnabled();
  expect(read).not.toHaveBeenCalled();
  fireEvent.click(button);
  await waitFor(() => expect(read).toHaveBeenCalledExactlyOnceWith(item));
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
