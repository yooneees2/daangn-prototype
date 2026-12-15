/* Serves Tesseract language data from this app's own .txt files (base64), then starts the Tesseract.js worker. */
(function(){
  var _f=self.fetch.bind(self);
  self.fetch=function(u,o){
    var s=String(u&&u.url||u);var m=s.match(/\/(kor|eng)\.traineddata\.gz$/);
    if(!m)return _f(u,o);
    return _f(s.replace(/[^\/]+$/,'lang-'+m[1]+'.txt')).then(function(r){if(!r.ok)throw new Error('lang '+r.status);return r.text()}).then(function(t){
      var b=atob(t.trim()),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
      return new Response(a,{status:200,headers:{'Content-Type':'application/octet-stream'}});
    });
  };
})();
importScripts('worker.min.js');
