# Prototype page inspiration

Ideas for the web page **around** the iPhone frame: the space that isn't the Hivehold app itself. This is inspiration for the design spec, not a decision. It feeds the open question in `product-brief.md` about how the page around the phone is presented. Where an idea conflicts with the brief, the brief wins.

## References worth borrowing from

| Reference | What it does | What to take |
|---|---|---|
| **Figma prototype player** | Device frame on a flat, neutral background; small top bar with a flow picker and restart button; "hotspot hints" flash tappable areas blue when someone taps a dead spot. | Hotspot hints. Testers will tap things that aren't built, and the hint tells them where to go instead of leaving them lost. |
| **Maze and similar testing tools** | A "mission" card beside or above the prototype says what to do, with "I'm done" and "Give up" buttons. | The closest model for the usability study. |
| **Expo Snack, Appetize.io** | Split screen: a working panel on one side, a live phone on the other, with controls under the phone (device, OS, dark/light). | Controls under the phone for forcing states. |
| **Apple product pages, Framer app templates** | "Showcase" style: phone on a soft gradient or blurred background, callout labels pointing at parts of the screen, side content that changes as you scroll or tap. | Present-mode look for the booth demo. |

## Ideas by area

**Left: task panel.** Show the current study task as a short story, plus a step counter ("Task 2 of 4"), a **Done** button and a **Stuck?** button that reveals a hint. Keep the app's own labels out of the task text, or it hands testers the answer: write "Jordan offered to take one of your chores this week. Sort it out." rather than "Tap Swap and accept Jordan's request." Tell testers up front what is and isn't clickable.

**Right: context panel.** A persona card ("You are Maya. You share a house with Jordan and two others.") with a toggle to swap viewer. Seeing the same screen as Maya and as Jordan is a strong demo for a roommate app, especially for swaps. This panel can also explain numbered annotation pins placed on the phone, with a toggle to hide them during testing.

**Under or beside the phone: state controls.** Small switches that force states which would otherwise take many taps to reach: empty chore list, overdue chore, low hive health, a raised concern, the trash push notification sliding in, dark mode, larger text. The study's Wednesday/trash-due starting state should be one of these, as a reset.

**Bottom: screen map.** A strip of thumbnails of every screen with the current one highlighted. It can also show the tester's path as breadcrumbs, which helps when presenting results.

**Background.** Keep it calm: a muted colour or faint grid so the phone stands out. A status bar with a real-looking clock (the study is set on Wednesday, so it may need a fixed time). A subtle shadow or tilt for showcase, a flat straight-on view for testing.

**Facilitator tools (hidden behind a keyboard shortcut).** Restart, jump to any screen, a task timer, a misclick counter and a notes box that saves time-stamped observations. The study measures taps per action and times the user gets lost, so these give the team that data for free.

## Suggested structure: two modes, one toggle

- **Test mode** (usability study): task panel only. No annotations, persona swap or hints unless the tester presses Stuck?.
- **Present mode** (booth demo): annotations, persona swap and the screen map visible. Strangers use it without help, so the framing has to explain itself.

## Sources

- [Usability testing: how do we design effective tasks (Ubuntu)](https://ubuntu.com/blog/usability-testing-how-do-we-design-effective-tasks)
- [How to write tasks, Vol. 3: Prototype & wireframe usability testing (Trymata)](https://trymata.com/?p=3990)
- [Framer app mockup tool](https://framer.com/app-website-mockup-tool)
- [Webflow mockup showcases](https://webflow.com/made-in-webflow/mockups)
