import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CopyBlock } from "@/components/CopyBlock";

/**
 * userEvent.setup() は自前の clipboard スタブを navigator に載せるため、
 * 差し替えは必ず setup のあとに行う。
 */
function stubClipboard(writeText: () => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
    writable: true,
  });
}

describe("CopyBlock", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("copies the text and confirms it", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);

    render(<CopyBlock label="DM返信" text="おつかれ〜" />);
    await user.click(screen.getByRole("button", { name: "コピー" }));

    expect(writeText).toHaveBeenCalledWith("おつかれ〜");
    expect(
      await screen.findByRole("button", { name: "コピーしました" }),
    ).toBeInTheDocument();
  });

  it("falls back to manual selection where the clipboard is unavailable", async () => {
    // HTTPS でも localhost でもない環境では writeText が拒否される。
    const user = userEvent.setup();
    stubClipboard(vi.fn().mockRejectedValue(new Error("denied")));

    render(<CopyBlock label="DM返信" text="おつかれ〜" />);
    await user.click(screen.getByRole("button", { name: "コピー" }));

    expect(
      await screen.findByRole("button", { name: "長押しでコピー" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("copy-text")).toHaveTextContent("おつかれ〜");
  });

  it("resets the confirmation when the text is replaced", async () => {
    const user = userEvent.setup();
    stubClipboard(vi.fn().mockResolvedValue(undefined));

    const { rerender } = render(<CopyBlock label="DM返信" text="1つめ" />);
    await user.click(screen.getByRole("button", { name: "コピー" }));
    await screen.findByRole("button", { name: "コピーしました" });

    rerender(<CopyBlock label="DM返信" text="2つめ" />);

    expect(screen.getByRole("button", { name: "コピー" })).toBeInTheDocument();
  });
});
