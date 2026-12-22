import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Schedules from "./Schedules";

vi.mock("../../components/useI18n", () => {
  const t = (key: string): string => key;
  return { useI18n: () => ({ t }) };
});

afterEach(() => vi.unstubAllGlobals());

// @lat: [[scheduled-jobs#Cleared execution time]]
it.each([
  ["Daily", "05 14 * * *"],
  ["Weekly", "05 14 * * 1"],
])("requires a time before creating a %s schedule", async (frequency, cron) => {
  const createCronJob = vi.fn().mockResolvedValue({ success: true });
  vi.stubGlobal("hermesAPI", {
    listCronJobs: vi.fn().mockResolvedValue([]),
    createCronJob,
  });
  const { container } = render(<Schedules profile="work" />);
  fireEvent.click(
    await screen.findByRole("button", { name: "schedules.newTask" }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: `schedules.frequency${frequency}` }),
  );

  const time = container.querySelector('input[type="time"]')!;
  const create = screen.getByRole("button", { name: "schedules.create" });
  fireEvent.change(time, { target: { value: "" } });
  expect(create).toBeDisabled();
  fireEvent.click(create);
  expect(createCronJob).not.toHaveBeenCalled();

  fireEvent.change(time, { target: { value: "14:05" } });
  expect(create).toBeEnabled();
  await act(async () => fireEvent.click(create));
  expect(createCronJob).toHaveBeenCalledExactlyOnceWith(
    cron,
    undefined,
    undefined,
    undefined,
    "work",
  );
  expect(create).not.toBeInTheDocument();
});
