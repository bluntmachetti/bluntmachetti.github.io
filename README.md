# bluntmachetti.github.io

Personal site and writing hub for Kehinde (Kenny) Ademolu.

**Live:** [bluntmachetti.github.io](https://bluntmachetti.github.io)

## Structure

- `/` — Personal landing page (hero, current focus, latest essay, builds, connect)
- `/writing/` — Essays and personal build reflections

The top-nav **Builds** link scrolls to the builds section on the homepage (`/#builds`);
**About** links out to the GitHub profile.

## Project blogs (separate repos)

- [Aftershock](https://bluntmachetti.github.io/aftershock) — disaster response simulation
- [Arena](https://blog.redoubtlabs.dev/arena) — agentic economy simulation

## Local development

```bash
bundle install
bundle exec jekyll serve
```

## Article feedback

The shared post layout adds a feedback panel to published essays. The illustrated
Agentic Organisations essay places it just before Sources and notes. Private
feedback uses the **existing Redoubt Labs collaboration form** (select Researcher,
then Open a collaboration). The article title and canonical URL are available to
copy into the message. The site does not transmit anything automatically, create
a new mailing service, or publish an email address.

### Activate public discussions (owner action, not done by this PR)

Giscus is free, open source, and uses the site's existing public GitHub
repository. No new server or Pages workflow is required. It does require the
owner to:

1. In the repository settings, enable **Discussions**. Create a dedicated
   **Article feedback** category with the **Announcements** format; only
   maintainers and Giscus can create threads. Keep discussion posts public.
2. Install the [Giscus GitHub app](https://github.com/apps/giscus) for
   **only this public repository**.
3. In the [Giscus configuration UI](https://giscus.app/), choose
   `bluntmachetti/bluntmachetti.github.io` and Article feedback. Copy the
   actual opaque repo and category IDs into `_config.yml` under
   `feedback.giscus` (the public repo ID is already recorded) and set `enabled: true` only after verifying those values.
   Do not commit credentials. Missing fields leave the widget disabled.
4. Review and merge via the existing Pages process when ready. On the live site,
   open the two article panels, verify independent mapping, and verify the
   approved category. An approved test comment on a single article can confirm
   its thread; the other article must not show that comment. Do not create test
   public comments or send private feedback automatically.

The embed loads only when a reader opens the public panel; Giscus also lazily
loads its iframe. It uses strict, explicit discussion keys, restricts search to
the dedicated category, and does not emit metadata or enable post reactions.
Giscus automatically creates a persistent discussion on first contribution;
existing articles do not require pre-created threads. Keep the key unchanged if
the display title changes. A canonical permalink is the fallback key for future
articles; set a fixed key before moving a permalink. The repo's `giscus.json`
restricts embedding to the personal site's actual origin. Visitors can still
use GitHub Discussions directly without loading the iframe.

Optional front matter:

```yaml
feedback: false               # disable the entire feedback section
feedback_discussion: false    # disable public discussion, keep private feedback
feedback_discussion_key: "essay:my-stable-id"
feedback_heading: "What am I missing?"
feedback_paragraphs:
  - "A specific question for readers of this piece."
```

The default feedback text is inherited automatically. For an article with custom
endmatter, set `feedback_placement: before_references` **and** insert
`{% include article-feedback.html %}` immediately before its references so the
shared layout does not duplicate it. Drafts do not get feedback panels.
The form route can be changed centrally under `feedback.private_contact_url`;
clear the value to fall back to existing LinkedIn/X messaging links. A GitHub
account is not required for private feedback; social messaging availability
depends on those platforms' rules.

### Checking the feedback

With the existing Jekyll dependencies installed:

```bash
bundle exec jekyll build
python3 _tests/test_feedback.py _site
```

To verify the configured state **without enabling comments or connecting to the
real service**, build with a temporary override outside the repository containing
fixture-only repo/category IDs and `enabled: true`. Pass both config files to
Jekyll and run `python3 _tests/test_feedback.py _site --enabled`. Never deploy
dummy IDs. For a browser smoke test, open the served site on desktop and at
320px/390px, tab through both feedback panels, test the copy reference button,
and verify no request to giscus.app occurs before opening the public panel.
Opening a fixture panel requires a network stub; test the real embed only
after the owner configuration is complete. For 3rd-party outages, the GitHub
link and private contact remain available. Inspect the printed illustrated
article: reader-only feedback controls are omitted.
