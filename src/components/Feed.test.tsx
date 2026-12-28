import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { newGame } from "@/game/game";
import { choices, startClub } from "@/game/playthrough";
import { applyEffects } from "@/game/story";
import { Feed } from "./Feed";
import { ProfileProvider } from "./Profiles";

it("shows what a choice changed as pictures, with the words for those who cannot see them", () => {
  const save = newGame(choices(), startClub, 9);
  const mum = Object.values(save.people).find(({ key }) => /mother|mum|parent/.test(key))!;
  const items = [
    ...applyEffects(
      save,
      [
        { type: "morale", amount: -5 },
        { type: "reputation", amount: 4 },
      ],
      {},
    ),
    `${mum.name}, your mum, thinks less of you`,
    "Technique 6 → 7",
  ];
  save.feed = [{ type: "effects", items }];
  save.feedTotal = 1;
  render(<Feed save={save} hidden={0} onRevealAll={() => undefined} liveKey="" />);
  const list = within(screen.getByRole("list", { name: "What it changed" }));
  const shown = list.getAllByRole("listitem").map((item) => item.textContent);
  expect(shown).toEqual([
    "Morale -5",
    expect.stringMatching(/^Reputation \+\d$/),
    `${mum.name} thinks less of you`,
    "Technique 6 → 7",
  ]);
  // All but the last have a picture.
  expect(list.getAllByRole("listitem").map((item) => item.querySelectorAll("svg").length)).toEqual([
    1, 1, 1, 0,
  ]);
});

it("keeps the sum of a roll for screen readers, and draws it for the rest", () => {
  const save = newGame(choices(), startClub, 9);
  const roll = { die: 12, modifier: 2, total: 14, difficulty: 10, tier: "success" } as const;
  save.feed = [{ type: "roll", roll }];
  save.feedTotal = 1;
  render(<Feed save={save} hidden={0} onRevealAll={() => undefined} liveKey="" />);
  expect(screen.getByRole("img", { name: "d20 12 +2 = 14, needed 10" })).toBeInTheDocument();
  expect(screen.getByText("Success")).toBeInTheDocument();
});

it("shows what is left open, and says when a story goes on", () => {
  const save = newGame(choices(), startClub, 9);
  save.feed = [
    { type: "open", kind: "call", text: "Missed call from nobody." },
    { type: "open", kind: "chapter", text: "Standing room only" },
  ];
  save.feedTotal = 2;
  render(<Feed save={save} hidden={0} onRevealAll={() => undefined} liveKey="" />);
  const shown = screen.getAllByRole("listitem");
  expect(shown.map((item) => item.textContent)).toEqual([
    "Missed call from nobody.",
    "Next week Standing room only",
  ]);
  for (const item of shown) expect(item.querySelectorAll("svg")).toHaveLength(1);
});

it("says who somebody is, but not between a name and what belongs to it", () => {
  const save = newGame(choices(), startClub, 9);
  const { key, name } = Object.values(save.people)[0]!;
  const told = (after: string) => ({
    type: "narration" as const,
    segments: [
      { type: "person" as const, key, text: name },
      { type: "text" as const, text: after },
    ],
  });
  save.feed = [told("'s desk is empty."), told(" is not there.")];
  save.feedTotal = 2;
  render(
    <ProfileProvider save={save} update={() => undefined}>
      <Feed save={save} hidden={0} onRevealAll={() => undefined} liveKey="" />
    </ProfileProvider>,
  );
  const [owned, there] = screen.getAllByRole("listitem").map((item) => item.textContent);
  expect(owned).toBe(`${name}'s desk is empty.`);
  expect(there!.startsWith(`${name}, `) && there!.endsWith(", is not there.")).toBe(true);
});
