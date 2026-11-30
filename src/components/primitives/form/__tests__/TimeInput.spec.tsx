import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TimeInput, parseTimeInput } from "../TimeInput";

describe("parseTimeInput", () => {
  it("parses valid 24-hour HH:mm strings and rejects out-of-range times", () => {
    expect(parseTimeInput("22:30")).toEqual({ hours: 22, minutes: 30 });
    expect(parseTimeInput("0:05")).toEqual({ hours: 0, minutes: 5 });
    expect(parseTimeInput("24:00")).toBeNull();
    expect(parseTimeInput("12:60")).toBeNull();
    expect(parseTimeInput("")).toBeNull();
  });
});

describe("<TimeInput />", () => {
  it("renders a manual text input with HH:mm placeholder and trailing clock button", () => {
    render(
      <TimeInput
        value=""
        onChange={vi.fn()}
        ariaLabel="Quiet hours start"
        inputTestId="time-text"
        clockButtonTestId="time-btn"
      />,
    );

    const input = screen.getByTestId("time-text");
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("placeholder", "HH:mm");
    expect(screen.getByTestId("time-btn")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("commits valid manual time input and picks time from the clock popover", () => {
    const onChange = vi.fn();
    render(
      <TimeInput
        value=""
        onChange={onChange}
        ariaLabel="Quiet hours start"
        inputTestId="time-text"
        clockButtonTestId="time-btn"
      />,
    );

    fireEvent.change(screen.getByTestId("time-text"), {
      target: { value: "23:15" },
    });
    expect(onChange).toHaveBeenCalledWith("23:15");

    fireEvent.click(screen.getByTestId("time-btn"));
    expect(
      screen.getByRole("dialog", { name: "Time picker" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Hour"), { target: { value: "7" } });
    expect(onChange).toHaveBeenCalledWith("07:15");
  });
});
