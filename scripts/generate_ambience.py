"""Generate original environmental effects (not songs) with deterministic filtered noise."""
from pathlib import Path
import math, random, wave, struct
ROOT=Path(__file__).resolve().parents[1]/"public"/"ambient"
ROOT.mkdir(parents=True,exist_ok=True)
SR=22050
def make(kind,duration=12):
 r=random.Random(1821+sum(map(ord,kind))); n=int(SR*duration)
 low=0.;mid=0.;hiss=0.;out=[]
 for i in range(n):
  t=i/SR; x=r.uniform(-1,1);low=.995*low+.005*x;mid=.94*mid+.06*x;hiss=.55*hiss+.45*x
  if kind=="rain":
   v=(.17*(x-hiss)+.16*mid+.055*low)*(.82+.16*math.sin(2*math.pi*t/duration))
   if r.random()<.0015:v+=r.uniform(-.07,.07)
  elif kind=="wind":v=(.72*low+.04*mid)*(.42+.35*math.sin(2*math.pi*t/duration)+.18*math.sin(4*math.pi*t/duration))
  elif kind=="room":v=.28*low+.045*mid+.009*x
  else:
   # single decaying resonant impact, no melody.
   v=sum(.09*math.sin(2*math.pi*f*t)*math.exp(-t/d) for f,d in [(264,2.0),(419,1.1),(683,.7),(1061,.4)]) if t<8 else 0.
  fade=min(1,t/.22,max(0,(duration-t)/.22));v=max(-.9,min(.9,v*fade))
  out.append(int(v*32767))
 with wave.open(str(ROOT/(kind+".wav")),"wb") as w:
  w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(struct.pack("<"+"h"*len(out),*out))
for kind in ["rain","wind","room","incense"]:make(kind)
