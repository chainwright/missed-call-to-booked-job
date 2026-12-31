import os,re,sys,json,html,urllib.request,urllib.parse
U=os.environ['N8N_WEBHOOKS'].rstrip('/')+'/'  # https://YOUR-NAME.app.n8n.cloud/webhook
def post(path,**d):
    r=urllib.request.Request(U+path,data=urllib.parse.urlencode(d).encode(),headers={'User-Agent':'twilio-like-test'})
    try: t=urllib.request.urlopen(r,timeout=40).read().decode()
    except urllib.error.HTTPError as e: return f'HTTP {e.code} '+e.read().decode()[:300]
    m=re.search('<Message>(.*)</Message>',t,re.S); return html.unescape(m[1]) if m else ('(silence)' if '<Response>' in t else t)
def missed(p,sid='CA1',st='no-answer'): return post('missed-call',From=p,CallSid=sid,CallStatus=st)
def text(p,b): return post('missed-call-reply',From=p,Body=b)
if __name__=='__main__':
    p='+15550100001'
    print('missed:',missed(p)); print('again:',missed(p,'CA2'))
    for b in ("hey my kitchen sink is leaking under the cabinet, can someone come friday","2"): print('>',b); print('<',text(p,b))
