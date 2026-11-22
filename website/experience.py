"""Companion content and optional, explicitly enabled conversational service."""
import json
import os
import urllib.request
import urllib.error
from urllib.parse import urlparse

import hashlib

from fastapi import HTTPException, Request
from pydantic import BaseModel, Field

from website.companion_style import RateLimiter, style_guidance

# Public endpoint that spends model tokens: keep it modest per visitor. Counters live in memory only.
conversation_limiter = RateLimiter(limit=30, window=600)

EXERCISES = {
    'breath': {'id':'breath','title':'Find a comfortable rhythm','duration':120,'type':'breath','intro':'Let the movement be a guide, not a target. Breathe normally or choose a different exercise whenever you need.','steps':[], 'source':'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/'},
    'ground': {'id':'ground','title':'Come back to the room','duration':0,'type':'steps','intro':'You do not need to tell Buddy what you notice. Skip any step that does not work for you.','steps':['Let your feet rest against the floor, or notice a comfortable point of contact.','Look for a shape or colour in your surroundings. Let your attention rest there.','Notice a texture you can feel. You can imagine a familiar texture instead.','Notice a sound, or something still around you. There is no need to search for the perfect answer.','Look around once more. Choose where you would like to place your attention next.'],'source':'https://www.who.int/publications/i/item/9789240003927/'},
    'release': {'id':'release','title':'Soften a little tension','duration':0,'type':'steps','intro':'Keep every movement gentle. Skip anything painful or uncomfortable. No stretching is required.','steps':['Find a position that supports you. Let your hands rest.','Notice whether you can soften your jaw without forcing it.','Let your shoulders lower a little, if comfortable.','Open and relax your hands, or simply notice where they rest.','Stay still for a moment. You can stop here or return to your day.'],'source':'https://www.who.int/publications/i/item/9789240003927/'},
    'rest': {'id':'rest','title':'A quiet visual pause','duration':90,'type':'rest','intro':'Rest your attention on the light, or look away. There is nothing to complete correctly.','steps':[],'source':None},
}
SCENARIOS = {
    'introduction': {'title':'Introduce yourself','description':'A short, low-pressure first conversation.','turns':[{'line':'Hi, I’m Sam. I don’t think we’ve met before.','examples':['Hi Sam, I’m Alex. Nice to meet you.','Hey, I’m Alex. Is this your first time here too?']},{'line':'Nice to meet you. What brought you here today?','examples':['I thought I would try something new.','I came with a friend. What about you?']},{'line':'I’m glad you came. Would you like to join us?','examples':['Thanks, I’d like that.','Thanks. I’ll take a moment first, then join you.']}]},
    'question': {'title':'Ask a question','description':'Practise asking for clarification from a teacher or colleague.','turns':[{'line':'Hi. What would you like help with?','examples':['Could you explain the last part again?','I have a question about the instructions. Is now a good time?']},{'line':'Of course. Which part would you like to go over?','examples':['I understand the first step, but I’m unsure what comes next.','Could you show me one example?']},{'line':'Does that explanation give you a starting point?','examples':['Yes, thank you. I’ll try it now.','Almost. Could I check one more detail?']}]},
    'boundary': {'title':'Set a small boundary','description':'Practise a clear response without over-explaining.','turns':[{'line':'Can you take this on today?','examples':['I can’t take on another task today.','I can help tomorrow, but I’m not available today.']},{'line':'Could you make an exception this time?','examples':['I understand it matters, but I’m still not available.','I can offer ten minutes of help, but I can’t take ownership of it.']},{'line':'Okay. Thanks for being clear.','examples':['Thank you for understanding.','I appreciate it. Let’s check what can wait.']}]},
    'phone': {'title':'Make a phone call','description':'Rehearse a simple appointment enquiry.','turns':[{'line':'Hello, reception. How can I help?','examples':['Hello. I’d like to ask about making an appointment.','Hi. Could you tell me your next available appointment?']},{'line':'Would morning or afternoon work better for you?','examples':['Afternoon would suit me better.','Could you tell me what times are available first?']},{'line':'Certainly. Is there anything else you would like to check?','examples':['Could you confirm what I should bring?','Thank you. Could you repeat the time so I can note it down?']}]},
}


