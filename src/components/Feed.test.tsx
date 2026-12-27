import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { newGame } from "@/game/game";
import { choices, startClub } from "@/game/playthrough";
import { applyEffects } from "@/game/story";
import { Feed } from "./Feed";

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
