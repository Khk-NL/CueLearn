import unittest

from tasks import visible


class VisibleTests(unittest.TestCase):
    def test_A1_default(self):
        task = {"name": "甲"}
        self.assertEqual(visible([task]), [task])

    def test_A2_hidden(self):
        self.assertEqual(visible([{"name": "甲", "active": False}]), [])

    def test_A3_order(self):
        tasks = [{"name": "丙", "active": True},
                 {"name": "乙", "active": False},
                 {"name": "甲"}]
        self.assertEqual([task["name"] for task in visible(tasks)], ["丙", "甲"])
