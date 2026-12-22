import json
import tempfile
import unittest
from pathlib import Path

from server.app import create_app


class StudyMathsApiTest(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        root = Path(self.temp_dir.name)
        self.video_dir = root / 'videos'
        self.video_dir.mkdir()
        self.app = create_app({
            'TESTING': True,
            'SECRET_KEY': 'test-secret',
            'DATABASE': str(root / 'test.sqlite3'),
            'VIDEO_DIR': str(self.video_dir),
            'DESMOS_API_KEY': 'test-desmos-key',
            'SEARCH_ENABLED': False,
        })
        self.client = self.app.test_client()

    def tearDown(self):
        self.temp_dir.cleanup()

    def register(self):
        return self.client.post('/api/auth/register', json={
            'email': 'student@example.com', 'password': 'password123',
        })

    def test_catalog_contains_every_syllabus_dot_point(self):
        response = self.client.get('/api/lessons')
        self.assertEqual(response.status_code, 200)
        lessons = response.get_json()['lessons']
        self.assertEqual(len(lessons), 178)
        self.assertEqual(len({lesson['code'] for lesson in lessons}), 178)
        self.assertEqual(lessons[0]['code'], '1.1.1')
        self.assertEqual(lessons[-1]['code'], '4.3.10')
        self.assertTrue(all(lesson['video']['channel'] == 'Eddie Woo' for lesson in lessons))

    def test_rich_lesson_content_schema(self):
        summaries = self.client.get('/api/lessons').get_json()['lessons']
        for summary in summaries:
            lesson = self.client.get(f"/api/lessons/{summary['code']}").get_json()['lesson']
            with self.subTest(lesson=lesson['code']):
                self.assertIn(lesson.get('contentStatus'), {'transcript_based', 'pending_transcript', 'pending_review'})
                self.assertTrue(lesson['explanation']['intro'])
                self.assertTrue(lesson['explanation']['sections'])
                self.assertEqual(len(lesson['animations']), 1)
                self.assertGreaterEqual(len(lesson['questions']), 3)
                self.assertLessEqual(sum(q.get('type') == 'multipleChoice' for q in lesson['questions']), 1)
                self.assertGreaterEqual(sum(q.get('type') != 'multipleChoice' for q in lesson['questions']), 2)
                for question in lesson['questions']:
                    self.assertTrue(question['prompt'])
                    self.assertTrue(question['explanation'])
                    self.assertGreater(question['marks'], 0)
                    self.assertTrue(question['scsaFocus'])
                    if question['type'] == 'multipleChoice':
                        self.assertIn(question['answer'], range(len(question['options'])))
                    else:
                        self.assertTrue(question['answer'])

    def test_account_validation_and_login(self):
        invalid = self.client.post('/api/auth/register', json={'email': 'bad', 'password': 'short'})
        self.assertEqual(invalid.status_code, 400)
        self.assertEqual(self.register().status_code, 201)
        self.client.post('/api/auth/logout')
        self.assertEqual(self.client.post('/api/auth/login', json={
            'email': 'student@example.com', 'password': 'wrong-password',
        }).status_code, 401)
        self.assertEqual(self.client.post('/api/auth/login', json={
            'email': 'student@example.com', 'password': 'password123',
        }).status_code, 200)
        self.assertEqual(self.client.get('/api/auth/me').get_json()['user']['email'], 'student@example.com')

    def test_search_detail_and_progress_workflow(self):
        self.register()
        search = self.client.get('/api/lessons?q=derivative')
        self.assertEqual(search.status_code, 200)
        self.assertGreater(search.get_json()['total'], 0)
        self.assertEqual(search.get_json()['searchMode'], 'lexical')
        self.assertEqual(self.client.get('/api/search/status').get_json()['mode'], 'lexical')
        detail = self.client.get('/api/lessons/2.3.6')
        self.assertEqual(detail.status_code, 200)
        lesson = detail.get_json()['lesson']
        self.assertEqual(len(lesson['questions']), 3)
        self.assertIn('interactive', lesson)
        self.assertIn('workedExample', lesson)
        update = self.client.put('/api/progress/2.3.6', json={
            'status': 'completed', 'score': 3, 'totalQuestions': 3, 'lastPositionSeconds': 42,
        })
        self.assertEqual(update.status_code, 200)
        self.assertEqual(update.get_json()['progress']['status'], 'completed')
        stats = self.client.get('/api/stats').get_json()
        self.assertEqual(stats['completed'], 1)
        self.assertEqual(stats['total'], 178)
        self.assertEqual(self.client.get('/api/continue').get_json()['lesson']['code'], '2.3.7')
        self.client.put('/api/progress/2.3.7', json={'status': 'in_progress'})
        self.assertEqual(self.client.get('/api/continue').get_json()['lesson']['code'], '2.3.7')

    def test_desmos_configuration_and_curated_examples(self):
        response = self.client.get('/api/desmos/config')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {'enabled': True, 'apiKey': 'test-desmos-key'})
        lesson = self.client.get('/api/lessons/2.3.9').get_json()['lesson']
        self.assertEqual(lesson['interactive']['desmos']['title'], 'Move the tangent point on y = x²')
        question_lesson = self.client.get('/api/lessons/2.3.6').get_json()['lesson']
        self.assertTrue(any(question.get('desmos') for question in question_lesson['questions']))

    def test_widget_endpoints(self):
        for path in ('/api/widgets/progress', '/api/widgets/quick-actions'):
            response = self.client.get(path)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers['Cache-Control'], 'no-store')
            data = response.get_json()
            self.assertIn('progressText', data)
            self.assertIn('continueText', data)

    def test_playback_rate_preference(self):
        unauthorized = self.client.put('/api/account/playback-rate', json={'playbackRate': 1.5})
        self.assertEqual(unauthorized.status_code, 401)
        self.register()
        saved = self.client.put('/api/account/playback-rate', json={'playbackRate': 1.7})
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.get_json()['playbackRate'], 1.7)
        self.assertEqual(self.client.get('/api/auth/me').get_json()['user']['playbackRate'], 1.7)
        for invalid in (0, 3.1, 'not-a-number', None):
            response = self.client.put('/api/account/playback-rate', json={'playbackRate': invalid})
            self.assertEqual(response.status_code, 400)
        self.client.post('/api/auth/logout')
        login = self.client.post('/api/auth/login', json={
            'email': 'student@example.com', 'password': 'password123',
        })
        self.assertEqual(login.get_json()['user']['playbackRate'], 1.7)

    def test_progress_requires_authentication(self):
        response = self.client.put('/api/progress/1.1.1', json={'status': 'in_progress'})
        self.assertEqual(response.status_code, 401)

    def test_youtube_fallback_and_local_range_stream(self):
        # Force the fallback branch even after this lesson has a real encode.
        import sqlite3
        connection = sqlite3.connect(self.app.config['DATABASE'])
        row = connection.execute('SELECT video_json FROM lessons WHERE code = ?', ('1.1.1',)).fetchone()
        video = json.loads(row[0])
        video['localPath'] = None
        connection.execute('UPDATE lessons SET video_json = ? WHERE code = ?', (json.dumps(video), '1.1.1'))
        connection.commit()
        connection.close()
        fallback = self.client.get('/api/lessons/1.1.1/video')
        self.assertEqual(fallback.status_code, 200)
        self.assertEqual(fallback.get_json()['mode'], 'youtube')
        self.assertIn('youtube.com/embed/', fallback.get_json()['embedUrl'])

        video_path = self.video_dir / 'sample.mp4'
        video_path.write_bytes(b'0123456789')
        # Update the catalog row through SQLite so the test exercises the real resolver.
        connection = sqlite3.connect(self.app.config['DATABASE'])
        row = connection.execute('SELECT video_json FROM lessons WHERE code = ?', ('1.1.1',)).fetchone()
        video = json.loads(row[0])
        video['localPath'] = 'sample.mp4'
        connection.execute('UPDATE lessons SET video_json = ? WHERE code = ?', (json.dumps(video), '1.1.1'))
        connection.commit()
        connection.close()
        source = self.client.get('/api/lessons/1.1.1/video')
        self.assertEqual(source.get_json()['mode'], 'local')
        partial = self.client.get('/api/videos/1.1.1/stream', headers={'Range': 'bytes=0-3'})
        self.assertEqual(partial.status_code, 206)
        self.assertEqual(partial.data, b'0123')
        partial.close()

    def test_missing_static_asset_is_not_spa_html(self):
        response = self.client.get('/assets/does-not-exist.js')
        self.assertEqual(response.status_code, 404)
        self.assertNotIn(b'<!doctype html>', response.data.lower())

    def test_dotted_lesson_route_uses_spa_fallback(self):
        response = self.client.get('/lesson/2.3.6')
        self.assertEqual(response.status_code, 200)
        self.assertIn(b'<!doctype html>', response.data.lower())
        response.close()


if __name__ == '__main__':
    unittest.main()
