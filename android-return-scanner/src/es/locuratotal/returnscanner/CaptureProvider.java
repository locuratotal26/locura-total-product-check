package es.locuratotal.returnscanner;
import android.content.*;import android.database.*;import android.net.Uri;import android.os.ParcelFileDescriptor;import android.provider.OpenableColumns;import java.io.*;
public class CaptureProvider extends ContentProvider {
 private File file(Uri u){if(!"/capture.jpg".equals(u.getPath()))throw new SecurityException("Ruta no autorizada");return new File(getContext().getCacheDir(),"capture.jpg");}
 public boolean onCreate(){return true;}public String getType(Uri u){file(u);return "image/jpeg";}
 public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{return ParcelFileDescriptor.open(file(u),ParcelFileDescriptor.parseMode(mode));}
 public Cursor query(Uri u,String[] p,String s,String[] a,String o){File f=file(u);String[] cols=p==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:p;MatrixCursor c=new MatrixCursor(cols);Object[] row=new Object[cols.length];for(int i=0;i<cols.length;i++){if(OpenableColumns.DISPLAY_NAME.equals(cols[i]))row[i]="capture.jpg";else if(OpenableColumns.SIZE.equals(cols[i]))row[i]=f.length();}c.addRow(row);return c;}
 public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
}
