"""Service tests run without local network sockets or a TensorFlow install."""
import hashlib
import json
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from fastapi import HTTPException, Response
from pydantic import ValidationError
from starlette.requests import Request
from website import features, server


class FeatureTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(dir=server.ROOT)
        self.previous = server.DB
        server.DB = Path(self.tmp.name)/'test.sqlite3'
        self.a = self.request('a'*64)
        self.b = self.request('b'*64)

    def tearDown(self):
        server.DB = self.previous
        self.tmp.cleanup()

    def request(self, owner, cookies=None):
        headers = []
        if cookies:
            headers = [(b'cookie', cookies.encode())]
        req = Request({'type':'http', 'method':'GET', 'path':'/', 'headers':headers, 'scheme':'http', 'server':('localhost',8000)})
        req.state.owner = owner
        return req

    def endpoint(self, path, method='GET'):
        return next(r.endpoint for r in server.app.routes if getattr(r,'path',None)==path and method in r.methods)

    def add(self, **values):
        data = {'mood':'low', 'energy':2, 'journal':'Stressed about my exam', 'tags':['exams','sleep'], 'sleep_hours':6, **values}
        return server.save_entry(server.Entry(**data), self.a)['id']

    def test_context_search_edit_and_ownership(self):
        entry_id=self.add()
        self.assertEqual(len(server.entries(self.a,q='when did I feel stressed about exams')),1)
        self.assertEqual(server.entries(self.b,q='exam'),[])
        self.assertEqual(server.entries(self.a,tag='relationships'),[])
        with self.assertRaises(HTTPException):
            server.edit_entry(entry_id,server.Entry(mood='good',energy=4),self.b)
        server.edit_entry(entry_id,server.Entry(mood='good',energy=4,tags=['work']),self.a)
        self.assertEqual(server.entries(self.a)[0]['tags'],['work'])
        self.assertTrue(server.entries(self.a)[0]['updated_at'])
        with self.assertRaises(HTTPException):
            server.entries(self.a,start='2026-04-10',end='2026-04-01')

    def test_adaptive_questions_and_consent(self):
        questions=self.endpoint('/api/checkin/questions')(mood='low',energy=2,tags='exams')['questions']
        self.assertTrue({'support','workload'}.issubset({q['id'] for q in questions}))
        self.add()
        guide=self.endpoint('/api/guide','POST')
        self.assertEqual(guide(features.GuideInput(mode='reflect'),self.a)['source_ids'],[])
        with self.assertRaises(HTTPException) as err:
            guide(features.GuideInput(mode='reflect',use_history=True),self.a)
        self.assertEqual(err.exception.status_code,403)
        self.endpoint('/api/preferences','PUT')(features.Settings(allow_history_guidance=True),self.a)
        self.assertEqual(len(guide(features.GuideInput(mode='reflect',use_history=True),self.a)['source_ids']),1)
        with self.assertRaises(HTTPException):
            guide(features.GuideInput(mode='invalid'),self.a)

    def test_toolkit_feedback_and_plans(self):
        self.endpoint('/api/toolkit/{activity_id}','PUT')('ground',self.a)
        self.endpoint('/api/activities/feedback','POST')(features.Feedback(activity_id='ground',rating=5),self.a)
        toolkit=self.endpoint('/api/toolkit')
        self.assertEqual(toolkit(self.a)[0]['id'],'ground')
        self.assertTrue(toolkit(self.a)[0]['saved'])
        self.assertTrue(all(x['rating_count']==0 for x in toolkit(self.b)))
        plan_id=self.endpoint('/api/plans','POST')(features.PlanInput(title='Study',steps=['Open notes','Pick one topic']),self.a)['id']
        update=self.endpoint('/api/plans/{plan_id}','PATCH')
        with self.assertRaises(HTTPException):
            update(plan_id,features.PlanProgress(completed=[0]),self.b)
        with self.assertRaises(HTTPException):
            update(plan_id,features.PlanProgress(completed=[9]),self.a)
        update(plan_id,features.PlanProgress(completed=[0]),self.a)
        self.assertEqual(self.endpoint('/api/plans')(self.a)[0]['completed'],[0])

    def test_summary_sources_and_date_ranges(self):
        entry_id=self.add()
        result=self.endpoint('/api/reflections')(self.a)
        self.assertEqual(result['source_ids'],[entry_id])
        self.assertEqual(result['contexts'][0]['source_ids'],[entry_id])
        self.assertEqual(result['average_sleep'],6)
        self.assertEqual(self.endpoint('/api/reflections')(self.b)['entry_count'],0)
        report=self.endpoint('/api/conversation-summary')(self.a)
        self.assertIn(str(entry_id),report['text'])
        self.assertNotIn('Stressed about my exam',report['text'])

    def test_scheduler_quiet_pause_and_deduplication(self):
        # Sunday, 19:30 Kolkata: one daily reminder and one scheduled reflection.
        at=datetime(2026,11,15,14,0,tzinfo=timezone.utc)
        settings={**features.DEFAULTS,'reminders_enabled':True,'weekly_enabled':True}
        with server.connect() as db:
            db.execute('INSERT INTO preferences VALUES (?,?)',(self.a.state.owner,json.dumps(settings)))
        features.scheduler_tick(server.connect,at)
        features.scheduler_tick(server.connect,at)
        with server.connect() as db:
            self.assertEqual(db.execute('SELECT COUNT(*) FROM notifications').fetchone()[0],2)
            self.assertEqual(db.execute('SELECT COUNT(*) FROM weekly_reports').fetchone()[0],1)
        settings['paused_until']='2026-11-16'
        with server.connect() as db:
            db.execute('UPDATE preferences SET settings=?',(json.dumps(settings),))
        features.scheduler_tick(server.connect,at+timedelta(days=1))
        with server.connect() as db:
            self.assertEqual(db.execute('SELECT COUNT(*) FROM notifications').fetchone()[0],2)
        self.assertTrue(features.quiet_time(datetime(2026,11,15,23),features.DEFAULTS))
        self.assertFalse(features.quiet_time(datetime(2026,11,15,14),features.DEFAULTS))
        # A 23:00 reminder is deferred to the next 08:00, rather than lost.
        from zoneinfo import ZoneInfo
        morning=datetime(2026,11,16,8,0,tzinfo=ZoneInfo('Asia/Kolkata'))
        self.assertEqual(features.due_slot(morning,'23:00',features.DEFAULTS).isoformat(),'2026-11-15')

    def test_retention_keeps_other_owner_and_invalidates_reports(self):
        self.add()
        with server.connect() as db:
            db.execute('UPDATE entries SET created_at=?',((datetime.now(timezone.utc)-timedelta(days=100)).isoformat(),))
            db.execute('INSERT INTO preferences VALUES (?,?)',(self.a.state.owner,json.dumps({**features.DEFAULTS,'retention_days':30})))
        server.save_entry(server.Entry(mood='good',energy=4),self.b)
        features.scheduler_tick(server.connect)
        self.assertEqual(server.entries(self.a),[])
        self.assertEqual(len(server.entries(self.b)),1)

    def test_accounts_login_lockout_and_full_delete(self):
        self.add()
        credentials=features.Credentials(username='testuser',password='a-strong-test-password')
        response=Response()
        self.endpoint('/api/account/register','POST')(credentials,self.a,response)
        with server.connect() as db:
            row=db.execute('SELECT * FROM accounts').fetchone()
            account_owner=row['owner']
            self.assertNotEqual(row['password_hash'],credentials.password)
            self.assertTrue(features.verify_password(credentials.password,row['password_hash']))
        req=self.request(account_owner)
        self.assertEqual(len(server.entries(req)),1)
        login=self.endpoint('/api/account/login','POST')
        auth_response=Response()
        login(credentials,self.b,auth_response)
        cookie=auth_response.headers['set-cookie'].split(';')[0].split('=',1)[1]
        with server.connect() as db:
            self.assertEqual(features.session_owner(db,cookie),account_owner)
        with self.assertRaises(HTTPException):
            login(features.Credentials(username='testuser',password='incorrect-pass'),self.b,Response())
        for _ in range(7):
            with self.assertRaises(HTTPException):
                login(features.Credentials(username='testuser',password='incorrect-pass'),self.b,Response())
        with self.assertRaises(HTTPException) as blocked:
            login(credentials,self.b,Response())
        self.assertEqual(blocked.exception.status_code,429)
        erase=self.endpoint('/api/privacy/delete','POST')
        with self.assertRaises(HTTPException):
            erase(features.DeleteData(confirmation='DELETE MY DATA',password='wrong'),req,Response())
        erase(features.DeleteData(confirmation='DELETE MY DATA',password=credentials.password),req,Response())
        with server.connect() as db:
            for table in (*features.OWNED_TABLES,'accounts','sessions'):
                self.assertEqual(db.execute(f'SELECT COUNT(*) FROM {table} WHERE owner=?',(account_owner,)).fetchone()[0],0)

    def test_middleware_cookie_matches_guest_owner(self):
        request=self.request('placeholder')
        async def next_handler(req):
            return Response('ok')
        coroutine=server.session(request,next_handler)
        with self.assertRaises(StopIteration) as done:
            coroutine.send(None)
        response=done.exception.value
        self.assertIn('buddy_session='+request.state.owner,response.headers['set-cookie'])
        self.assertIn('HttpOnly',response.headers['set-cookie'])
        self.assertIn('SameSite=strict',response.headers['set-cookie'])

    def test_private_export_and_notification_ownership(self):
        self.add()
        with server.connect() as db:
            notification_id=db.execute('INSERT INTO notifications(owner,kind,title,event_key,created_at) VALUES (?,?,?,?,?)',(self.a.state.owner,'checkin','Time to pause','private-key',features.now_iso())).lastrowid
        self.assertEqual(self.endpoint('/api/notifications')(self.b),[])
        with self.assertRaises(HTTPException):
            self.endpoint('/api/notifications/{notification_id}/read','PUT')(notification_id,self.b)
        exported=self.endpoint('/api/privacy/export')(self.a)
        self.assertEqual(len(exported['entries']),1)
        self.assertNotIn('owner',exported['entries'][0])
        self.assertNotIn('event_key',exported['notifications'][0])
        self.assertNotIn('password_hash',str(exported))

    def test_validation(self):
        for data in [{'timezone':'Not/AZone'},{'reminder_time':'26:70'},{'retention_days':2}]:
            with self.assertRaises(ValidationError):
                features.Settings(**data)
        with self.assertRaises(ValidationError):
            features.PlanInput(title='Task',steps=[''])
        with self.assertRaises(ValidationError):
            server.Entry(mood='good',energy=3,tags=['a'*41])


if __name__=='__main__':
    unittest.main()
