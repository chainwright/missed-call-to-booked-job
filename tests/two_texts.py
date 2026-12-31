"""People send two texts in a row. Each pair below goes out while the first one is still being worked on."""
import random,threading,time
from say import *
RUN='%04d'%random.randint(0,9999); p=lambda i:'+1555%s%03d'%(RUN,i)
def both(who,a,b,gap):
    got=['','']; t=threading.Thread(target=lambda:got.__setitem__(0,text(who,a))); t.start(); time.sleep(gap); got[1]=text(who,b); t.join(); return got
def stop(i,gap):
    missed(p(i),'S%s%d'%(RUN,i)); got=both(p(i),'need a plumber tuesday morning, clogged drain','STOP',gap); after=text(p(i),'hello?')
    return after=='(silence)','STOP right behind a request',got+[after]
def two_times(i,gap):
    missed(p(i),'T%s%d'%(RUN,i)); text(p(i),'clogged drain, any morning'); got=both(p(i),'1','2',gap)
    first=sum(g.startswith('Booked') for g in got); left=text(p(i),'cancel my visit'); again=text(p(i),'cancel my visit')
    return first==1 and 'is cancelled' in left and 'no visit booked' in again,'"1" and "2" together: one visit',got+[left,again]
def split(i,gap):
    missed(p(i),'P%s%d'%(RUN,i)); text(p(i),'clogged drain, any morning'); got=both(p(i),'thanks, that is great','1',gap); left=text(p(i),'cancel my visit')
    return 'is cancelled' in left,'a thank you beside the pick: the visit is not forgotten',got+[left]
def stranger(i,gap):
    got=both(p(i),'clogged drain','tuesday morning please',gap); last=text(p(i),'1'); left=text(p(i),'cancel my visit')
    return last.startswith('Booked') and 'is cancelled' in left,'a new number that never called, two texts at once',got+[last,left]
def picture(i,gap):
    got=post('missed-call-reply',From=p(i),Body='',NumMedia='1',MediaUrl0='https://example.com/leak.jpg')
    return 'picture' in got,'a picture and no words',[got]
def back(i,gap):
    text(p(i),'STOP'); a=text(p(i),'hello?'); b=text(p(i),'START'); return a=='(silence)' and 'back on' in b,'STOP, then START',[a,b]
if __name__=='__main__':
    jobs=[(f,g) for f in (stop,two_times,split,stranger) for g in (.05,.3,.8)]+[(picture,0),(back,0)]
    out=[f(k,g) for k,(f,g) in enumerate(jobs)]  # one pair at a time, or these people take each other's times
    for (ok,what,got),(f,g) in zip(out,jobs): print('ok ' if ok else 'BAD',what,'' if ok else f'(gap {g}) {got}')
    print(sum(o[0] for o in out),'of',len(out))
