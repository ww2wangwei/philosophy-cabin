package com.philosophy.cabin;

import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import android.Manifest;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name="CabinBridge",permissions={@Permission(alias="microphone",strings={Manifest.permission.RECORD_AUDIO})})
public class CabinBridge extends Plugin {
 private static final String ALIAS="philosophy.cabin.config.v1";
 private android.content.SharedPreferences prefs(){return getContext().getSharedPreferences("cabin_secure",Context.MODE_PRIVATE);}
 private javax.crypto.SecretKey secret(boolean create)throws Exception {
  KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
  if(ks.containsAlias(ALIAS))return (javax.crypto.SecretKey)ks.getKey(ALIAS,null);
  if(!create)throw new Exception("配置密钥不可用，请重新填写");
  KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
  g.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
  return g.generateKey();
 }
 @PluginMethod
 public void saveConfig(PluginCall call){
  String data=call.getString("data","");
  if(data.isEmpty()||data.length()>6000){call.reject("配置内容不合法");return;}
  try{
   Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,secret(true));
   String blob=Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP)+":"+Base64.encodeToString(cipher.doFinal(data.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
   if(!prefs().edit().putString("encrypted",blob).commit())throw new Exception();
   call.resolve();
  }catch(Exception e){call.reject("安全配置保存失败");}
 }
 @PluginMethod
 public void readConfig(PluginCall call){
  String blob=prefs().getString("encrypted","");JSObject out=new JSObject();
  if(blob.isEmpty()){call.resolve(out);return;}
  try{
   String[] p=blob.split(":",2);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,secret(false),new GCMParameterSpec(128,Base64.decode(p[0],Base64.NO_WRAP)));
   out.put("data",new String(cipher.doFinal(Base64.decode(p[1],Base64.NO_WRAP)),StandardCharsets.UTF_8));call.resolve(out);
  }catch(Exception e){call.reject("安全配置不可读取，请重新配置");}
 }
 @PluginMethod public void clearConfig(PluginCall call){
  try{prefs().edit().clear().commit();KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);ks.deleteEntry(ALIAS);call.resolve();}
  catch(Exception e){call.reject("清空失败");}
 }

 private LocalSpeaker speaker;private LocalRecognizer recognizer;
 private LocalSpeaker speaker(){if(speaker==null)speaker=new LocalSpeaker(getContext());return speaker;}
 private LocalRecognizer recognizer(){if(recognizer==null)recognizer=new LocalRecognizer(getContext());return recognizer;}
 @PluginMethod public void speak(PluginCall call){
  String text=call.getString("text","");float rate=call.getFloat("rate",.96f);
  if(text.trim().isEmpty()||text.length()>30000){call.reject("朗读文本过长或为空");return;}
  getActivity().runOnUiThread(()->speaker().speak(text,rate,new LocalSpeaker.Callback(){
   public void done(String engine,int chunks,long bytes){JSObject out=new JSObject();out.put("engine",engine);out.put("chunks",chunks);out.put("audioBytes",bytes);call.resolve(out);}
   public void fail(String error){call.reject(error);}
  }));
 }
 @PluginMethod public void stopSpeech(PluginCall call){getActivity().runOnUiThread(()->{if(speaker!=null)speaker.stop();call.resolve();});}
 @PluginMethod public void recognize(PluginCall call){
  if(getPermissionState("microphone")!=PermissionState.GRANTED){requestPermissionForAlias("microphone",call,"microphonePermission");return;}startOffline(call);
 }
 @PermissionCallback private void microphonePermission(PluginCall call){if(getPermissionState("microphone")==PermissionState.GRANTED)startOffline(call);else call.reject("请在手机应用权限中允许麦克风。");}
 private void startOffline(PluginCall call){getActivity().runOnUiThread(()->{
  if(speaker!=null)speaker.stop();
  boolean started=recognizer().start(new LocalRecognizer.Callback(){
   public void state(String value){JSObject data=new JSObject();data.put("state",value);notifyListeners("voiceState",data);}
   public void partial(String value){JSObject data=new JSObject();data.put("text",value);notifyListeners("voicePartial",data);}
   public void done(String value){JSObject data=new JSObject();data.put("text",value);call.resolve(data);}
   public void fail(String error){call.reject(error);}
  });if(!started)call.reject("已有语音输入正在进行。");
 });}
 @PluginMethod public void stopRecognition(PluginCall call){getActivity().runOnUiThread(()->{if(recognizer!=null)recognizer.stop(false);call.resolve();});}
 @PluginMethod public void cancelRecognition(PluginCall call){getActivity().runOnUiThread(()->{if(recognizer!=null)recognizer.stop(true);call.resolve();});}
 @PluginMethod public void voiceCheck(PluginCall call){
  // Offline model initialization, plus an optional synthetic PCM QA check on debug builds. No microphone recording.
  byte[] pcm=null;String sample=call.getString("testPcm","");
  if(!sample.isEmpty()){if((getContext().getApplicationInfo().flags&android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE)==0||sample.length()>1200000){call.reject("测试样本无效");return;}try{pcm=Base64.decode(sample,Base64.DEFAULT);}catch(Exception e){call.reject("测试样本格式无效");return;}}
  final byte[] data=pcm;getActivity().runOnUiThread(()->recognizer().check(data,new LocalRecognizer.Check(){public void ok(String text){JSObject out=new JSObject();out.put("ready",true);out.put("text",text);call.resolve(out);}public void fail(String message){call.reject(message);}}));
 }
 @PluginMethod public void saveCard(PluginCall call){
  if(Build.VERSION.SDK_INT<29){call.reject("系统相册保存需要 Android 10+");return;}
  String raw=call.getString("base64","");
  if(raw.startsWith("data:image/png;base64,"))raw=raw.substring(22);
  if(raw.isEmpty()||raw.length()>12000000){call.reject("图片文件过大或内容为空");return;}
  Uri dest=null;
  try{
   byte[] img=Base64.decode(raw,Base64.DEFAULT);if(img.length<8||img[0]!=(byte)0x89||img[1]!=0x50||img[2]!=0x4e||img[3]!=0x47)throw new Exception("不是 PNG 图片");
   ContentValues v=new ContentValues();v.put(MediaStore.Images.Media.DISPLAY_NAME,"Philosophy-Cabin-"+System.currentTimeMillis()+".png");v.put(MediaStore.Images.Media.MIME_TYPE,"image/png");v.put(MediaStore.Images.Media.RELATIVE_PATH,"Pictures/Philosophy Cabin/");v.put(MediaStore.Images.Media.IS_PENDING,1);
   ContentResolver resolver=getContext().getContentResolver();dest=resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY),v);if(dest==null)throw new Exception();
   try(OutputStream out=resolver.openOutputStream(dest,"w")){if(out==null)throw new Exception();out.write(img);}
   ContentValues done=new ContentValues();done.put(MediaStore.Images.Media.IS_PENDING,0);resolver.update(dest,done,null,null);
   JSObject result=new JSObject();result.put("uri",dest.toString());call.resolve(result);
  }catch(Exception e){if(dest!=null)getContext().getContentResolver().delete(dest,null,null);call.reject("分享卡保存失败");}
 }

 @PluginMethod public void shareCard(PluginCall call){
  String raw=call.getString("base64","");if(raw.startsWith("data:image/png;base64,"))raw=raw.substring(22);
  if(raw.isEmpty()||raw.length()>12000000){call.reject("图片无效");return;}
  try{
   byte[] image=Base64.decode(raw,Base64.DEFAULT);
   if(image.length<8||image[0]!=(byte)0x89||image[1]!=0x50||image[2]!=0x4e||image[3]!=0x47)throw new Exception();
   java.io.File dir=new java.io.File(getContext().getCacheDir(),"share");if(!dir.exists()&&!dir.mkdirs())throw new Exception();
   java.io.File file=new java.io.File(dir,"Philosophy-Cabin-"+System.currentTimeMillis()+".png");
   try(java.io.FileOutputStream os=new java.io.FileOutputStream(file)){os.write(image);}
   Uri uri=androidx.core.content.FileProvider.getUriForFile(getContext(),getContext().getPackageName()+".fileprovider",file);
   Intent send=new Intent(Intent.ACTION_SEND);send.setType("image/png");send.putExtra(Intent.EXTRA_STREAM,uri);send.setClipData(ClipData.newRawUri("哲学小屋分享卡",uri));send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
   getActivity().startActivity(Intent.createChooser(send,"分享哲学卡片"));call.resolve();
  }catch(Exception e){call.reject("分享失败");}
 }
 @PluginMethod public void saveDocument(PluginCall call){
  String name=call.getString("name","哲学小屋.txt"),mime=call.getString("mime","text/plain"),text=call.getString("text","");
  if(text.length()>8000000||!Arrays.asList("text/plain","application/json").contains(mime)){call.reject("文档类型或大小不支持");return;}
  Intent in=new Intent(Intent.ACTION_CREATE_DOCUMENT);in.addCategory(Intent.CATEGORY_OPENABLE);in.setType(mime);in.putExtra(Intent.EXTRA_TITLE,name.replaceAll("[/\\\\]","_"));
  try{startActivityForResult(call,in,"documentResult");}catch(Exception e){call.reject("无法打开保存位置");}
 }
 @ActivityCallback private void documentResult(PluginCall call,ActivityResult result){
  if(call==null)return;if(result.getResultCode()!=Activity.RESULT_OK||result.getData()==null){call.reject("已取消");return;}
  Uri uri=result.getData().getData();if(uri==null){call.reject("未选择保存文件");return;}
  try(OutputStream out=getContext().getContentResolver().openOutputStream(uri,"w")){if(out==null)throw new Exception();out.write(call.getString("text","").getBytes(StandardCharsets.UTF_8));call.resolve();}
  catch(Exception e){call.reject("文档保存失败");}
 }

 @Override protected void handleOnPause(){if(recognizer!=null)recognizer.stop(true);if(speaker!=null)speaker.stop();super.handleOnPause();}
 @Override protected void handleOnDestroy(){if(recognizer!=null)recognizer.close();if(speaker!=null)speaker.stop();super.handleOnDestroy();}
}
