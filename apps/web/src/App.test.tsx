import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nightProgress } from "./App.tsx";
import { AppShell } from "./shell/AppShell.tsx";
import { LoginView } from "./views/LoginView.tsx";

afterEach(cleanup);

describe("nattlinjen", () => {
  it("räknar från skymning 18.00 till gryning 06.00", () => {
    expect(nightProgress(new Date(2026, 11, 5, 18, 0))).toBe(0);
    expect(nightProgress(new Date(2026, 11, 6, 0, 0))).toBe(0.5);
    expect(nightProgress(new Date(2026, 11, 6, 6, 0))).toBe(0);
    expect(nightProgress(new Date(2026, 11, 5, 12, 0))).toBe(0);
  });
});

describe("AppShell", () => {
  it("visar bokens fyra delar, rollpersonen och nattens läge", () => {
    const onNavigate = vi.fn();
    const { container } = render(
      <AppShell
        character={{ name: "Mira Lind", clan: "toreador", blood: { current: 6, max: 10 } }}
        view="map"
        onNavigate={onNavigate}
        onSignOut={() => {}}
        nightProgress={0.6}
        hoursLeft={4}
        hoursMax={6}
        chapterNight={{ night: 3, nights: 7 }}
      >
        <p>innehåll</p>
      </AppShell>,
    );
    expect(screen.getByText("Mira Lind")).toBeInTheDocument();
    expect(screen.getByLabelText("Toreador")).toBeInTheDocument();
    const delar = within(container.querySelector(".bok-huvud .bok-delar") as HTMLElement);
    expect(delar.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Natten",
      "Människorna",
      "Staden",
      "Du",
    ]);
    // Kartan hör till Staden, och Stadens sidor står i en egen rad.
    expect(delar.getByRole("button", { name: "Staden" })).toHaveAttribute("aria-current", "page");
    const sidor = within(screen.getByRole("navigation", { name: "Sidor i Staden" }));
    expect(sidor.getByRole("button", { name: "Kartan" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(sidor.getByRole("button", { name: "Hovet" }));
    expect(onNavigate).toHaveBeenCalledWith("court");
    fireEvent.click(delar.getByRole("button", { name: "Människorna" }));
    expect(onNavigate).toHaveBeenCalledWith("contacts");
    const status = within(container.querySelector(".bok-status") as HTMLElement);
    expect(status.getByText("Natt 3 av 7")).toBeInTheDocument();
    expect(status.getByText(/Blod 6 av 10/)).toBeInTheDocument();
    expect(status.getByText("4 av 6 timmar kvar")).toBeInTheDocument();
  });
  it("Natten har ingen rad med sidor", () => {
    render(
      <AppShell character={null} view="tonight" onNavigate={() => {}} onSignOut={() => {}} nightProgress={0}>
        <p>innehåll</p>
      </AppShell>,
    );
    expect(screen.queryByRole("navigation", { name: /Sidor i/ })).toBeNull();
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
