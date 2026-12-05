import tempfile
import unittest
from pathlib import Path
from fastapi import HTTPException
from starlette.requests import Request
from pydantic import ValidationError
from website import server


class WebsiteTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(dir=server.ROOT)
        self.previous = server.DB
        server.DB = Path(self.temp.name) / 'test.sqlite3'
        self.client = Request({'type':'http','method':'GET','path':'/','headers':[], 'scheme':'http', 'server':('localhost',8000)})
        self.other = Request({'type':'http','method':'GET','path':'/','headers':[], 'scheme':'http', 'server':('localhost',8000)})
        self.client.state.owner = 'a' * 64
        self.other.state.owner = 'b' * 64

    def tearDown(self):
        server.DB = self.previous
        self.temp.cleanup()

    def test_journal_isolation_validation_and_delete(self):
        entry = {'mood': 'good', 'energy': 3, 'journal': 'A quiet afternoon.', 'habits': ['water']}
        entry_id = server.save_entry(server.Entry(**entry), self.client)['id']
        self.assertEqual(len(server.entries(self.client)), 1)
        self.assertEqual(server.entries(self.other), [])
        with self.assertRaises(HTTPException) as err:
            server.delete_entry(entry_id, self.other)
        self.assertEqual(err.exception.status_code, 404)
        with self.assertRaises(HTTPException):
            server.save_entry(server.Entry(**{**entry, 'mood':'invalid'}), self.client)
        with self.assertRaises(ValidationError):
            server.Entry(**{**entry, 'energy':9})
        self.assertEqual(server.delete_entry(entry_id, self.client).status_code, 204)
        self.assertEqual(server.entries(self.client), [])

    def test_origin_protection(self):
        request = Request({'type':'http','method':'POST','path':'/','headers':[(b'origin', b'https://other.example')], 'scheme':'http','server':('localhost',8000)})
        with self.assertRaises(HTTPException) as err:
            server.check_origin(request)
        self.assertEqual(err.exception.status_code, 403)

    def test_website_and_assets(self):
        import re
        self.assertTrue(Path(server.index().path).is_file())
        dist = server.ROOT / 'dist'
        html = (dist / 'index.html').read_text(encoding='utf-8')
        # The Vite build emits hashed file names (index-abc123.js), so check what
        # index.html actually references instead of fixed names like app.js.
        paths = re.findall(r'(?:href|src)="(/assets/[^"]+)"', html)
        self.assertTrue(paths, 'index.html references no built assets')
        for p in paths:
            self.assertTrue((dist / p.lstrip('/')).is_file(), f'missing built asset: {p}')
        self.assertTrue(any(p.endswith('.js') for p in paths), 'no script referenced')
        self.assertTrue(any(p.endswith('.css') for p in paths), 'no stylesheet referenced')


if __name__ == '__main__':
    unittest.main()
