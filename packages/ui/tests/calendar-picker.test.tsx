import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Calendar, RangeCalendar, ThemeProvider } from "../src/index.ts";
import { axeViolations } from "./axe.ts";

describe("Calendar month and year picker", () => {
  it("jumps to another year and month from the title", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Calendar defaultMonth={new Date(2026, 9, 1)} onValueChange={onValueChange} />);

    await user.click(screen.getByRole("button", { name: /October 2026/ }));
    expect(screen.queryByRole("grid")).toBeNull();
    // The month the calendar showed is pressed and focused.
    expect(screen.getByRole("button", { name: "October" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "October" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "2026" }));
    expect(screen.getByText("2016 – 2027")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Previous years" }));
    expect(screen.getByText("2004 – 2015")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "2010" }));
    await user.click(screen.getByRole("button", { name: "March" }));

    expect(screen.getByRole("grid")).toBeInTheDocument();
    expect(screen.getByText("March 2010")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /March 15, 2010/ }));
    expect(onValueChange).toHaveBeenCalledWith(new Date(2010, 2, 15));
  });

  it("moves through months with the keyboard and turns the year at the edges", async () => {
    const user = userEvent.setup();
    render(<Calendar defaultMonth={new Date(2026, 1, 10)} />);
    await user.click(screen.getByRole("button", { name: /February 2026/ }));
    expect(screen.getByRole("button", { name: "February" })).toHaveFocus();
    // Up from February (top row) lands on November of the year before.
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("button", { name: "2025" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "November" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByText("November 2025")).toBeInTheDocument();
    // The day keeps its number and takes focus.
    expect(screen.getByRole("button", { name: /November 10, 2025/ })).toHaveFocus();
  });

  it("disables months and years outside min and max", async () => {
    const user = userEvent.setup();
    render(<Calendar defaultMonth={new Date(2026, 5, 1)} min={new Date(2026, 3, 10)} max={new Date(2027, 1, 1)} />);
    await user.click(screen.getByRole("button", { name: /June 2026/ }));
    expect(screen.getByRole("button", { name: "March" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "April" })).not.toHaveAttribute("aria-disabled");
    await user.click(screen.getByRole("button", { name: "March" }));
    expect(screen.queryByRole("grid")).toBeNull();
    await user.click(screen.getByRole("button", { name: "2026" }));
    expect(screen.getByRole("button", { name: "2025" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "2027" })).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("button", { name: "2016" })).toHaveAttribute("aria-disabled", "true");
  });

  it("puts the chosen month in the slot whose title opened the picker", async () => {
    const user = userEvent.setup();
    render(<RangeCalendar defaultMonth={new Date(2026, 9, 1)} />);
    await user.click(screen.getByRole("button", { name: /November 2026/ }));
    await user.click(screen.getByRole("button", { name: "May" }));
    expect(screen.getByText("April 2026")).toBeInTheDocument();
    expect(screen.getByText("May 2026")).toBeInTheDocument();
  });

  it("shows Jalali months and years under a Persian locale", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="fa-IR">
        <Calendar defaultMonth={new Date(2026, 9, 31)} />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole("button", { name: /^آبان ۱۴۰۵$/ }));
    expect(screen.getByRole("button", { name: "آبان" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "۱۴۰۵" })).toBeInTheDocument();
  });

  it("has no axe violations in the month and year views", async () => {
    const user = userEvent.setup();
    const { container } = render(<Calendar defaultMonth={new Date(2026, 9, 1)} />);
    await user.click(screen.getByRole("button", { name: /October 2026/ }));
    expect(await axeViolations(container)).toEqual([]);
    await user.click(screen.getByRole("button", { name: "2026" }));
    expect(await axeViolations(container)).toEqual([]);
  });
});
