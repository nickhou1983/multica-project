from pathlib import Path
import unittest

from playwright.sync_api import expect, sync_playwright


class Playthrough(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def setUp(self):
        self.page = self.browser.new_page()
        self.addCleanup(self.page.close)
        self.page.clock.install(time=0)
        self.page.clock.pause_at(1000)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.goto(Path(__file__).with_name("index.html").resolve().as_uri())

    def click(self, name):
        self.page.get_by_role("button", name=name, exact=True).focus()
        self.page.keyboard.press("Enter")

    def test_title_to_victory_and_replay(self):
        page = self.page
        self.click("开始行动")
        # Use the authored gaps to plan jump timing, but play using only keyboard input.
        stages = page.evaluate("STAGES.map(({ gaps, width }) => ({ gaps, width }))")
        self.assertEqual(len(stages), 7)
        for index, stage in enumerate(stages, start=1):
            expect(page.locator("#stage")).to_contain_text(f"{index:02} / 07")
            expect(page.locator("#objective")).to_have_text("击败守门机，解锁出口")
            elapsed = 0
            page.keyboard.down("KeyJ")
            page.keyboard.down("KeyD")
            for left, _ in stage["gaps"]:
                jump_at = round((left - 40 - 76) * 1000 / 310)
                page.clock.run_for(jump_at - elapsed)
                page.keyboard.press("Space")
                elapsed = jump_at

            # Stop on the last stretch, within range but still in front of the guardian.
            firing_x = max(stage["width"] - 440, stage["gaps"][-1][1] + 30)
            firing_at = round((firing_x - 76) * 1000 / 310)
            page.clock.run_for(firing_at - elapsed)
            page.keyboard.up("KeyD")
            page.clock.run_for(3900)
            expect(page.locator("#objective"), f"stage {index}").to_have_text("出口已解锁 →")
            page.keyboard.down("KeyD")
            page.clock.run_for(1600)
            page.keyboard.up("KeyD")
            page.keyboard.up("KeyJ")
            if index < 7:
                expect(page.get_by_role("heading", name="街区已解锁")).to_be_visible()
                self.click("进入下一关")

        expect(page.get_by_role("heading", name="晨光已送达")).to_be_visible()
        self.click("再次行动")
        expect(page.locator("#stage")).to_contain_text("01 / 07")
        self.assertEqual(self.errors, [])

    def test_pause_fall_defeat_and_retry(self):
        page = self.page
        self.click("开始行动")
        page.keyboard.down("KeyD")
        page.clock.run_for(300)
        page.keyboard.press("Escape")
        expect(page.get_by_role("heading", name="行动暂停")).to_be_visible()
        page.clock.run_for(3000)
        expect(page.locator("#health")).to_have_attribute("aria-label", "护盾 5 / 5")
        page.keyboard.up("KeyD")
        self.click("继续行动")
        page.keyboard.down("KeyD")
        page.clock.run_for(15000)
        page.keyboard.up("KeyD")
        expect(page.get_by_role("heading", name="信号中断")).to_be_visible()
        self.click("重试本关")
        expect(page.locator("#stage")).to_contain_text("01 / 07")
        expect(page.locator("#health")).to_have_attribute("aria-label", "护盾 5 / 5")
        self.assertEqual(self.errors, [])


if __name__ == "__main__":
    unittest.main()
