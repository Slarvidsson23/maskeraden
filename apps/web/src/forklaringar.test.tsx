import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Term } from "./shell/Term.tsx";

describe("förklaringar vid muspekaren", () => {
  it("visar det svenska namnet och kopplar förklaringen så att skärmläsare läser den", () => {
    const { container } = render(<Term k="wits" />);
    const term = container.querySelector(".term")!;
    expect(term.firstChild?.textContent).toBe("Slagfärdighet");
    const tip = document.getElementById(term.getAttribute("aria-describedby")!);
    expect(tip).toHaveTextContent("Wits");
    expect(tip).toHaveTextContent("Att tänka snabbt");
  });

  it("en egen förklaring och en rad om värdet just nu", () => {
    const { container } = render(
      <Term title="Vilja" text="Din förmåga att tvinga dig själv." extra="5: Stadig.">
        Vilja
      </Term>,
    );
    expect(within(container).getByRole("tooltip")).toHaveTextContent("5: Stadig.");
  });
});
