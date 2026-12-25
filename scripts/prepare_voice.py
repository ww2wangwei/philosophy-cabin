"""Reproduce the pinned Android offline speech assets; only verified archives are extracted."""
from pathlib import Path, PurePosixPath
import urllib.request,hashlib,zipfile,shutil
ROOT=Path(__file__).resolve().parents[1]; CACHE=ROOT/"voice-deps"; CACHE.mkdir(exist_ok=True)
MODEL="vosk-model-small-cn-0.22.zip"
MODEL_HASH="3af8b0e7e0f835ae9d414ce5df580237a3cfb08d586c9fbbb0f7ff29ad5b14ba"
BASE="https://repo.maven.apache.org/maven2/"
def fetch(name,urls,expected):
 p=CACHE/name
 def valid(q):return q.is_file() and hashlib.sha256(q.read_bytes()).hexdigest()==expected
 if valid(p):return p
 tmp=p.with_suffix(p.suffix+".part")
 for url in urls:
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Philosophy-Cabin-build/1.4"}),timeout=90) as r,tmp.open("wb") as w:shutil.copyfileobj(r,w)
   if not valid(tmp):raise ValueError("checksum mismatch")
   tmp.replace(p);return p
  except Exception as e:print(f"{name}: download failed ({type(e).__name__}); trying next source")
 raise SystemExit("Unable to download verified "+name)
model=fetch(MODEL,["https://alphacephei.com/vosk/models/"+MODEL,"https://huggingface.co/localstack/vosk-models/resolve/main/"+MODEL,"https://raw.githubusercontent.com/kercre123/vosk-models/main/"+MODEL],MODEL_HASH)
dest=ROOT/"android/app/src/main/assets/asr-cn";dest.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(model) as z:
 if z.testzip():raise ValueError("invalid ZIP")
 for f in z.infolist():
  p=PurePosixPath(f.filename)
  if p.is_absolute() or ".." in p.parts or not p.parts or p.parts[0]!="vosk-model-small-cn-0.22":raise ValueError("unsafe archive member")
  if f.is_dir():continue
  target=dest.joinpath(*p.parts[1:]);target.parent.mkdir(parents=True,exist_ok=True)
  with z.open(f) as r,target.open("wb") as w:shutil.copyfileobj(r,w)
libs=ROOT/"android/app/libs";libs.mkdir(parents=True,exist_ok=True)
for name,url,sha in [
 ("vosk-android-0.3.75.aar","com/alphacephei/vosk-android/0.3.75/vosk-android-0.3.75.aar","ab2f8b91ac8051561aa325546b35fed9a68b36b8121bac5c6fb927525c4adfad"),
 ("jna-5.18.1.aar","net/java/dev/jna/jna/5.18.1/jna-5.18.1.aar","7f053e3ec99e14dd71259c82c1c8a02738d64a13c31226b2acc170f3060951e0")
]:
 p=fetch(name,[BASE+url],sha);shutil.copy2(p,libs/name)
print("Pinned offline Mandarin voice assets ready.")
