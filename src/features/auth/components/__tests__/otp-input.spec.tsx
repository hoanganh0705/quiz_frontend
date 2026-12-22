import { useState } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OtpInput } from "@/features/auth/components/otp-input";

function ControlledOtpHarness({ initialValue = "" }: { initialValue?: string }) {
  const [value, setValue] = useState(initialValue);
  return (
    <div>
      <OtpInput value={value} onChange={setValue} />
      <output data-testid="otp-value">{value}</output>
    </div>
  );
}

describe("OtpInput", () => {
  it("accepts only numeric digits and preserves leading zeros", () => {
    render(<ControlledOtpHarness />);
    const first = screen.getByTestId("otp-digit-0");
    const second = screen.getByTestId("otp-digit-1");

    fireEvent.change(first, { target: { value: "a" } });
    expect(screen.getByTestId("otp-value")).toHaveTextContent("");

    fireEvent.change(first, { target: { value: "0" } });
    fireEvent.change(second, { target: { value: "0" } });
    expect(screen.getByTestId("otp-value")).toHaveTextContent("00");
  });

  it("handles pasting a 6-digit code with leading zeros and strips non-digits", () => {
    render(<ControlledOtpHarness />);
    const first = screen.getByTestId("otp-digit-0");

    fireEvent.paste(first, {
      clipboardData: {
        getData: () => " 004-219 ",
      },
    });

    expect(screen.getByTestId("otp-value")).toHaveTextContent("004219");
    expect((screen.getByTestId("otp-digit-0") as HTMLInputElement).value).toBe("0");
    expect((screen.getByTestId("otp-digit-5") as HTMLInputElement).value).toBe("9");
  });

  it("handles Backspace navigation cleanly", () => {
    render(<ControlledOtpHarness initialValue="042" />);
    const third = screen.getByTestId("otp-digit-2");

    fireEvent.keyDown(third, { key: "Backspace" });
    expect(screen.getByTestId("otp-value")).toHaveTextContent("04");
  });
});
