"""Check public entry points and film playback at phone and desktop widths."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

PROJECT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_width(browser, url, width):
    page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # Advance the film clock quickly while still painting each guided state.
    page.add_init_script("""
        const originalRAF = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = callback => originalRAF(time => callback(time * 120));
    """)
    page.goto(url)
    select = page.locator("#slide-select")
    select.locator("option").first.wait_for(state="attached")
    main, studies = select.locator("optgroup").evaluate_all(
        "(groups) => groups.map(group => [...group.children].map(option => option.value))"
    )
    assert len(main) == 13 and len(studies) == 6
    assert main[0] == "data" and main[-1] == "families"
    visited = 0
    for chapter in main + studies:
        if chapter in studies:
            page.goto(f"{url}#{chapter}")
        assert select.input_value() == chapter
        assert page.locator("#paper-link").get_attribute("href").startswith("https://")
        assert page.locator("#chapter-title").inner_text().strip()
        assert page.locator("#stage").is_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, chapter)
        page.evaluate("""() => {
            const label = document.querySelector('#step-count');
            window.stepsSeen = new Set([label.textContent]);
            window.stepObserver?.disconnect();
            window.stepObserver = new MutationObserver(() => window.stepsSeen.add(label.textContent));
            window.stepObserver.observe(label, {childList: true, subtree: true});
        }""")
        page.locator("#run").click()
        page.wait_for_function("document.querySelector('#run').title.includes('again')")
        current, total = map(int, page.locator("#step-count").inner_text().split("/"))
        assert current == total == page.evaluate("window.stepsSeen.size"), (width, chapter)
        visited += total
        if chapter == "families":
            assert page.locator("#compare-panel").is_visible()
            assert page.locator("#compare-panel [data-family-index]").count() == 5
        page.locator("#next").click()
    assert not errors, errors
    page.close()
    print(f"{width}px · {len(main)} main chapters, {len(studies)} paper studies, {visited} captions", flush=True)


if __name__ == "__main__":
    handler = partial(QuietHandler, directory=str(PROJECT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_BINARY"))
            for width in (320, 390, 1280):
                check_width(browser, f"http://127.0.0.1:{server.server_port}/docs/", width)
            browser.close()
        finally:
            server.shutdown()
