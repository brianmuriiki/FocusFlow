import { useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { type WebViewProps } from 'react-native-webview';
import { RoutePoint } from '@/src/features/fitness/routeRepository';

const MAP_DOCUMENT = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
*{box-sizing:border-box}html,body,#map{width:100%;height:100%;margin:0;overflow:hidden;background:#15231b;font-family:system-ui,-apple-system,sans-serif}#tiles,#trace{position:absolute;inset:0}#tiles img{position:absolute;width:256px;height:256px}.controls{position:absolute;z-index:5;right:10px;top:10px;display:grid;gap:6px}.controls button{width:36px;height:36px;border:1px solid #b8c7be;border-radius:10px;background:#f7fbf8;color:#14251b;font-weight:700;font-size:20px}#empty{position:absolute;left:12px;top:12px;z-index:4;padding:8px 10px;border-radius:10px;background:rgba(9,20,14,.82);color:#d9e9dd;font-size:12px}#credit{position:absolute;z-index:5;right:8px;bottom:7px;padding:3px 6px;border-radius:5px;background:rgba(255,255,255,.9);color:#203429;font-size:10px}#credit a{color:#176a50;text-decoration:none}
</style></head><body><div id="map"><div id="tiles"></div><svg id="trace"></svg><div id="empty">Your route trace will appear here</div><div class="controls"><button onclick="zoomBy(1)" aria-label="Zoom in">+</button><button onclick="zoomBy(-1)" aria-label="Zoom out">−</button></div><div id="credit">© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></div></div>
<script>
const tileLayer=document.getElementById('tiles'),svg=document.getElementById('trace'),empty=document.getElementById('empty');let route=[],zoom=16;
function world(p,z){const n=256*Math.pow(2,z),lat=Math.max(-85.0511,Math.min(85.0511,p.latitude)),sin=Math.sin(lat*Math.PI/180);return{x:(p.longitude+180)/360*n,y:(.5-Math.log((1+sin)/(1-sin))/(4*Math.PI))*n}}
function render(){const w=innerWidth,h=innerHeight;svg.setAttribute('width',w);svg.setAttribute('height',h);svg.setAttribute('viewBox','0 0 '+w+' '+h);let center={x:0,y:0};if(route.length){let best=16;for(let z=18;z>=13;z--){const pts=route.map(p=>world(p,z)),xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),rw=Math.max(...xs)-Math.min(...xs),rh=Math.max(...ys)-Math.min(...ys);if(rw<w-72&&rh<h-72){best=z;break}}zoom=best;const pts=route.map(p=>world(p,zoom)),xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);center={x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2}}else{tileLayer.replaceChildren();svg.replaceChildren();empty.style.display='block';return}const topLeft={x:center.x-w/2,y:center.y-h/2};const minX=Math.floor(topLeft.x/256),maxX=Math.floor((topLeft.x+w)/256),minY=Math.floor(topLeft.y/256),maxY=Math.floor((topLeft.y+h)/256);tileLayer.replaceChildren();for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++){const n=Math.pow(2,zoom);if(y<0||y>=n)continue;const img=document.createElement('img');img.alt='';img.loading='lazy';img.src='https://tile.openstreetmap.org/'+zoom+'/'+((x%n+n)%n)+'/'+y+'.png';img.style.left=(x*256-topLeft.x)+'px';img.style.top=(y*256-topLeft.y)+'px';tileLayer.appendChild(img)}svg.replaceChildren();empty.style.display=route.length?'none':'block';if(route.length){const points=route.map(p=>{const q=world(p,zoom);return{x:q.x-topLeft.x,y:q.y-topLeft.y}});const path=document.createElementNS('http://www.w3.org/2000/svg','polyline');path.setAttribute('points',points.map(p=>p.x+','+p.y).join(' '));path.setAttribute('fill','none');path.setAttribute('stroke','#0e6946');path.setAttribute('stroke-width','7');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');svg.appendChild(path);const overlay=document.createElementNS('http://www.w3.org/2000/svg','polyline');overlay.setAttribute('points',points.map(p=>p.x+','+p.y).join(' '));overlay.setAttribute('fill','none');overlay.setAttribute('stroke','#66e6a0');overlay.setAttribute('stroke-width','4');overlay.setAttribute('stroke-linecap','round');overlay.setAttribute('stroke-linejoin','round');svg.appendChild(overlay);for(const [i,color] of [[0,'#ffffff'],[points.length-1,'#1fe184']]){const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',points[i].x);c.setAttribute('cy',points[i].y);c.setAttribute('r','6');c.setAttribute('fill',color);c.setAttribute('stroke','#0e6946');c.setAttribute('stroke-width','3');svg.appendChild(c)}}}
window.setRoute=function(points){route=Array.isArray(points)?points.filter(p=>Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)):[];render()};window.addEventListener('resize',render);window.zoomBy=function(delta){zoom=Math.max(12,Math.min(19,zoom+delta));if(route.length)render()};render();
</script></body></html>`;

export function RouteMap({ points }: { points: RoutePoint[] }) {
  // The webview package's React 19 declarations currently resolve its generic
  // props to `never`; retain its declared prop shape for the native component.
  const NativeWebView = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebView> }>;
  const webview = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const source = useMemo(() => ({ html: MAP_DOCUMENT }), []);
  const route = useMemo(() => points.map(({ latitude, longitude }) => ({ latitude, longitude })), [points]);

  useEffect(() => {
    if (!ready) return;
    webview.current?.injectJavaScript(`window.setRoute(${JSON.stringify(route)}); true;`);
  }, [ready, route]);

  return (
    <View style={styles.container}>
      <NativeWebView
        ref={webview}
        source={source}
        onLoadEnd={() => setReady(true)}
        javaScriptEnabled
        domStorageEnabled={false}
        originWhitelist={['*']}
        userAgent="FocusFlow/1.0.3 (+https://techie254-focusflow.expo.app)"
        allowsBackForwardNavigationGestures={false}
        scrollEnabled={false}
        nestedScrollEnabled={false}
        cacheEnabled
        style={styles.map}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', height: 280, overflow: 'hidden', borderRadius: 18, backgroundColor: '#15231B', borderWidth: 1, borderColor: '#2D3A33' },
  map: { flex: 1, backgroundColor: '#15231B' },
});
