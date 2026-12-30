"""Check draft metadata without publishing a URL or writing to the registry."""
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'pipeline'))
from registry import AREAS, approve_link, card, RELEASE


class LinkTest(unittest.TestCase):
    def test_unknown_place(self):
        with self.assertRaises(ValueError):
            card('../elsewhere')

    def test_link_grammar_without_any_http_request(self):
        origin = 'https://www.openstreetmap.org/'
        link = origin + '?lugar=tijuana'
        approve_link(link, 'tijuana')
        for invalid in (origin, link+'#part', link+'&x=y', link+'&lugar=tijuana',
                        link.replace('https:', 'http:'), link.replace('tijuana', 'mexicali'),
                        link.replace('https://', 'https://visitor@'), link.replace('.org/', '.org:88/'),
                        link.replace('.org/', '.org/access/'), 'https://example.com/?lugar=tijuana',
                        'https://127.0.0.1/?lugar=tijuana', 'https://x.local/?lugar=tijuana'):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                approve_link(invalid, 'tijuana')

    def test_release_summaries_and_counts(self):
        if subprocess.run(['git', 'cat-file', '-e', RELEASE + '^{commit}'], cwd=ROOT,
                          stderr=subprocess.DEVNULL).returncode:
            self.skipTest('Fetch atlas/tijuana-cuatro first to regenerate the drafts')
        for slug in AREAS:
            data = card(slug)
            draft = ROOT / 'review/upstream/mexico-3d' / f'baja-{slug}.draft.json'
            self.assertEqual(data, json.loads(draft.read_text()))
            self.assertIsNone(data['live_url'])
            self.assertTrue(data['repo_url'].endswith('/tree/'+RELEASE))
            self.assertLessEqual(len(data['summary']), 240)
            self.assertIn('WebGL 2', data['summary'])
            self.assertIn('2D', data['summary'])
            self.assertNotIn('—', json.dumps(data,ensure_ascii=False))
            self.assertEqual(data['stats']['Paradas'], 13 if slug == 'tijuana' else 5)
            if slug == 'tijuana':
                self.assertEqual(data['stats']['Huellas en dos sectores'], 38941)
            if slug == 'valle-de-guadalupe':
                self.assertEqual(data['stats']['Polígonos de viñedo'], 505)


if __name__ == '__main__':
    unittest.main()
