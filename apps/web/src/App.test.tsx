import { fireEvent, render, screen } from "@testing-library/react";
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
    render(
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
    expect(screen.getByRole("button", { name: /I natt/ })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: /Karta/ }));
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
