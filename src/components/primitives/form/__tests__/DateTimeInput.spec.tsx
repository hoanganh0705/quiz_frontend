import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  DateTimeInput,
  formatDateInput,
  formatDateTimeInput,
  parseDateInput,
  parseDateTimeInput,
} from "../DateTimeInput";

describe("date & datetime input helpers", () => {
  it("parses valid YYYY-MM-DD HH:mm strings and rejects invalid calendar dates", () => {
    const valid = parseDateTimeInput("2026-12-01 14:30");
    expect(valid).not.toBeNull();
    expect(formatDateTimeInput(valid!)).toBe("2026-12-01 14:30");

    expect(parseDateTimeInput("2026-02-30 10:00")).toBeNull();
    expect(parseDateTimeInput("not-a-date")).toBeNull();
    expect(parseDateTimeInput("")).toBeNull();
  });

  it("parses valid YYYY-MM-DD strings and rejects invalid calendar dates", () => {
    const valid = parseDateInput("2026-11-29");
    expect(valid).not.toBeNull();
    expect(formatDateInput(valid!)).toBe("2026-11-29");

    expect(parseDateInput("2026-02-30")).toBeNull();
    expect(parseDateInput("2026-13-01")).toBeNull();
    expect(parseDateInput("")).toBeNull();
  });
});

describe("<DateTimeInput />", () => {
  it("renders a manual text input with placeholder and trailing calendar button", () => {
    render(
      <DateTimeInput
        id="dt-input"
        value=""
        onChange={vi.fn()}
        inputTestId="dt-text"
        calendarButtonTestId="dt-cal-btn"
      />,
    );

    const input = screen.getByTestId("dt-text");
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("placeholder", "YYYY-MM-DD HH:mm");

    const calButton = screen.getByTestId("dt-cal-btn");
    expect(calButton).toHaveAttribute("aria-expanded", "false");
  });

  it("allows typing a timestamp manually", () => {
    const onChange = vi.fn();
    render(
      <DateTimeInput
        id="dt-input"
        value=""
        onChange={onChange}
        inputTestId="dt-text"
      />,
    );

    fireEvent.change(screen.getByTestId("dt-text"), {
      target: { value: "2026-12-05 18:00" },
    });
    expect(onChange).toHaveBeenCalledWith("2026-12-05 18:00");
  });

  it("opens calendar popover, disables dates before minDateTime, and picks an enabled date", () => {
    const onChange = vi.fn();
    const minDateTime = new Date(2026, 10, 30, 19, 30, 0, 0);

    render(
      <DateTimeInput
        id="dt-input"
        value=""
        onChange={onChange}
        minDateTime={minDateTime}
        defaultHours={19}
        defaultMinutes={30}
        calendarButtonTestId="dt-cal-btn"
      />,
    );

    fireEvent.click(screen.getByTestId("dt-cal-btn"));
    expect(
      screen.getByRole("dialog", { name: "Date and time picker" }),
    ).toBeInTheDocument();

    const nov29Btn = screen.getByRole("button", {
      name: new Date(2026, 10, 29).toDateString(),
    });
    expect(nov29Btn).toBeDisabled();

    const nov30Btn = screen.getByRole("button", {
      name: new Date(2026, 10, 30).toDateString(),
    });
    expect(nov30Btn).not.toBeDisabled();

    fireEvent.click(nov30Btn);
    expect(onChange).toHaveBeenCalledWith("2026-11-30 19:30");
  });

  it("supports mode='date' with YYYY-MM-DD placeholder, maxDateTime, and date-only calendar picker", () => {
    const onChange = vi.fn();
    const maxDateTime = new Date(2026, 10, 28, 0, 0, 0, 0);

    render(
      <DateTimeInput
        id="date-only"
        mode="date"
        value=""
        onChange={onChange}
        maxDateTime={maxDateTime}
        inputTestId="d-text"
        calendarButtonTestId="d-cal-btn"
      />,
    );

    const input = screen.getByTestId("d-text");
    expect(input).toHaveAttribute("placeholder", "YYYY-MM-DD");

    fireEvent.click(screen.getByTestId("d-cal-btn"));
    expect(
      screen.getByRole("dialog", { name: "Date picker" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: new Date(2026, 10, 29).toDateString(),
      }),
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", {
        name: new Date(2026, 10, 27).toDateString(),
      }),
    );
    expect(onChange).toHaveBeenCalledWith("2026-11-27");
  });
});
