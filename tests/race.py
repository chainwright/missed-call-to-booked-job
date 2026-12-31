"""Five people pick the same time at the same moment. Exactly one may get it."""
from concurrent.futures import ThreadPoolExecutor as P
import random
from say import *
RUN='%04d'%random.randint(0,9999)
ps=['+1555%s%03d'%(RUN,i) for i in range(5)]
with P(5) as ex:
    list(ex.map(lambda p: missed(p,'R'+p[-4:]),ps))
    offers=list(ex.map(lambda p: text(p,'need a plumber tuesday morning, clogged drain'),ps)); print(offers[0],'| same offer:',len(set(offers))==1)
    got=list(ex.map(lambda p: text(p,'1'),ps))
for p,g in zip(ps,got): print(p[-2:],g)
print('BOOKED:',sum(g.startswith('Booked') for g in got))
w=ps[[g.startswith('Booked') for g in got].index(True)]; print('sends 1 again:',text(w,'1')); print('moves it:',text(w,'can we do monday afternoon instead')); print(text(w,'1')); print('asks:',text(w,'what time are you coming?'))
with P(5) as ex: list(ex.map(lambda p: text(p,'cancel my visit'),ps))  # give the times back
