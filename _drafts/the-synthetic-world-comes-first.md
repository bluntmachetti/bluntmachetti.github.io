---
layout: post
title: "The Synthetic World Comes First"
# date: set on publish
description: "Why I threw away a feature-complete product and rebuilt it around a fake society — and why the fake society shipped first."
category: writing
log: "002"
read: "7 min"
summary: "My identity-exposure product had eighty endpoints and no way to prove any of them worked. The fix wasn't more tests — it was inverting the build order: generate a synthetic world with known answers first, then build the product against it. That world is now open source."
flags:
  - text: "build log"
    kind: ok
  - text: "post-mortem"
    kind: crit
  - text: "open source"
    kind: warn
---

The second version of my identity-exposure product was, by every visible measure, a success. Eighty-plus API endpoints. Breach lookups, data-broker removals, search-result triage, a cleanup copilot that could draft removal letters. Features users had actually asked for, shipped.

It was also untestable. Not under-tested — *untestable*. A product whose entire job is to analyse identities had no identities to analyse in test. Every assessment in CI ran against mocks that returned whatever the mocks were told to return. When the pipeline said "we found 3 breaches and 2 broker listings for this person," there was no way to ask the only question that matters: *is that the right answer?* There was no right answer. Green checkmarks everywhere, and every one of them a vibe.

## The inversion

The rebuild started from one decision that felt backwards at the time: **before writing a line of product code, build the world the product will be tested against.**

Not fixtures. Not a folder of sample JSON. A *world*: a small, internally consistent synthetic society, generated deterministically from a seed. People with names, birthdays, emails, phone numbers, jobs, schools. Relationships between them — relatives who share surnames and addresses, colleagues who share employers, classmates who share graduation years. And for each person, a scripted exposure history: which breaches they appear in, which broker sites list them, which search results mention them, including the name-collision false positive planted deliberately to punish sloppy matching.

Then you derive the internet from the world. Fake breach-index responses, fake search pages, fake broker listings, fake social profiles — all generated *from* the exposure scripts, so the expected output of every pipeline stage is computable before the pipeline exists.

That flips the epistemics of the whole project. The product no longer gets tested against what the mocks say; it gets graded against what the world knows. PII extraction gets precision and recall against planted identifiers with exact character spans. Connection inference gets edge recall against the planted relationship graph — and a false-edge rate against the collision packs. Risk scoring gets checked for calibration against scripted severities. Metrics instead of vibes.

## Safely fake, by construction

A synthetic identity dataset has one non-negotiable property: nothing in it can be mistaken for a real person. Not as a policy — as a mechanical guarantee.

Every record carries `synthetic: true`, enforced at the type level. Emails live on the reserved `example.test` domain. Phone numbers sit in the fictional North American `555-01xx` block. Addresses are on Example Avenue in Testville, postal code `00000`, country `ZZ`. National identifiers carry a `SYN-` prefix and a deliberately *invalid* checksum — verified invalid by a test that recomputes it. A build that could emit a plausible real-world identifier is a failed build.

This is what makes the corpus shareable. There is no anonymisation step because there is nothing to anonymise; the data is GDPR-inert by construction.

One more boundary matters, and it is physical, not procedural: the world's public observations and its evaluator-only answers live in separate artifacts, separate types, separate files, separately checksummed. Product code *cannot* touch the answer key — the constructors will not accept it. If you have ever watched a demo quietly read from the ground truth it was supposed to be graded against, you know why this boundary is load-bearing.

## The generator becomes the product's proof

Here is the part I did not expect: inverting the build order did not just make the product testable. It made the test world **good enough to ship on its own**.

When I surveyed the landscape, no public dataset of *linked multi-record personas with a relationship graph* existed. There are sentence-level PII corpora, and they are useful — but they have no graph structure, no planted relationships, no exposure ground truth. Anyone building privacy tooling, entity resolution, PII extraction, or exposure analysis faces the same gap I did: you cannot ethically test on real people, and unstructured fake data has no answers in it.

So the world shipped first. **SynthWorld** is now an Apache-2.0 Python package — `pip install idcognito-synthworld` — with seeded deterministic generation, five independently versioned schema contracts, frozen benchmark corpora authenticated by SHA-256 manifests, and a CI gate that holds it to 100% branch coverage and byte-for-byte reproducibility. The product it was built to test, Idcognito, is now being built against it, milestone by milestone, with accuracy metrics reported on every pull request.

Publishing was not an afterthought; it was a forcing function. A generator designed to be open-sourced *cannot* import product code, *cannot* embed product assumptions, *cannot* leak evaluator truth into public artifacts — and those are exactly the boundaries that keep it honest as an internal harness. Building to share and building to trust turned out to be the same discipline.

## The common thread

If you have read [I Learn by Building]({{ '/writing/i-learn-by-building/' | relative_url }}), you will recognise the shape. Aftershock grades AI agent societies against a disaster with known physics. IncidentGym scores incident responders against scenarios with deterministic outcomes. Arena tests governance mechanisms in economies where every transaction is logged. SynthWorld grades privacy systems against a society with known answers.

Different domains, one method: **build a deterministic world with planted ground truth, then make the system prove itself against it.** It is the only way I have found to make claims about AI-native systems that survive contact with a sceptic — including the sceptic I should have been the first time around.

The world is at [github.com/bluntmachetti/synthworld](https://github.com/bluntmachetti/synthworld). If you are building anything that extracts, links, or scores identity data, the answers are already planted — come measure yourself against them.
