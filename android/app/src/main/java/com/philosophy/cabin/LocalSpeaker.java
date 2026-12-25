package com.philosophy.cabin;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.util.*;

/** Synthesize to a private temporary audio file and use media playback; no system volume changes. */
final class LocalSpeaker {
 interface Callback {void done(String engine,int chunks,long audioBytes);void fail(String error);}
 private final Context context;private final Handler main=new Handler(Looper.getMainLooper());
 private TextToSpeech tts;private MediaPlayer player;private File file;private Job current;private int serial;private Runnable timeout;
 private static final class Job{
  final List<String> pieces,engines;final float rate;final Callback callback;int index,attempt,played;long bytes;String engine="";
  Job(List<String> pieces,List<String> engines,float rate,Callback cb){this.pieces=pieces;this.engines=engines;this.rate=rate;this.callback=cb;}
 }
 LocalSpeaker(Context c){context=c.getApplicationContext();}
 private List<String> engines(){
  LinkedHashSet<String> installed=new LinkedHashSet<>();
  for(ResolveInfo ri:context.getPackageManager().queryIntentServices(new Intent(TextToSpeech.Engine.INTENT_ACTION_TTS_SERVICE),0))if(ri.serviceInfo!=null)installed.add(ri.serviceInfo.packageName);
  LinkedHashSet<String> order=new LinkedHashSet<>();
  if(installed.contains("com.oplus.ttsaccessibilityengine"))order.add("com.oplus.ttsaccessibilityengine");
  if(installed.contains("com.google.android.tts"))order.add("com.google.android.tts");
  String setting=android.provider.Settings.Secure.getString(context.getContentResolver(),"tts_default_synth");
  if(setting!=null&&installed.contains(setting))order.add(setting);
  return new ArrayList<>(order);
 }
 static List<String> segments(String input){
  List<String> result=new ArrayList<>();String s=input.trim();
  for(int offset=0;offset<s.length();){int end=Math.min(s.length(),offset+650);if(end<s.length()){int low=Math.max(offset+120,end-150);for(int j=end-1;j>=low;j--){if("。！？；，、!?;,.\n".indexOf(s.charAt(j))>=0){end=j+1;break;}}if(end>offset&&Character.isHighSurrogate(s.charAt(end-1)))end--;}
   if(end<=offset)end=Math.min(s.length(),offset+650);String part=s.substring(offset,end).trim();if(!part.isEmpty())result.add(part);offset=end;
  }return result;
 }
 void speak(String text,float rate,Callback callback){
  stop();List<String> pieces=segments(text);List<String> names=engines();
  if(names.isEmpty()){callback.fail("手机没有可用的中文语音引擎");return;}
  if(pieces.isEmpty()){callback.fail("没有可朗读的文字");return;}
  current=new Job(pieces,names,Math.max(.72f,Math.min(1.25f,rate)),callback);beginEngine(current);
 }
 private void arm(Job j,int token,int delay,Runnable work){disarm();timeout=()->{if(current==j&&serial==token)work.run();};main.postDelayed(timeout,delay);}
 private void disarm(){if(timeout!=null){main.removeCallbacks(timeout);timeout=null;}}
 private void beginEngine(Job j){
  if(current!=j)return;releaseResources();final int token=++serial;
  if(j.attempt>=j.engines.size()){finish(j,"没有可用的本地中文朗读声音。请检查系统语音包或媒体音量。");return;}
  String name=j.engines.get(j.attempt++);j.engine=name;
  arm(j,token,6500,()->beginEngine(j));
  try{tts=new TextToSpeech(context,status->main.post(()->{
   if(current!=j||serial!=token||tts==null)return;disarm();
   if(status!=TextToSpeech.SUCCESS){beginEngine(j);return;}
   try{
    int r=tts.setLanguage(Locale.SIMPLIFIED_CHINESE);
    if(r==TextToSpeech.LANG_MISSING_DATA||r==TextToSpeech.LANG_NOT_SUPPORTED){beginEngine(j);return;}
    Set<Voice> vs=tts.getVoices();Voice best=null;
    if(vs!=null&&!vs.isEmpty()){for(Voice v:vs){Locale l=v.getLocale();if(l!=null&&"zh".equals(l.getLanguage())&&!v.isNetworkConnectionRequired()&&(l.getCountry().isEmpty()||"CN".equals(l.getCountry()))){if(best==null||v.getQuality()>best.getQuality())best=v;}}if(best==null||tts.setVoice(best)!=TextToSpeech.SUCCESS){beginEngine(j);return;}}
    // A vendor engine may not report a voice list. Only the known OEM engine is allowed that fallback.
    else if(!"com.oplus.ttsaccessibilityengine".equals(name)){beginEngine(j);return;}
    tts.setSpeechRate(j.rate);tts.setPitch(.93f);
    tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
    tts.setOnUtteranceProgressListener(new UtteranceProgressListener(){public void onStart(String id){}public void onDone(String id){main.post(()->synthDone(j,token,id));}public void onError(String id){main.post(()->synthError(j,token,id));}});synthesize(j,token);
   }catch(Throwable ex){beginEngine(j);}
  }),name);}catch(Throwable ex){beginEngine(j);}
 }
 private String utterance;
 private void synthesize(Job j,int token){
  if(current!=j||serial!=token)return;
  if(j.index>=j.pieces.size()){finish(j,null);return;}
  if(file!=null){file.delete();file=null;}
  try{
   file=File.createTempFile("cabin-tts-",".wav",context.getCacheDir());
   utterance=UUID.randomUUID().toString();
   arm(j,token,20000,()->beginEngine(j));
   if(tts.synthesizeToFile(j.pieces.get(j.index),new Bundle(),file,utterance)!=TextToSpeech.SUCCESS)beginEngine(j);
  }catch(Exception ex){beginEngine(j);}
 }
 private void synthError(Job j,int token,String id){if(current==j&&serial==token&&Objects.equals(id,utterance))beginEngine(j);}
 private void synthDone(Job j,int token,String id){
  if(current!=j||serial!=token||!Objects.equals(id,utterance))return;disarm();
  try{
   if(file==null||file.length()<128||!hasSignal(file)){beginEngine(j);return;}
   final long bytes=file.length();player=new MediaPlayer();final MediaPlayer mp=player;
   mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());mp.setDataSource(file.getAbsolutePath());
   mp.setOnPreparedListener(m->{if(current!=j||serial!=token||player!=mp)return;disarm();if(m.getDuration()<=0){beginEngine(j);return;}try{m.start();arm(j,token,Math.min(180000,Math.max(12000,m.getDuration()+10000)),()->beginEngine(j));}catch(Exception ex){beginEngine(j);}});
   mp.setOnErrorListener((m,w,e)->{if(current==j&&serial==token&&player==mp)beginEngine(j);return true;});
   mp.setOnCompletionListener(m->{if(current!=j||serial!=token||player!=mp)return;disarm();releasePlayer();j.bytes+=bytes;j.played++;j.index++;synthesize(j,token);});
   arm(j,token,8000,()->beginEngine(j));mp.prepareAsync();
  }catch(Exception ex){beginEngine(j);}
 }
 /** Detect an empty/silent PCM waveform before claiming playback. Other valid encodings are checked by MediaPlayer. */
 static boolean hasSignal(File f)throws IOException{
  try(RandomAccessFile in=new RandomAccessFile(f,"r")){
   if(in.length()<128)return false;
   if(in.readInt()!=0x52494646)return true;in.readInt();if(in.readInt()!=0x57415645)return true;
   int bits=0,format=0;
   while(in.getFilePointer()+8<=in.length()){
    int tag=in.readInt();long size=Integer.toUnsignedLong(Integer.reverseBytes(in.readInt()));long start=in.getFilePointer();long end=Math.min(in.length(),start+size);
    if(tag==0x666d7420&&size>=16){format=Short.toUnsignedInt(Short.reverseBytes(in.readShort()));in.seek(start+14);bits=Short.toUnsignedInt(Short.reverseBytes(in.readShort()));}
    if(tag==0x64617461){if(end-start<16)return false;if(format!=1||bits!=16)return true;long count=(end-start)/2;for(long k=0;k<count;k++){int v=Short.reverseBytes(in.readShort());if(Math.abs(v)>48)return true;}return false;}
    in.seek(Math.min(in.length(),end+(size&1)));
   }
   return false;
  }
 }
 private void releasePlayer(){if(player!=null){try{player.release();}catch(Exception ignored){}player=null;}}
 private void releaseResources(){disarm();releasePlayer();if(tts!=null){try{tts.stop();tts.shutdown();}catch(Exception ignored){}tts=null;}if(file!=null){file.delete();file=null;}utterance=null;}
 private void finish(Job j,String error){if(current!=j)return;current=null;serial++;releaseResources();if(error!=null)j.callback.fail(error);else j.callback.done(j.engine,j.played,j.bytes);}
 void stop(){Job old=current;current=null;serial++;releaseResources();if(old!=null)old.callback.done(old.engine,old.played,old.bytes);}
}
