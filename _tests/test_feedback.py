"""Verify the generated Jekyll pages without contacting any external service."""
import argparse
from html.parser import HTMLParser
from pathlib import Path


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def attr(self, key, value):
        return [a for _, a in self.tags if a.get(key) == value]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("site", type=Path)
    parser.add_argument("--enabled", action="store_true")
    args = parser.parse_args()
    paths = {
        "i-learn-by-building": "essay:i-learn-by-building",
        "agentic-organisations": "essay:agentic-organisations",
    }
    for slug, term in paths.items():
        path = args.site / "writing" / slug / "index.html"
        content = path.read_text(encoding="utf-8")
        page = Page(path)
        assert len(page.attr("id", "feedback")) == 1, slug
        assert len(page.attr("id", "feedback-title")) == 1, slug
        assert len(page.attr("id", "feedback-reference")) == 1, slug
        assert page.attr("href", "https://redoubtlabs.io/#collaborate"), slug
        backlinks = page.attr("name", "giscus:backlink")
        assert len(backlinks) == 1 and backlinks[0]["content"] == (
            "https://bluntmachetti.github.io/writing/" + slug + "/"
        ), slug
        assert page.attr("src", "/assets/js/article-feedback.js"), slug
        assert "https://bluntmachetti.github.io/writing/" + slug + "/" in content, slug
        assert not page.attr("src", "https://giscus.app/client.js"), "Giscus must be loaded on demand"
        assert bool(page.attr("data-term", term)) == args.enabled, slug
        if slug == "agentic-organisations":
            assert content.index('id="feedback"') < content.index('id="notes"')
            assert "unnecessarily complicated" in content
    for route in ("index.html", "writing/index.html"):
        assert not Page(args.site / route).attr("id", "feedback"), route
    print("PASS: two essays, unique article keys, original URLs, placement and lazy config; non-article pages unchanged")


if __name__ == "__main__":
    main()