def provider_config():
    endpoint=os.environ.get('BUDDY_AI_ENDPOINT','').strip()
    model=os.environ.get('BUDDY_AI_MODEL','').strip()
    parsed=urlparse(endpoint)
    valid=bool(endpoint and model and parsed.hostname and not parsed.fragment and (parsed.scheme=='https' or (parsed.scheme=='http' and parsed.hostname in {'localhost','127.0.0.1','::1'})) and not parsed.username and not parsed.password)
    return endpoint, model, parsed.hostname, valid


class Message(BaseModel):
    role: str
    content: str=Field(min_length=1,max_length=4000)


class Conversation(BaseModel):
    messages: list[Message]=Field(min_length=1,max_length=12)
    consent: bool=False
    intent: str='listen'
    # Optional style hints. Only allow-listed values reach the prompt; unknown values fall back to defaults.
    language: str='en'
    vibe: str='chill friend'
    name: str=Field(default='Nova',max_length=60)


def install(app,check_origin):
    @app.get('/api/companion/config')
    def config():
        _,_,host,ready=provider_config()
        return {'conversation_available':ready,'provider_host':host if ready else None,'storage':'Conversation text is not saved by Buddy. The configured model provider has its own data policies.'}

    @app.get('/api/companion/exercises')
    def exercises():
        return list(EXERCISES.values())

    @app.get('/api/companion/practice')
    def practice():
        return SCENARIOS

    @app.post('/api/companion/conversation')
    def converse(body:Conversation,request:Request):
        check_origin(request)
        endpoint,model,_,ready=provider_config()
        if not ready:
            raise HTTPException(503,'Open conversation is not connected. Quiet company, guided exercises, and conversation practice are available without it.')
        if not body.consent:
            raise HTTPException(403,'Please confirm that your messages may be sent to the configured model provider.')
        visitor=hashlib.sha256(str(getattr(request.state,'owner',None) or (request.client.host if request.client else 'anonymous')).encode()).hexdigest()[:24]
        if not conversation_limiter.allow(visitor):
            raise HTTPException(429,'That is a lot of messages in a short time. Take a breath, and try again in a few minutes. Exercises are always available.')
        if body.intent not in {'listen','think','next'} or any(m.role not in {'user','assistant'} for m in body.messages) or body.messages[-1].role!='user':
            raise HTTPException(422,'Choose a valid support style and message sequence.')
        system=('You are Buddy, an AI wellbeing companion, not a clinician. Be warm, mature, concise and nonjudgmental. Do not diagnose, prescribe, promise recovery, or claim human feelings. Do not encourage dependence, exclusivity, secrecy from trusted people, or replacing human relationships. Never require a mood rating or journal. Ask at most one relevant follow-up question. Listen before offering advice; respect the selected style: '+body.intent+'. For immediate danger, suicidal intent or imminent self-harm, respond compassionately, encourage immediate local emergency or crisis support and contacting a trusted person. Do not invent helpline numbers, guarantee safety, or provide harmful instructions. For medical concerns encourage qualified care. Do not endorse delusions or paranoia. Offer choices and permission to stop.')+' '+style_guidance(body.language,body.vibe,body.name,body.intent)
        payload={'model':model,'messages':[{'role':'system','content':system}]+[m.model_dump() for m in body.messages],'max_tokens':400,'temperature':0.6}
        headers={'Content-Type':'application/json'}
        key=os.environ.get('BUDDY_AI_KEY','')
        if key:
            headers['Authorization']='Bearer '+key
        try:
            req=urllib.request.Request(endpoint,data=json.dumps(payload).encode(),headers=headers,method='POST')
            # No automatic redirects: never forward personal messages to a different host.
            class NoRedirect(urllib.request.HTTPRedirectHandler):
                def redirect_request(self,*args,**kwargs):
                    return None
            with urllib.request.build_opener(NoRedirect).open(req,timeout=25) as response:
                result=json.loads(response.read(1000000))
            answer=result['choices'][0]['message']['content']
            if not isinstance(answer,str) or not answer.strip():
                raise ValueError('Empty response')
        except (urllib.error.URLError,TimeoutError,ValueError,KeyError,IndexError,TypeError):
            raise HTTPException(502,'Buddy could not reach the conversation service. Your message was not saved by Buddy. You can try again or choose an exercise.')
        return {'reply':answer[:4000],'saved':False}
