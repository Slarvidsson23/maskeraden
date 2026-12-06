import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { nightProgress } from "./App.tsx";
import { AppShell } from "./shell/AppShell.tsx";
import { LoginView } from "./views/LoginView.tsx";

describe("nattlinjen", () => {
  it("räknar från skymning 18.00 till gryning 06.00", () => {
    expect(nightProgress(new Date(2026, 11, 5, 18, 0))).toBe(0);
    expect(nightProgress(new Date(2026, 11, 6, 0, 0))).toBe(0.5);
    expect(nightProgress(new Date(2026, 11, 6, 6, 0))).toBe(0);
    expect(nightProgress(new Date(2026, 11, 5, 12, 0))).toBe(0);
  });
});

describe("AppShell", () => {
  it("visar rollpersonen och markerar aktiv vy", () => {
    const onNavigate = vi.fn();
    const { container } = render(
      <AppShell
        character={{ name: "Mira Lind", clan: "toreador" }}
        view="tonight"
        onNavigate={onNavigate}
        onSignOut={() => {}}
        nightProgress={0.6}
      >
        <p>innehåll</p>
      </AppShell>,
    );
    expect(screen.getByText("Mira Lind")).toBeInTheDocument();
    expect(screen.getByLabelText("Toreador")).toBeInTheDocument();
    // Datorns meny: alla val i grupper. (Mobilens rad finns också i DOM men döljs med CSS.)
    const desktop = within(container.querySelector(".nav-desktop") as HTMLElement);
    expect(desktop.getByRole("button", { name: /I natt/ })).toHaveAttribute("aria-current", "page");
    expect(desktop.getByRole("group", { name: "Natten" })).toBeInTheDocument();
    fireEvent.click(desktop.getByRole("button", { name: /Karta/ }));
    expect(onNavigate).toHaveBeenCalledWith("map");
    expect(screen.getByRole("meter", { name: "Natten" })).toHaveAttribute("aria-valuenow", "60");
  });
});

describe("inloggning", () => {
  it("visar ett OOC-besked när servern inte är konfigurerad", () => {
    render(<LoginView client={null} />);
    expect(screen.getByRole("status")).toHaveTextContent("Servern är inte konfigurerad");
  });
});

describe("vyerna i App", () => {
  // Vyerna väljs i en enda kedja av if/else. En lös `if` mitt i kedjan gjorde att I natt, Karta, Tillhåll
  // och Inkorg alltid visade reservtexten (PR #9). Kedjan får bara börja en gång.
  it("väljs i en enda if/else-kedja", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(`${process.cwd()}/src/App.tsx`, "utf8");
    const starts = src.split("\n").filter((l) => /^ {2}if \(view === /.test(l));
    expect(starts).toEqual(['  if (view === "tonight")']);
  });
});
