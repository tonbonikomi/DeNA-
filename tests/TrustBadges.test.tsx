import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TrustBadges } from "@/components/TrustBadges";
import { DEGREE_FRIEND, DEGREE_MUTUAL, DEGREE_NONE } from "@/lib/graph";

describe("TrustBadges", () => {
  it("shows the connection and every shared trait", () => {
    render(
      <TrustBadges
        traits={["同じ経済学部", "1コ上"]}
        connection="三上さんが共通の友達"
        degree={DEGREE_MUTUAL}
      />,
    );
    expect(screen.getByText("三上さんが共通の友達")).toBeInTheDocument();
    expect(screen.getByText("同じ経済学部")).toBeInTheDocument();
    expect(screen.getByText("1コ上")).toBeInTheDocument();
  });

  it("says so plainly when nothing links the two", () => {
    // 共通点が無いのに何かある風に見せると、このサービスの前提が崩れる。
    render(
      <TrustBadges traits={[]} connection="直接のつながりはなし" degree={DEGREE_NONE} />,
    );
    expect(screen.getByText("共通点は見つかりませんでした")).toBeInTheDocument();
  });

  it("does not add the empty-state note when the two are already friends", () => {
    render(<TrustBadges traits={[]} connection="直接の友達" degree={DEGREE_FRIEND} />);
    expect(screen.queryByText("共通点は見つかりませんでした")).not.toBeInTheDocument();
  });
});
