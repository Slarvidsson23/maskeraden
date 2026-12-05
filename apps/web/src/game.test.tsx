import { fireEvent, render as rtl, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { render, type Observation } from "./lib/templates.ts";
import { Dots } from "./views/CreatorView.tsx";
import { ResponseCard } from "./views/SceneView.tsx";

const obs = (template: string, params: Observation["params"], shown: string[] = []): Observation => ({
  id: "o1",
  scene_id: "s1",
  template,
  params,
  channel: "scene",
  observed_at: "2026-12-05T22:00:00Z",
  shown_persona_ids: shown,
});

describe("observationer", () => {
  it("visar etiketten som servern räknat ut för mottagaren", () => {
    const l = render(
      obs("post.say", { author: "p1", body: "God afton.", labels: { p1: "en lång man med handskar" } }, [
        "p1",
      ]),
    );
    expect(l).toEqual({ kind: "say", who: "en lång man med handskar", to: undefined, text: "God afton." });
  });

  it("en viskning man inte är part i visar aldrig text", () => {
    const l = render(
      obs("post.whisper_seen", { author: "p1", to: "p2", labels: { p1: "Henrik Saar", p2: "Mira Lind" } }, [
        "p1",
        "p2",
      ]),
    );
    expect(l.text).toBe("Henrik Saar viskar något till Mira Lind.");
  });

  it("vittnen ser användaren och målet i rätt ordning", () => {
    const l = render(
      obs("discipline.dominate.witnessed", { text: "Stanna", labels: { b: "Henrik", a: "Mira" } }, [
        "a",
        "b",
      ]),
    );
    expect(l.text).toBe("Mira säger något lågt till Henrik, som blir stående mitt i steget.");
  });

  it("ett generationsskydd avslöjar inget värde", () => {
    const l = render(obs("discipline.dominate.slides_off", { labels: { b: "Henrik" } }, ["b"]));
    expect(l.text).toBe("Blicken glider av Henrik.");
  });
});

describe("punktväljaren", () => {
  it("klick sätter värdet och ett nytt klick på samma punkt sänker", () => {
    const onChange = vi.fn();
    rtl(<Dots label="Wits" value={2} min={1} max={5} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText("Wits 4"));
    expect(onChange).toHaveBeenLastCalledWith(4);
    fireEvent.click(screen.getByLabelText("Wits 2"));
    expect(onChange).toHaveBeenLastCalledWith(1);
  });
});

describe("svarskortet", () => {
  it("visar bara de giltiga valen och standardvalet", () => {
    const onAnswer = vi.fn();
    rtl(
      <ResponseCard
        busy={false}
        onAnswer={onAnswer}
        window={{
          id: "w1",
          view: { power: "dominate.command", from: "Mira Lind", text: "Stanna" },
          choices: ["play", "struggle", "content_limit"],
          default_choice: "play",
          deadline: new Date(Date.now() + 60000).toISOString(),
        }}
      />,
    );
    expect(screen.getByText(/Mira Lind möter din blick/)).toBeInTheDocument();
    expect(screen.queryByText(/Spendera 1 Vilja/)).toBeNull();
    fireEvent.click(screen.getByText("Innehållsgräns (OOC)"));
    expect(onAnswer).toHaveBeenCalledWith("content_limit");
  });
});
