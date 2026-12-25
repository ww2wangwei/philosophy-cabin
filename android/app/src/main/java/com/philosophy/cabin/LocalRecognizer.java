package com.philosophy.cabin;

import android.content.Context;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import java.io.*;
import java.util.concurrent.*;
import org.vosk.Model;
import org.vosk.Recognizer;
import org.json.JSONObject;

/** Offline Mandarin transcription. The microphone is used only while a visible, user-started session is active. */
final class LocalRecognizer {
 interface Callback { void state(String state); void partial(String text); void done(String text); void fail(String message); }
 interface Check { void ok(String text); void fail(String message); }
 private static final int SR=16000, MAX_SECONDS=60;
 private final Context context; private final Handler main=new Handler(Looper.getMainLooper());
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private Model model; private volatile Session active; private boolean closed;
 private static final class Session {
  final Callback cb; volatile boolean stop,cancel; volatile AudioRecord audio;
  Session(Callback cb){this.cb=cb;}
 }
 LocalRecognizer(Context c){context=c.getApplicationContext();}
 private void copyAsset(String name,File file)throws IOException{
  String[] kids=context.getAssets().list(name);
  if(kids!=null&&kids.length>0){if(!file.exists()&&!file.mkdirs())throw new IOException("model directory");for(String child:kids)copyAsset(name+"/"+child,new File(file,child));return;}
  File parent=file.getParentFile();if(parent!=null&&!parent.exists()&&!parent.mkdirs())throw new IOException("model directory");
  try(InputStream in=context.getAssets().open(name);OutputStream out=new FileOutputStream(file)){byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);}
 }
 private Model ensureModel()throws IOException{
  if(model!=null)return model;
  File dir=new File(context.getFilesDir(),"asr-cn-0.22"), marker=new File(dir,"ready-3af8b0e7");
  if(!marker.isFile()){copyAsset("asr-cn",dir);try(OutputStream out=new FileOutputStream(marker)){out.write(1);}}
  model=new Model(dir.getAbsolutePath());return model;
 }
 synchronized boolean start(Callback cb){
  if(closed||active!=null)return false;
  Session session=new Session(cb);active=session;main.post(()->cb.state("preparing"));worker.execute(()->record(session));return true;
 }
 void stop(boolean cancel){
  Session s=active;if(s==null)return;
  s.cancel=cancel;s.stop=true;AudioRecord a=s.audio;
  if(a!=null){try{a.stop();}catch(Exception ignored){}}
 }
 private static String text(String json,String key){try{return new JSONObject(json).optString(key,"").replace(" ","").trim();}catch(Exception e){return "";}}
 private static void append(StringBuilder b,String value){if(!value.isEmpty())b.append(value);}
 private void record(Session s){
  Recognizer recognizer=null;AudioRecord audio=null;String result=null,error=null;
  try{
   Model m=ensureModel();if(s.stop){result="";return;}
   int min=AudioRecord.getMinBufferSize(SR,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT);
   if(min<=0)throw new IOException("手机不支持录音格式");
   audio=new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION,SR,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT,Math.max(min,8192));
   if(audio.getState()!=AudioRecord.STATE_INITIALIZED)throw new IOException("麦克风无法初始化");
   s.audio=audio;recognizer=new Recognizer(m,SR);
   if(s.stop){result="";return;}
   audio.startRecording();if(audio.getRecordingState()!=AudioRecord.RECORDSTATE_RECORDING)throw new IOException("麦克风无法开始录音");
   main.post(()->{if(active==s&&!s.stop)s.cb.state("listening");});
   long start=SystemClock.elapsedRealtime(),lastPartial=0;byte[] buf=new byte[4096];StringBuilder full=new StringBuilder();
   while(!s.stop&&SystemClock.elapsedRealtime()-start<MAX_SECONDS*1000L){
    int n=audio.read(buf,0,buf.length);
    if(n<0){if(s.stop)break;throw new IOException("麦克风读取失败");}
    if(n==0)continue;
    if(recognizer.acceptWaveForm(buf,n))append(full,text(recognizer.getResult(),"text"));
    long now=SystemClock.elapsedRealtime();
    if(now-lastPartial>240){lastPartial=now;String preview=full.toString()+text(recognizer.getPartialResult(),"partial");main.post(()->{if(active==s&&!s.stop)s.cb.partial(preview);});}
   }
   if(!s.cancel){main.post(()->{if(active==s)s.cb.state("processing");});append(full,text(recognizer.getFinalResult(),"text"));result=full.toString();}
   else result="";
  }catch(Throwable ex){if(s.cancel||s.stop)result="";else error=errorMessage(ex);}
  finally{
   if(audio!=null){try{audio.stop();}catch(Exception ignored){}try{audio.release();}catch(Exception ignored){}}
   s.audio=null;if(recognizer!=null)try{recognizer.close();}catch(Exception ignored){}
   final String finalResult=result==null?"":result,finalError=error;
   main.post(()->{synchronized(LocalRecognizer.this){if(active==s)active=null;}if(s.cancel)s.cb.done("");else if(finalError!=null)s.cb.fail(finalError);else s.cb.done(finalResult);});
  }
 }
 private static String errorMessage(Throwable ex){return ex instanceof SecurityException?"请先允许麦克风权限":"离线识别暂不可用：" +(ex instanceof IOException&&ex.getMessage()!=null?ex.getMessage():"本地模型或录音设备初始化失败");}
 void check(byte[] pcm,Check cb){
  if(closed||active!=null){cb.fail("请先结束语音输入");return;}
  worker.execute(()->{try{Model m=ensureModel();StringBuilder out=new StringBuilder();if(pcm!=null&&pcm.length>0){try(Recognizer r=new Recognizer(m,SR)){for(int o=0;o<pcm.length;){int n=Math.min(4096,pcm.length-o);byte[] b=java.util.Arrays.copyOfRange(pcm,o,o+n);if(r.acceptWaveForm(b,n))append(out,text(r.getResult(),"text"));o+=n;}append(out,text(r.getFinalResult(),"text"));}}String v=out.toString();main.post(()->cb.ok(v));}catch(Throwable e){main.post(()->cb.fail(errorMessage(e)));}});
 }
 synchronized void close(){if(closed)return;closed=true;stop(true);worker.execute(()->{if(model!=null){try{model.close();}catch(Exception ignored){}model=null;}});worker.shutdown();}
}
