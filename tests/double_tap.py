"""The same person sends "1" twice in the same second (or Twilio delivers it twice). One visit, and they still know their time."""
import random
from concurrent.futures import ThreadPoolExecutor as P
from say import *
RUN='%04d'%random.randint(0,9999); ps=['+1555%s%03d'%(RUN,i) for i in range(3)]; bad=0
for p in ps:
    missed(p,'D'+p[-7:]); text(p,'leaky faucet, any afternoon')
    with P(2) as ex: a=list(ex.map(lambda _: text(p,'1'),range(2)))
    b=text(p,'what time are you coming?'); ok=any(x.startswith('Booked') for x in a) and not any('just taken' in x for x in a) and 'is booked for' in b; bad+=not ok
    print('ok ' if ok else 'BAD',a,'| then asks ->',b)
print(len(ps)-bad,'of',len(ps))
with P(5) as ex: list(ex.map(lambda p: text(p,'cancel my visit'),ps))  # give the times back
