# Open questions

Decisions waiting on the owner. Remove an item once it's answered, and record the answer in an ADR or preferences.
_Last updated: 2026-12-19_

1. **Accept the first ADR batch** (0001–0020)? All are Proposed. The owner will review them later (said 2026-11-26).
2. **Which voice for Salty.** The audition page is at https://play.303.social/media/voice/audition/index.html (one line, five
   styles, eight voices). The provisional voice is Gemini 2.5 Pro TTS "Algenib", chosen without listening.
3. **The OpenRouter key.** Smartmouth uses Crayon Box's key "for now" (owner, 2026-11-26). Should it get its own key, with a spending limit?
4. **Live roasts** (ADR 0013, optional). Are they worth the latency and cost, or is the line bank enough?
5. **Auto-approve** AI questions for Tweens and up when the checker agrees (ADR 0011)? Off by default.
6. **ADR 0017 (design language)** now also records how the build follows it (tokens, `ui/kit.tsx`, exceptions; 2026-12-06). Accept it?
7. **The choices the mockups made** that the design guide didn't. They're listed at the bottom of the mockups page.
8. **Level Salty's recordings to one loudness?** ADR 0013 says they are, and they aren't (found 2026-12-08). It would
   change how loud every clip is, so it should be heard on an audition page first.
9. **ADR 0026: everyone answers the same question** (planned 2026-12-19 from the owner's answers). Accept it so it
   can be built? And should Snake Manor's missions follow the same rule?


Answered 2026-11-26 (recorded in preferences and the ADRs): working names stay; domain `play.303.social`; public
GitHub; Filthy captions bleeped; Salty may say any names; `/admin` uses our own password; deploy and go public; the TV app
on the office TV; auditions use one line in five styles, and models other than ElevenLabs are welcome.
