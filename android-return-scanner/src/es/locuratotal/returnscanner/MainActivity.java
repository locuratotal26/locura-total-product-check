package es.locuratotal.returnscanner;
import android.Manifest;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.content.ClipData;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.MediaStore;
import android.webkit.*;
import android.widget.Toast;
import android.view.ViewGroup;
import java.io.File;
import java.util.ArrayList;

public class MainActivity extends Activity {
 private static final String HOME="https://locuratotal26.github.io/locura-total-product-check/return-scanner/";
 private WebView web; private ValueCallback<Uri[]> chooser; private Uri captured; private PermissionRequest pending;
 private boolean trusted(Uri u){return u!=null&&"https".equals(u.getScheme())&&"locuratotal26.github.io".equals(u.getHost())&&(u.getPath()!=null&&u.getPath().startsWith("/locura-total-product-check/return-scanner/"));}
 @Override public void onCreate(Bundle b){super.onCreate(b);getWindow().setStatusBarColor(0xff0b0b0e);getWindow().setNavigationBarColor(0xff0b0b0e);
 web=new WebView(this);setContentView(web,new ViewGroup.LayoutParams(-1,-1));WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(true);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);
 web.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();if(trusted(u))return false;if(r.isForMainFrame()&&"https".equals(u.getScheme())){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){notice("No se pudo abrir el enlace");}}return true;}});
 web.setWebChromeClient(new WebChromeClient(){
 @Override public void onPermissionRequest(PermissionRequest r){runOnUiThread(new Runnable(){public void run(){if(!trusted(r.getOrigin().buildUpon().path("/locura-total-product-check/return-scanner/").build())||!trusted(Uri.parse(web.getUrl()))){r.deny();return;}boolean camera=false;for(String a:r.getResources())if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(a))camera=true;if(!camera){r.deny();return;}if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else{if(pending!=null)pending.deny();pending=r;requestPermissions(new String[]{Manifest.permission.CAMERA},42);}}});}
 @Override public void onPermissionRequestCanceled(PermissionRequest r){if(pending==r)pending=null;}
 @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){if(!trusted(Uri.parse(v.getUrl()))){cb.onReceiveValue(null);return true;}if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;captured=null;try{Intent pick=p.createIntent();ArrayList<Intent> choices=new ArrayList<>();boolean image=false;for(String a:p.getAcceptTypes())if(a.startsWith("image/"))image=true;if(image&&checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED){File f=new File(getCacheDir(),"capture.jpg");if(f.exists())f.delete();captured=Uri.parse("content://es.locuratotal.returnscanner.capture/capture.jpg");Intent cam=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);cam.putExtra(MediaStore.EXTRA_OUTPUT,captured);cam.setClipData(ClipData.newRawUri("Foto",captured));cam.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);if(cam.resolveActivity(getPackageManager())!=null)choices.add(cam);}if(p.isCaptureEnabled()&&!choices.isEmpty()){startActivityForResult(choices.get(0),43);}else{Intent i=Intent.createChooser(pick,"Seleccionar foto o archivo");i.putExtra(Intent.EXTRA_INITIAL_INTENTS,choices.toArray(new Intent[0]));startActivityForResult(i,43);}return true;}catch(Exception e){chooser=null;cb.onReceiveValue(null);notice("No se pudo abrir el selector");return true;}}
 });web.loadUrl(HOME);}
 private void notice(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
 @Override public void onRequestPermissionsResult(int r,String[] p,int[] g){super.onRequestPermissionsResult(r,p,g);if(r==42&&pending!=null){PermissionRequest q=pending;pending=null;if(g.length>0&&g[0]==PackageManager.PERMISSION_GRANTED&&trusted(Uri.parse(web.getUrl())))q.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else q.deny();}}
 @Override protected void onActivityResult(int r,int c,Intent d){super.onActivityResult(r,c,d);if(r==43&&chooser!=null){Uri[] result=WebChromeClient.FileChooserParams.parseResult(c,d);if(result==null&&c==RESULT_OK&&captured!=null&&new File(getCacheDir(),"capture.jpg").length()>0)result=new Uri[]{captured};chooser.onReceiveValue(result);chooser=null;captured=null;}}
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){if(pending!=null)pending.deny();if(chooser!=null)chooser.onReceiveValue(null);web.destroy();super.onDestroy();}
}
