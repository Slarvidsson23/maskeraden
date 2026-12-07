import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HavenView, trainingText } from "./views/HavenView.tsx";
import type { HuntingGround } from "./lib/game.ts";

const ground = (
  area_id: string,
  name: string,
  rights: HuntingGround["rights"] = "commons",
): HuntingGround => ({
  area_id,
  name,
  district: "Gamla stan",
  description: "",
  rights,
  plenty: "gott",
  calm: "lugnt",
  failures_tonight: 0,
});

const haven = (hoursLeft: number | null) =>
  render(
    <HavenView
      client={{ rpc: () => Promise.resolve({ data: [] }) } as never}
      characterId="c1"
      haven={null}
      routines={[]}
      training={[]}
      lore={[]}
      grounds={[ground("a1", "Antikvariatet"), ground("a2", "Elysium", "forbidden")]}
      hoursLeft={hoursLeft}
      onChanged={vi.fn()}
    />,
  );

describe("tillhållet", () => {
  it("visar områdena som kort och säger vad som saknas innan knappen går att trycka på", () => {
    haven(4);
    const knapp = screen.getByRole("button", { name: /Gör det till ditt/ });
    expect(knapp).toBeDisabled();
    expect(screen.getByText("Välj ett område ovan.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Elysium/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Antikvariatet/ }));
    expect(screen.getByText(/Ge platsen ett namn/)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/källaren/), { target: { value: "Källaren" } });
    expect(knapp).toBeEnabled();
  });

  it("säger att natten är slut i stället för att låta knappen vara grå utan förklaring", () => {
    haven(0);
    expect(screen.getByText(/Natten räcker inte till mer/)).toBeInTheDocument();
  });
});

describe("övning", () => {
  it("säger vad passet gav och hur långt det är kvar", () => {
    const t = trainingText("Ockultism", { gained: 2, progress: 3, threshold: 8, roll: { dice: [7, 9, 3] } });
    expect(t).toContain("Tärningarna: 7, 9, 3.");
    expect(t).toContain("2 steg i Ockultism");
    expect(t).toContain("3 av 8");
    expect(t).toContain("5 kvar");
  });
  it("säger när övningen är klar och var nästa punkt köps", () => {
    expect(trainingText("Ockultism", { met: true, progress: 8, threshold: 8 })).toContain("rollformuläret");
  });
});
