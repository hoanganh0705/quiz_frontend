import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MessageComposer } from "@/features/chat/components/MessageComposer";

describe("MessageComposer", () => {
  it("submits trimmed content on Enter and clears the draft", () => {
    const onSend = vi.fn();
    render(
      <MessageComposer
        canSend={true}
        readOnlyReason={null}
        onSend={onSend}
      />,
    );

    const textarea = screen.getByLabelText("Message input");
    fireEvent.change(textarea, { target: { value: "  Hello there!  " } });
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });

    expect(onSend).toHaveBeenCalledWith("Hello there!");
    expect((textarea as HTMLTextAreaElement).value).toBe("");
  });

  it("does not submit on Shift+Enter", () => {
    const onSend = vi.fn();
    render(
      <MessageComposer
        canSend={true}
        readOnlyReason={null}
        onSend={onSend}
      />,
    );

    const textarea = screen.getByLabelText("Message input");
    fireEvent.change(textarea, { target: { value: "Line 1" } });
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });

    expect(onSend).not.toHaveBeenCalled();
  });

  it("renders read-only notice when unfriended", () => {
    render(
      <MessageComposer
        canSend={false}
        readOnlyReason="not_friends"
        onSend={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText("Message input")).toBeNull();
    expect(
      screen.getByText(/no longer friends with this user/i),
    ).toBeTruthy();
  });
});
