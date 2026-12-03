# Challenges

Real problems that students and movers face in their lives: ones the founder lived through, ones users tell us about, and ones we notice. Write the problem, not the solution. Solutions are worked out in [`IDEAS.md`](IDEAS.md).

**How a challenge moves**

1. **Write it down**: add a line to *Quick capture*, in the words of the person who faced it. Rough is fine.
2. **Understand it**: ask Claude "let's look at this challenge" (or at C-NN). It gets an ID, a row in the index and a section under *Challenge details*: who faced it, when, what it cost them, how they coped. Each conversation adds dated notes there.
3. **Ideate**: brainstorm possible solutions in the challenge's *Solution sketches*. Nothing is decided here; several sketches can sit side by side.
4. **Hand over to an idea**: when a sketch is worth pursuing, it becomes an idea in `IDEAS.md` (IDEA-NN) that points back to this challenge. From there it can become a story.

**Statuses:** `new` · `exploring` · `ideating` · `idea IDEA-NN` (one or more) · `covered` (the plan already handles it; name the story or feature) · `out of scope` (say why)

**When it happens** (use the product's journey words, see `docs/plan/GLOSSARY.md`):
`before the move` (PRE_ARRIVAL) · `arrival day` · `first week` · `settling` · `later life` (beyond the first months)

**Who faced it:** `founder` · `user` (name nobody; say how we heard, for example interview, support message, chat) · `observed` (seen online, in a community, or in data)

**Rules for agents**

- Keep the person's own words. Add notes with the date; do not rewrite earlier notes.
- Never store names, contact details or anything that identifies a user. Describe them, for example "first-year student moving to Toronto".
- Stay on the problem until it is understood; do not jump to building.
- Before calling something new, check whether the plan already covers it (stories, `14_PARKING_LOT.md`), and mark it `covered` if so.
- Use the next free `C-NN` number; never reuse one.

---

## Quick capture

One line each, in the words of the person who faced it.

-

---

## Index

| ID | Challenge | Who | When | How painful | Status | Updated |
| --- | --- | --- | --- | --- | --- | --- |

How painful: `blocking` (could not continue) · `costly` (lost money, time or safety) · `annoying`

---

## Challenge details

<!-- Copy this template for each challenge being explored.

### C-NN — Short name

- **Status:** new | exploring | ideating | idea IDEA-NN | covered | out of scope
- **Who:** founder | user (how we heard) | observed (where)
- **When:** before the move | arrival day | first week | settling | later life
- **How painful:** blocking | costly | annoying
- **Raised:** YYYY-MM-DD

**The story.** What happened, in the person's words.

**What it cost.** Money, time, stress, safety, missed deadlines.

**How they coped.** What they did instead, and what they wish had existed.

**How common is it?** One person, many people, or unknown. Evidence if any.

**Solution sketches.**
- …

**Discussion.**
- YYYY-MM-DD — …

**Linked ideas.** IDEA-NN …

-->
