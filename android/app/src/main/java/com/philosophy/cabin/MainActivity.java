package com.philosophy.cabin;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.InputStream;
import java.util.Map;
public class MainActivity extends BridgeActivity {
 @Override public void onCreate(Bundle savedInstanceState){
  registerPlugin(CabinBridge.class);
  super.onCreate(savedInstanceState);
  if(bridge!=null){bridge.getWebView().setWebViewClient(new BridgeWebViewClient(bridge){
   @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request){
    Uri u=request.getUrl(); String path=u.getPath();
    if(request.isForMainFrame() && "GET".equals(request.getMethod()) && "https".equals(u.getScheme()) && "localhost".equals(u.getHost()) && path!=null && path.matches("/(philosophers(/[a-z0-9-]+)?|chat/[a-z0-9-]+|council(/session)?|life|me|settings)/?")){
     String mapped=(path.endsWith("/")?path:path+"/")+"index.html";
     try(InputStream in=getAssets().open("public"+mapped)){
      final Uri route=u.buildUpon().path(mapped).build();
      return super.shouldInterceptRequest(view,new WebResourceRequest(){
       public Uri getUrl(){return route;} public boolean isForMainFrame(){return request.isForMainFrame();} public boolean isRedirect(){return request.isRedirect();} public boolean hasGesture(){return request.hasGesture();} public String getMethod(){return request.getMethod();} public Map<String,String> getRequestHeaders(){return request.getRequestHeaders();}
      });
     }catch(java.io.IOException ignored){}
    }
    return super.shouldInterceptRequest(view,request);
   }
  });}
 }
}
