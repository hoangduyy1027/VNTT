# Vietnam in the two world wars: review expansion, 9 December 2026

The expansion adds 89 original four-option questions: 18 on World War I and its effects, 27 on the interwar years, and 44 on World War II through the August Revolution and the declaration of independence. All 398 previously stored question records and IDs are retained; the learner-facing bank now has 369 multiple-choice questions. The 118 legacy non-choice records remain readable for saved attempts.

The source question files are `worldwars/ww1-questions.json` and `worldwars/ww2-questions.json`. Each includes provenance, a coverage outline and explicit interpretive limits. Their 47 source entries include museum collections, archival documents and scholarly research; entries are not necessarily 47 distinct institutions or URLs. The source registry is merged before embedding the bank.

## Editorial decisions

- Distinguish soldiers, laborers and military support roles; avoid a single recruitment total across inconsistent geographic/statistical scopes.
- Distinguish a request made in 1919 from rights actually granted and receipt of a document from diplomatic recognition.
- Separate changes in tactics and immediate demands in 1930–1931 and 1936–1939 from the longer independence objective.
- Separate the outbreak of war in 1939, Japanese entry in 1940, the coup of 9 March 1945 and the directive of 12 March.
- Explain the famine through interacting policies, production and distribution problems, with qualified geographic scope and estimates; do not imply it disappeared when power changed hands.
- Separate political mobilization, armed preparation and international opportunity. Distinguish Japan's public surrender announcement on 15 August from the signed instrument on 2 September.
- Distinguish August seizure of power from the 2 September declaration, and the revolutionary front from the party and state institutions.
- Do not infer uniform territorial control or historical administrative borders from a modern outline map.
- Source excerpts are not reproduced as invented primary documents; hypothetical exercises are labeled as pedagogical scenarios.

The two 1914–1918 Online PDFs were successfully retrieved and read through indexed PDF references, but a fresh request to one landing URL returned Anubis access denied. The verified URLs are retained without guessing alternate routes. Source availability can change.

## Learning flow

The existing stage → one or more small periods → question count flow remains. In the fourth major stage, a learner can additionally choose one of three focused tracks. Each track has five learning steps: context, developments/preparation, causes/significance, comparison, and synthesis/application.

Guided practice prioritizes questions whose latest graded response is not correct, then follows learning-step order. Correctly answered items are used again after the remaining items have been sampled. Answer choices are still shuffled. Randomized practice and self-tests remain available. The progress wording explicitly refers to the checked draft and up to 20 locally stored completed attempts; it is not a claim of mastery. A self-explanation prompt at the end of each themed round asks the learner to connect the ideas.

## Validation

`qa-worldwars.cjs` exercises all new questions through guided rounds, verifies grading, feedback, targeted retry, all five learning steps, thematic URL restoration, draft preservation and exam behavior. `qa-scoped-quiz.cjs` exercises scope selection across all 41 periods and checks every previous question record is unchanged. Reports are stored alongside this note. Browser checks cover the new track controls and question/feedback screens in the managed preview.
